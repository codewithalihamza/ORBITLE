import { isFirebaseNativeEnabled } from '@/config/runtime-flags';

import type { AnalyticsEventName, AnalyticsParams } from './events';

type NativeAnalytics = {
  logEvent: (name: string, params?: AnalyticsParams) => Promise<void>;
  setAnalyticsCollectionEnabled: (enabled: boolean) => Promise<void>;
};

let nativeAnalytics: NativeAnalytics | null | undefined;

async function loadNativeAnalytics(): Promise<NativeAnalytics | null> {
  if (!isFirebaseNativeEnabled()) {
    return null;
  }
  if (nativeAnalytics !== undefined) {
    return nativeAnalytics;
  }

  try {
    const module = await import('@react-native-firebase/analytics').catch(() => null);
    if (!module) {
      nativeAnalytics = null;
      return null;
    }
    const analytics = module.default();
    await analytics.setAnalyticsCollectionEnabled(true);
    nativeAnalytics = analytics;
    return nativeAnalytics;
  } catch {
    nativeAnalytics = null;
    return null;
  }
}

export async function emitAnalyticsEvent(
  name: AnalyticsEventName,
  params: AnalyticsParams,
): Promise<void> {
  if (__DEV__) {
    console.info(`[analytics] ${name}`, params);
  }

  const analytics = await loadNativeAnalytics();
  if (!analytics) {
    return;
  }

  try {
    if (name === 'first_open') {
      return;
    }
    await analytics.logEvent(name, params);
  } catch {
    // Analytics must never interrupt gameplay.
  }
}
