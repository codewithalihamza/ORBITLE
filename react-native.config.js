const adsEnabled = process.env.EXPO_PUBLIC_ADS_ENABLED === 'true';
const firebaseEnabled = process.env.EXPO_PUBLIC_FIREBASE_ENABLED === 'true';

module.exports = {
  dependencies: {
    ...(adsEnabled
      ? {}
      : {
          'react-native-google-mobile-ads': {
            platforms: {
              android: null,
              ios: null,
            },
          },
        }),
    ...(firebaseEnabled
      ? {}
      : {
          '@react-native-firebase/app': {
            platforms: {
              android: null,
              ios: null,
            },
          },
          '@react-native-firebase/analytics': {
            platforms: {
              android: null,
              ios: null,
            },
          },
        }),
  },
};
