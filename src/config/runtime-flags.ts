import Constants from 'expo-constants';

type RuntimeExtra = {
  ads?: {
    enabled?: boolean;
  };
};

function extra(): RuntimeExtra {
  return (Constants.expoConfig?.extra ?? {}) as RuntimeExtra;
}

export function areAdsEnabled(): boolean {
  // Google Mobile Ads is a compiled native module. Only an EAS standalone
  // binary is guaranteed to contain it; Expo Go and generic dev clients may
  // run this JavaScript bundle without RNGoogleMobileAdsModule.
  return extra().ads?.enabled === true && Constants.executionEnvironment === 'standalone';
}

export function isFirebaseNativeEnabled(): boolean {
  return false;
}
