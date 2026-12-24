import Constants from 'expo-constants';

type RuntimeExtra = {
  ads?: {
    enabled?: boolean;
  };
  firebase?: {
    enabled?: boolean;
  };
};

function extra(): RuntimeExtra {
  return (Constants.expoConfig?.extra ?? {}) as RuntimeExtra;
}

export function areAdsEnabled(): boolean {
  return extra().ads?.enabled === true;
}

export function isFirebaseNativeEnabled(): boolean {
  return extra().firebase?.enabled === true;
}
