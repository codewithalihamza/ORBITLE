import type {
  AdsRuntimeSnapshot,
  InterstitialResult,
  RewardedOfferKind,
  ShowRewardedResult,
} from './types';
import admobConfig from '@/config/admob.json';

export const ADS_NATIVE_SUPPORTED = false;

export const REWARDED_BONUS_COINS = admobConfig.reward.amount;

const snapshot: AdsRuntimeSnapshot = {
  nativeSupported: false,
  consentReady: false,
  initialized: false,
  rewardedStatus: 'idle',
  interstitialStatus: 'idle',
};

export function subscribeAdsRuntime(listener?: (snapshot: AdsRuntimeSnapshot) => void): () => void {
  listener?.(snapshot);
  return () => {};
}

export function getAdsRuntimeSnapshot(): AdsRuntimeSnapshot {
  return snapshot;
}

export function isRewardedAdReady(): boolean {
  return false;
}

export async function initializeAds(): Promise<void> {}

export async function preloadRewardedAd(): Promise<void> {}

export async function preloadInterstitialAd(): Promise<void> {}

export async function showAppOpenAdAtLaunch(): Promise<void> {}

export function rewardedExtraMovesAmount(): number {
  return 5;
}

export async function showRewardedAd(_kind: RewardedOfferKind): Promise<ShowRewardedResult> {
  return { ok: false, reason: 'unavailable' };
}

export async function maybeShowInterstitial(
  _trigger: 'level_complete',
): Promise<InterstitialResult> {
  return { ok: true, shown: false, reason: 'unavailable' };
}
