import fs from 'node:fs';
import path from 'node:path';

import type { ConfigContext, ExpoConfig } from 'expo/config';

/** Google-published AdMob **app** IDs for development only. */
const GOOGLE_TEST_APP_IDS = {
  android: 'ca-app-pub-3940256099942544~3347511713',
  ios: 'ca-app-pub-3940256099942544~1458002511',
} as const;

const adsEnabled = process.env.EXPO_PUBLIC_ADS_ENABLED === 'true';
const admobUnitMode = process.env.EXPO_PUBLIC_ADMOB_UNIT_MODE ?? 'test';
const androidAppId =
  process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID?.trim() || GOOGLE_TEST_APP_IDS.android;
const iosAppId = process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID?.trim() || GOOGLE_TEST_APP_IDS.ios;

const googleServicesAndroid = path.resolve(__dirname, 'google-services.json');
const googleServicesIos = path.resolve(__dirname, 'GoogleService-Info.plist');
const firebaseFilesPresent =
  fs.existsSync(googleServicesAndroid) || fs.existsSync(googleServicesIos);
const firebaseEnabled = process.env.EXPO_PUBLIC_FIREBASE_ENABLED === 'true' && firebaseFilesPresent;

const plugins: ExpoConfig['plugins'] = [
  'expo-router',
  'expo-dev-client',
  [
    'expo-splash-screen',
    {
      backgroundColor: '#0C0828',
      image: './assets/images/splash-icon.png',
      imageWidth: 76,
    },
  ],
  [
    'expo-audio',
    {
      microphonePermission: false,
      recordAudioAndroid: false,
      enableBackgroundPlayback: false,
      enableBackgroundRecording: false,
    },
  ],
];

if (adsEnabled) {
  plugins.push([
    'react-native-google-mobile-ads',
    {
      androidAppId,
      iosAppId,
    },
  ]);
}

if (firebaseEnabled) {
  plugins.push('@react-native-firebase/app');
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  name: 'ORBITLE',
  slug: 'orbitle',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'orbitle',
  userInterfaceStyle: 'dark',
  backgroundColor: '#0C0828',
  ios: {
    icon: './assets/expo.icon',
    supportsTablet: false,
    googleServicesFile: fs.existsSync(googleServicesIos) ? './GoogleService-Info.plist' : undefined,
  },
  android: {
    package: 'com.orbitle.game',
    googleServicesFile: fs.existsSync(googleServicesAndroid) ? './google-services.json' : undefined,
    adaptiveIcon: {
      backgroundColor: '#0C0828',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins,
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    ...config?.extra,
    ads: {
      enabled: adsEnabled,
    },
    firebase: {
      enabled: firebaseEnabled,
    },
    admob: {
      unitMode: admobUnitMode,
      androidAppId: adsEnabled ? androidAppId : '',
      iosAppId: adsEnabled ? iosAppId : '',
      rewardedUnitId: process.env.EXPO_PUBLIC_ADMOB_REWARDED_UNIT_ID ?? '',
      interstitialUnitId: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_UNIT_ID ?? '',
      bannerUnitId: process.env.EXPO_PUBLIC_ADMOB_BANNER_UNIT_ID ?? '',
    },
  },
});
