export type AdLoadStatus = 'idle' | 'loading' | 'ready' | 'no_fill' | 'error' | 'showing';

export type RewardedOfferKind = 'extra_moves' | 'bonus_coins';

export type ShowRewardedResult =
  | { ok: true; kind: RewardedOfferKind }
  | {
      ok: false;
      reason: 'unavailable' | 'not_ready' | 'no_fill' | 'already_claimed' | 'error' | 'dismissed';
    };

export type InterstitialResult =
  | { ok: true; shown: true }
  | { ok: true; shown: false; reason: string }
  | { ok: false; reason: 'unavailable' | 'not_ready' | 'no_fill' | 'error' };

export type AdsRuntimeSnapshot = {
  nativeSupported: boolean;
  consentReady: boolean;
  initialized: boolean;
  rewardedStatus: AdLoadStatus;
  interstitialStatus: AdLoadStatus;
};
