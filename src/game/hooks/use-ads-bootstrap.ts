import { useEffect } from 'react';

import {
  initializeAds,
  markAppLaunchForAds,
  preloadInterstitialAd,
  preloadRewardedAd,
} from '@/services';

export function useAdsBootstrap(): void {
  useEffect(() => {
    markAppLaunchForAds();
    void (async () => {
      await initializeAds();
      await Promise.all([preloadRewardedAd(), preloadInterstitialAd()]);
    })();
  }, []);
}
