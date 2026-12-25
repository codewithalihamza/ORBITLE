import { useEffect } from 'react';

import {
  initializeAds,
  preloadInterstitialAd,
  preloadRewardedAd,
  showAppOpenAdAtLaunch,
} from '@/services/ads';

export function useAdsBootstrap(): void {
  useEffect(() => {
    void (async () => {
      await initializeAds();
      void showAppOpenAdAtLaunch();
      await Promise.all([preloadRewardedAd(), preloadInterstitialAd()]);
    })();
  }, []);
}
