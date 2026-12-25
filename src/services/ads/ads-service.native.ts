import { areAdsEnabled } from '@/config/runtime-flags';
import admobConfig from '@/config/admob';

import type {
  AdsRuntimeSnapshot,
  InterstitialResult,
  RewardedOfferKind,
  ShowRewardedResult,
} from './types';

export const REWARDED_BONUS_COINS = admobConfig.reward.amount;

const disabledSnapshot: AdsRuntimeSnapshot = {
  nativeSupported: false,
  consentReady: false,
  initialized: false,
  rewardedStatus: 'idle',
  interstitialStatus: 'idle',
};

type NativeAdsSdk = typeof import('./ads-sdk.native');

function isNativeAdsSdk(value: Partial<NativeAdsSdk> | null | undefined): value is NativeAdsSdk {
  return (
    typeof value?.initializeAds === 'function' &&
    typeof value.subscribeAdsRuntime === 'function' &&
    typeof value.getAdsRuntimeSnapshot === 'function' &&
    typeof value.isRewardedAdReady === 'function' &&
    typeof value.preloadRewardedAd === 'function' &&
    typeof value.preloadInterstitialAd === 'function' &&
    typeof value.showAppOpenAdAtLaunch === 'function' &&
    typeof value.rewardedExtraMovesAmount === 'function' &&
    typeof value.showRewardedAd === 'function' &&
    typeof value.maybeShowInterstitial === 'function'
  );
}

let sdkPromise: Promise<NativeAdsSdk | null> | null = null;
let sdkModule: NativeAdsSdk | null = null;

async function loadAdsSdk(): Promise<NativeAdsSdk | null> {
  if (!areAdsEnabled()) {
    return null;
  }
  if (sdkModule) {
    return sdkModule;
  }
  if (!sdkPromise) {
    sdkPromise = import('./ads-sdk.native')
      .then((module) => {
        if (!isNativeAdsSdk(module)) {
          return null;
        }
        sdkModule = module;
        return module;
      })
      .catch(() => null);
  }
  return sdkPromise;
}

export const ADS_NATIVE_SUPPORTED = areAdsEnabled();

export function subscribeAdsRuntime(listener: (snapshot: AdsRuntimeSnapshot) => void): () => void {
  if (!areAdsEnabled()) {
    listener(disabledSnapshot);
    return () => {};
  }

  let unsubscribe: (() => void) | undefined;
  let cancelled = false;
  void loadAdsSdk().then((sdk) => {
    if (cancelled) {
      return;
    }
    if (!sdk) {
      listener(disabledSnapshot);
      return;
    }
    unsubscribe = sdk.subscribeAdsRuntime(listener);
  });

  return () => {
    cancelled = true;
    unsubscribe?.();
  };
}

export function getAdsRuntimeSnapshot(): AdsRuntimeSnapshot {
  if (!areAdsEnabled() || !sdkModule) {
    return disabledSnapshot;
  }
  return sdkModule.getAdsRuntimeSnapshot();
}

export function isRewardedAdReady(): boolean {
  return Boolean(areAdsEnabled() && sdkModule?.isRewardedAdReady());
}

export async function initializeAds(): Promise<void> {
  const sdk = await loadAdsSdk();
  await sdk?.initializeAds();
}

export async function preloadRewardedAd(): Promise<void> {
  const sdk = await loadAdsSdk();
  await sdk?.preloadRewardedAd();
}

export async function preloadInterstitialAd(): Promise<void> {
  const sdk = await loadAdsSdk();
  await sdk?.preloadInterstitialAd();
}

export async function showAppOpenAdAtLaunch(): Promise<void> {
  const sdk = await loadAdsSdk();
  await sdk?.showAppOpenAdAtLaunch();
}

export function rewardedExtraMovesAmount(): number {
  return sdkModule?.rewardedExtraMovesAmount() ?? 5;
}

export async function showRewardedAd(kind: RewardedOfferKind): Promise<ShowRewardedResult> {
  const sdk = await loadAdsSdk();
  if (!sdk) {
    return { ok: false, reason: 'unavailable' };
  }
  return sdk.showRewardedAd(kind);
}

export async function maybeShowInterstitial(
  trigger: 'level_complete',
): Promise<InterstitialResult> {
  const sdk = await loadAdsSdk();
  if (!sdk) {
    return { ok: true, shown: false, reason: 'unavailable' };
  }
  return sdk.maybeShowInterstitial(trigger);
}
