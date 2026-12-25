import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import admobConfig from '@/config/admob.json';
import { getBannerAdUnitId } from '@/config/ad-units';
import { getAdsRuntimeSnapshot, subscribeAdsRuntime } from '@/services/ads';

type GoogleMobileAdsModule = typeof import('react-native-google-mobile-ads');

export function AppBanner() {
  const [runtime, setRuntime] = useState(getAdsRuntimeSnapshot);
  const [adsModule, setAdsModule] = useState<GoogleMobileAdsModule | null>(null);

  useEffect(() => subscribeAdsRuntime(setRuntime), []);

  useEffect(() => {
    if (!runtime.initialized || Platform.OS !== 'android') {
      return;
    }

    let cancelled = false;
    void import('react-native-google-mobile-ads')
      .then((module) => {
        if (!cancelled) {
          setAdsModule(module);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAdsModule(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [runtime.initialized]);

  if (
    !admobConfig.enabled ||
    Platform.OS !== 'android' ||
    !runtime.consentReady ||
    !runtime.initialized ||
    !adsModule
  ) {
    return null;
  }

  return (
    <View style={styles.container}>
      <adsModule.BannerAd
        unitId={getBannerAdUnitId()}
        size={adsModule.BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    backgroundColor: '#0C0828',
  },
});
