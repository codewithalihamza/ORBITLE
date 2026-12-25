const adsEnabled = require('./src/config/admob.json').enabled;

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
  },
};
