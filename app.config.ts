import type { ConfigContext, ExpoConfig } from 'expo/config';

import admobConfig from './src/config/admob.json';

const adsEnabled = admobConfig.enabled;

const plugins: ExpoConfig['plugins'] = [
  'expo-router',
  'expo-dev-client',
  './plugins/withLowMemoryGradle',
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
    'expo-build-properties',
    {
      android: {
        // Keep release builds within the memory available on EAS workers.
        enableMinifyInReleaseBuilds: false,
        // The production artifact targets current Play Store devices. Skia,
        // Reanimated, and Expo modules otherwise compile the whole native
        // CMake graph once per ABI, which can exhaust the EAS worker.
        buildArchs: ['arm64-v8a'],
      },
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

export default ({ config }: ConfigContext): ExpoConfig => ({
  owner: 'alihamzazaidis-team',
  name: 'ORBITLE',
  slug: 'orbitle',
  version: '1.0.1',
  orientation: 'portrait',
  icon: './assets/images/orbitle-app-logo.png',
  scheme: 'orbitle',
  userInterfaceStyle: 'dark',
  backgroundColor: '#0C0828',
  ios: {
    icon: './assets/images/orbitle-app-logo.png',
    supportsTablet: false,
  },
  android: {
    package: 'com.orbitle.game',
    versionCode: 18,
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
    eas: {
      projectId: '753b3f8d-1568-4056-bae7-fbfca60840fb',
    },
    ads: {
      enabled: adsEnabled,
    },
    admob: {
      androidAppId: adsEnabled ? admobConfig.appIds.android : '',
      iosAppId: adsEnabled ? admobConfig.appIds.ios : '',
      unitIds: admobConfig.androidUnitIds,
    },
  },
});
