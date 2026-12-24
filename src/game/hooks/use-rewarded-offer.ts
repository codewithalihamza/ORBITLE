import { useCallback, useEffect, useState } from 'react';

import {
  getAdsRuntimeSnapshot,
  isRewardedAdReady,
  preloadRewardedAd,
  subscribeAdsRuntime,
  requestRewardedOffer,
} from '@/services';
import type { RewardedOfferKind, ShowRewardedResult } from '@/services/ads/types';
import { trackRewardedAdOffered } from '@/services/analytics';
import { useSessionStore } from '@/store';

type OfferState = 'idle' | 'loading' | 'showing';

export function useRewardedOffer(kind: RewardedOfferKind) {
  const failedAttempt = useSessionStore((state) => state.failedAttempt);
  const canClaim = useSessionStore((state) => state.canClaimFailedReward(kind));
  const [offerState, setOfferState] = useState<OfferState>('idle');
  const [runtime, setRuntime] = useState(getAdsRuntimeSnapshot);

  useEffect(() => subscribeAdsRuntime(setRuntime), []);

  const available =
    Boolean(failedAttempt) &&
    canClaim &&
    runtime.nativeSupported &&
    runtime.consentReady &&
    runtime.initialized;

  const ready = available && isRewardedAdReady();
  const noFill = available && runtime.rewardedStatus === 'no_fill';

  useEffect(() => {
    if (available) {
      void preloadRewardedAd();
      void trackRewardedAdOffered(kind);
    }
  }, [available, kind]);

  const showOffer = useCallback(async (): Promise<ShowRewardedResult> => {
    if (!available) {
      return { ok: false, reason: 'unavailable' };
    }
    setOfferState('loading');
    const result = await requestRewardedOffer(kind);
    setOfferState('idle');
    return result;
  }, [available, kind]);

  return {
    available,
    ready,
    noFill,
    busy: offerState !== 'idle',
    showOffer,
  };
}
