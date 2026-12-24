import Constants from 'expo-constants';
import { Platform } from 'react-native';

type AdmobExtra = {
  unitMode?: string;
  rewardedUnitId?: string;
  interstitialUnitId?: string;
  bannerUnitId?: string;
};

const GOOGLE_TEST_UNITS = {
  android: {
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    banner: 'ca-app-pub-3940256099942544/6300978111',
  },
  ios: {
    rewarded: 'ca-app-pub-3940256099942544/1712485313',
    interstitial: 'ca-app-pub-3940256099942544/4411468910',
    banner: 'ca-app-pub-3940256099942544/2934735716',
  },
} as const;

function admobExtra(): AdmobExtra {
  return (Constants.expoConfig?.extra?.admob ?? {}) as AdmobExtra;
}

function testUnit(kind: keyof (typeof GOOGLE_TEST_UNITS)['android']): string {
  if (Platform.OS === 'ios') {
    return GOOGLE_TEST_UNITS.ios[kind];
  }
  return GOOGLE_TEST_UNITS.android[kind];
}

function productionUnit(
  id: string | undefined,
  kind: keyof (typeof GOOGLE_TEST_UNITS)['android'],
): string {
  const trimmed = id?.trim();
  if (!trimmed) {
    return testUnit(kind);
  }
  return trimmed;
}

export function isAdmobProductionUnits(): boolean {
  return admobExtra().unitMode === 'production';
}

export function getRewardedAdUnitId(): string {
  const extra = admobExtra();
  if (extra.unitMode === 'production') {
    return productionUnit(extra.rewardedUnitId, 'rewarded');
  }
  return testUnit('rewarded');
}

export function getInterstitialAdUnitId(): string {
  const extra = admobExtra();
  if (extra.unitMode === 'production') {
    return productionUnit(extra.interstitialUnitId, 'interstitial');
  }
  return testUnit('interstitial');
}

export function getBannerAdUnitId(): string {
  const extra = admobExtra();
  if (extra.unitMode === 'production') {
    return productionUnit(extra.bannerUnitId, 'banner');
  }
  return testUnit('banner');
}
