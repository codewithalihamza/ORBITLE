import { Platform } from 'react-native';

import admobConfig from './admob.json';

type AdFormat = keyof typeof admobConfig.androidUnitIds;

export function isAdmobProductionUnits(): boolean {
  return !__DEV__ && Platform.OS === 'android';
}

function getAdUnitId(format: AdFormat): string {
  if (!__DEV__ && Platform.OS === 'android') {
    return admobConfig.androidUnitIds[format];
  }
  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  return admobConfig.testUnitIds[platform][format];
}

export const getAppOpenAdUnitId = () => getAdUnitId('appOpen');
export const getBannerAdUnitId = () => getAdUnitId('banner');
export const getInterstitialAdUnitId = () => getAdUnitId('interstitial');
export const getRewardedAdUnitId = () => getAdUnitId('rewarded');
