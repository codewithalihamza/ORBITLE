import fs from 'node:fs';
import path from 'node:path';

import type { ConfigContext, ExpoConfig } from 'expo/config';

import admobConfig from './src/config/admob.json';

const adsEnabled = admobConfig.enabled;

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
      androidAppId: admobConfig.appIds.android,
      iosAppId: admobConfig.appIds.ios,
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
  icon: './assets/images/orbitle-app-logo.png',
  scheme: 'orbitle',
  userInterfaceStyle: 'dark',
  backgroundColor: '#0C0828',
  ios: {
    icon: './assets/images/orbitle-app-logo.png',
    supportsTablet: false,
    googleServicesFile: fs.existsSync(googleServicesIos) ? './GoogleService-Info.plist' : undefined,
  },
  android: {
    package: 'com.orbitle.game',
    googleServicesFile: fs.existsSync(googleServicesAndroid) ? './google-services.json' : undefined,
    adaptiveIcon: {
      backgroundColor: '#0C0828',
      foregroundImage: './assets/images/orbitle-adaptive-foreground.png',
      monochromeImage: './assets/images/orbitle-monochrome.png',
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
      androidAppId: adsEnabled ? admobConfig.appIds.android : '',
      iosAppId: adsEnabled ? admobConfig.appIds.ios : '',
      unitIds: admobConfig.androidUnitIds,
    },
  },
});
