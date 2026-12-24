import type { ConfigContext, ExpoConfig } from 'expo/config';

/** Google-published AdMob **app** IDs for development only. */
const GOOGLE_TEST_APP_IDS = {
  android: 'ca-app-pub-3940256099942544~3347511713',
  ios: 'ca-app-pub-3940256099942544~1458002511',
} as const;

const admobUnitMode = process.env.EXPO_PUBLIC_ADMOB_UNIT_MODE ?? 'test';
const androidAppId =
  process.env.EXPO_PUBLIC_ADMOB_ANDROID_APP_ID?.trim() || GOOGLE_TEST_APP_IDS.android;
const iosAppId = process.env.EXPO_PUBLIC_ADMOB_IOS_APP_ID?.trim() || GOOGLE_TEST_APP_IDS.ios;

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
  },
  android: {
    package: 'com.orbitle.game',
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
  plugins: [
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
    [
      'react-native-google-mobile-ads',
      {
        androidAppId,
        iosAppId,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    ...config?.extra,
    admob: {
      unitMode: admobUnitMode,
      androidAppId,
      iosAppId,
      rewardedUnitId: process.env.EXPO_PUBLIC_ADMOB_REWARDED_UNIT_ID ?? '',
      interstitialUnitId: process.env.EXPO_PUBLIC_ADMOB_INTERSTITIAL_UNIT_ID ?? '',
      bannerUnitId: process.env.EXPO_PUBLIC_ADMOB_BANNER_UNIT_ID ?? '',
    },
  },
});
