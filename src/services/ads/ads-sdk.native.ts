import {
  AdEventType,
  AdsConsent,
  AppOpenAd,
  InterstitialAd,
  RewardedAd,
  RewardedAdEventType,
  MobileAds,
} from 'react-native-google-mobile-ads';

import {
  getAppOpenAdUnitId,
  getInterstitialAdUnitId,
  getRewardedAdUnitId,
} from '@/config/ad-units';
import admobConfig from '@/config/admob.json';

import { logAdEvent } from './analytics';
import { canShowInterstitialNow, markInterstitialShown } from './frequency';
import type {
  AdLoadStatus,
  AdsRuntimeSnapshot,
  InterstitialResult,
  RewardedOfferKind,
  ShowRewardedResult,
} from './types';

export const ADS_NATIVE_SUPPORTED = true;

const REWARDED_EXTRA_MOVES = admobConfig.extraMoves;
export const REWARDED_BONUS_COINS = admobConfig.reward.amount;

let consentReady = false;
let initialized = false;
let initPromise: Promise<void> | null = null;

let rewardedStatus: AdLoadStatus = 'idle';
let interstitialStatus: AdLoadStatus = 'idle';

let rewardedAd: RewardedAd | null = null;
let interstitialAd: InterstitialAd | null = null;
let appOpenAd: AppOpenAd | null = null;

let rewardedLoaded = false;
let interstitialLoaded = false;
let appOpenLoaded = false;
let appOpenRequested = false;
let appOpenShown = false;

let pendingRewardKind: RewardedOfferKind | null = null;
let pendingRewardResolve: ((result: ShowRewardedResult) => void) | null = null;
let rewardedEarnedForCurrentShow = false;

const listeners = new Set<(snapshot: AdsRuntimeSnapshot) => void>();

function snapshot(): AdsRuntimeSnapshot {
  return {
    nativeSupported: true,
    consentReady,
    initialized,
    rewardedStatus,
    interstitialStatus,
  };
}

function notify(): void {
  const value = snapshot();
  for (const listener of listeners) {
    listener(value);
  }
}

function setRewardedStatus(status: AdLoadStatus): void {
  rewardedStatus = status;
  notify();
}

function setInterstitialStatus(status: AdLoadStatus): void {
  interstitialStatus = status;
  notify();
}

function settleRewarded(result: ShowRewardedResult): void {
  if (!pendingRewardResolve) {
    return;
  }
  pendingRewardResolve(result);
  pendingRewardResolve = null;
  pendingRewardKind = null;
  rewardedEarnedForCurrentShow = false;
}

function ensureRewardedAd(): RewardedAd {
  if (rewardedAd) {
    return rewardedAd;
  }

  const ad = RewardedAd.createForAdRequest(getRewardedAdUnitId(), {
    requestNonPersonalizedAdsOnly: false,
  });

  ad.addAdEventListener(RewardedAdEventType.LOADED, () => {
    rewardedLoaded = true;
    setRewardedStatus('ready');
    logAdEvent('rewarded_ready', { unitId: getRewardedAdUnitId() });
  });

  ad.addAdEventListener(AdEventType.ERROR, (error) => {
    rewardedLoaded = false;
    const code = error.code;
    const isNoFill = String(code).includes('no-fill') || String(error.message).includes('no fill');
    setRewardedStatus(isNoFill ? 'no_fill' : 'error');
    logAdEvent(isNoFill ? 'rewarded_no_fill' : 'rewarded_error', {
      code: String(code),
      message: error.message,
    });
    if (pendingRewardResolve) {
      settleRewarded({ ok: false, reason: isNoFill ? 'no_fill' : 'error' });
    }
  });

  ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
    rewardedEarnedForCurrentShow = true;
    logAdEvent('rewarded_earned', { kind: pendingRewardKind ?? 'unknown' });
  });

  ad.addAdEventListener(AdEventType.CLOSED, () => {
    logAdEvent('rewarded_closed', { earned: rewardedEarnedForCurrentShow });
    if (rewardedEarnedForCurrentShow && pendingRewardKind) {
      settleRewarded({ ok: true, kind: pendingRewardKind });
    } else if (pendingRewardResolve) {
      settleRewarded({ ok: false, reason: 'dismissed' });
    }
    rewardedLoaded = false;
    setRewardedStatus('idle');
    void preloadRewardedAd();
  });

  rewardedAd = ad;
  return ad;
}

function ensureInterstitialAd(): InterstitialAd {
  if (interstitialAd) {
    return interstitialAd;
  }

  const ad = InterstitialAd.createForAdRequest(getInterstitialAdUnitId());

  ad.addAdEventListener(AdEventType.LOADED, () => {
    interstitialLoaded = true;
    setInterstitialStatus('ready');
    logAdEvent('interstitial_ready', { unitId: getInterstitialAdUnitId() });
  });

  ad.addAdEventListener(AdEventType.ERROR, (error) => {
    interstitialLoaded = false;
    const isNoFill =
      String(error.code).includes('no-fill') ||
      String(error.message).toLowerCase().includes('no fill');
    setInterstitialStatus(isNoFill ? 'no_fill' : 'error');
    logAdEvent(isNoFill ? 'interstitial_no_fill' : 'interstitial_error', {
      code: String(error.code),
      message: error.message,
    });
  });

  ad.addAdEventListener(AdEventType.CLOSED, () => {
    logAdEvent('interstitial_closed');
    interstitialLoaded = false;
    setInterstitialStatus('idle');
    void preloadInterstitialAd();
  });

  interstitialAd = ad;
  return ad;
}

function showLoadedAppOpenAd(): void {
  if (!appOpenRequested || appOpenShown || !appOpenLoaded || !appOpenAd) {
    return;
  }

  appOpenRequested = false;
  appOpenShown = true;
  appOpenLoaded = false;
  logAdEvent('app_open_show');
  void appOpenAd.show().catch((error) => {
    appOpenShown = false;
    logAdEvent('app_open_error', { phase: 'show', message: String(error) });
  });
}

function ensureAppOpenAd(): AppOpenAd {
  if (appOpenAd) {
    return appOpenAd;
  }

  const ad = AppOpenAd.createForAdRequest(getAppOpenAdUnitId());
  ad.addAdEventListener(AdEventType.LOADED, () => {
    appOpenLoaded = true;
    logAdEvent('app_open_ready');
    showLoadedAppOpenAd();
  });
  ad.addAdEventListener(AdEventType.ERROR, (error) => {
    appOpenLoaded = false;
    appOpenRequested = false;
    logAdEvent('app_open_error', {
      phase: 'load',
      code: String(error.code),
      message: error.message,
    });
  });
  ad.addAdEventListener(AdEventType.CLOSED, () => {
    appOpenLoaded = false;
    logAdEvent('app_open_closed');
  });

  appOpenAd = ad;
  return ad;
}

async function gatherConsent(): Promise<boolean> {
  try {
    logAdEvent('consent_request');
    await AdsConsent.gatherConsent();
    const info = await AdsConsent.getConsentInfo();
    consentReady = info.canRequestAds;
    logAdEvent(consentReady ? 'consent_ready' : 'consent_blocked', {
      status: info.status,
    });
    return consentReady;
  } catch (error) {
    consentReady = false;
    logAdEvent('consent_blocked', { message: String(error) });
    return false;
  }
}

export function subscribeAdsRuntime(listener: (snapshot: AdsRuntimeSnapshot) => void): () => void {
  listeners.add(listener);
  listener(snapshot());
  return () => {
    listeners.delete(listener);
  };
}

export function getAdsRuntimeSnapshot(): AdsRuntimeSnapshot {
  return snapshot();
}

export function isRewardedAdReady(): boolean {
  return consentReady && initialized && rewardedLoaded && rewardedStatus === 'ready';
}

export async function initializeAds(): Promise<void> {
  if (initialized) {
    return;
  }
  if (initPromise) {
    await initPromise;
    return;
  }

  initPromise = (async () => {
    await gatherConsent();
    if (!consentReady) {
      notify();
      return;
    }

    try {
      await MobileAds().initialize();
      initialized = true;
      logAdEvent('sdk_initialize');
      await Promise.all([preloadRewardedAd(), preloadInterstitialAd()]);
    } catch (error) {
      initialized = false;
      logAdEvent('sdk_initialize_failed', { message: String(error) });
    } finally {
      notify();
    }
  })();

  await initPromise;
}

export async function preloadRewardedAd(): Promise<void> {
  if (!consentReady || !initialized) {
    return;
  }
  if (rewardedLoaded || rewardedStatus === 'loading' || rewardedStatus === 'showing') {
    return;
  }

  setRewardedStatus('loading');
  logAdEvent('rewarded_load');
  try {
    ensureRewardedAd().load();
  } catch (error) {
    setRewardedStatus('error');
    logAdEvent('rewarded_error', { phase: 'load', message: String(error) });
  }
}

export async function preloadInterstitialAd(): Promise<void> {
  if (!consentReady || !initialized) {
    return;
  }
  if (interstitialLoaded || interstitialStatus === 'loading' || interstitialStatus === 'showing') {
    return;
  }

  setInterstitialStatus('loading');
  logAdEvent('interstitial_load');
  try {
    ensureInterstitialAd().load();
  } catch (error) {
    setInterstitialStatus('error');
    logAdEvent('interstitial_error', { phase: 'load', message: String(error) });
  }
}

export async function showAppOpenAdAtLaunch(): Promise<void> {
  if (!consentReady || !initialized || appOpenShown) {
    return;
  }
  appOpenRequested = true;
  if (appOpenLoaded) {
    showLoadedAppOpenAd();
    return;
  }

  logAdEvent('app_open_load');
  try {
    ensureAppOpenAd().load();
  } catch (error) {
    appOpenRequested = false;
    logAdEvent('app_open_error', { phase: 'load', message: String(error) });
  }
}

export function rewardedExtraMovesAmount(): number {
  return REWARDED_EXTRA_MOVES;
}

export async function showRewardedAd(kind: RewardedOfferKind): Promise<ShowRewardedResult> {
  if (!consentReady || !initialized) {
    return { ok: false, reason: 'unavailable' };
  }
  if (!rewardedLoaded) {
    await preloadRewardedAd();
    if (!rewardedLoaded) {
      return { ok: false, reason: rewardedStatus === 'no_fill' ? 'no_fill' : 'not_ready' };
    }
  }
  if (pendingRewardResolve) {
    return { ok: false, reason: 'error' };
  }

  pendingRewardKind = kind;
  setRewardedStatus('showing');
  logAdEvent('rewarded_show', { kind });

  return new Promise<ShowRewardedResult>((resolve) => {
    pendingRewardResolve = resolve;
    ensureRewardedAd()
      .show()
      .catch((error) => {
        setRewardedStatus(rewardedLoaded ? 'ready' : 'error');
        logAdEvent('rewarded_error', { phase: 'show', message: String(error) });
        settleRewarded({ ok: false, reason: 'error' });
      });
  });
}

export async function maybeShowInterstitial(
  trigger: 'level_complete',
): Promise<InterstitialResult> {
  const gate = canShowInterstitialNow();
  if (!gate.allowed) {
    logAdEvent('interstitial_skipped', { trigger, reason: gate.reason ?? 'unknown' });
    return { ok: true, shown: false, reason: gate.reason ?? 'skipped' };
  }
  if (!consentReady || !initialized) {
    return { ok: false, reason: 'unavailable' };
  }
  if (!interstitialLoaded) {
    await preloadInterstitialAd();
    if (!interstitialLoaded) {
      return { ok: false, reason: interstitialStatus === 'no_fill' ? 'no_fill' : 'not_ready' };
    }
  }

  try {
    setInterstitialStatus('showing');
    logAdEvent('interstitial_show', { trigger });
    await ensureInterstitialAd().show();
    markInterstitialShown();
    return { ok: true, shown: true };
  } catch (error) {
    setInterstitialStatus(interstitialLoaded ? 'ready' : 'error');
    logAdEvent('interstitial_error', { phase: 'show', message: String(error) });
    return { ok: false, reason: 'error' };
  }
}
