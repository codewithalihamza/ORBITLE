import { useEffect } from 'react';

import { initializeAds, preloadInterstitialAd, preloadRewardedAd } from '@/services/ads';
import { markAppLaunchForAds } from '@/services/ads/frequency';

export function useAdsBootstrap(): void {
  useEffect(() => {
    markAppLaunchForAds();
    void (async () => {
      await initializeAds();
      await Promise.all([preloadRewardedAd(), preloadInterstitialAd()]);
    })();
  }, []);
}
