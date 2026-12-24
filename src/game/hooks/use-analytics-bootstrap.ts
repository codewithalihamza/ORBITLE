import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { markAnalyticsBackground, startAnalyticsSession } from '@/services/analytics';

export function useAnalyticsBootstrap(): void {
  useEffect(() => {
    void startAnalyticsSession();

    const handleAppState = (next: AppStateStatus) => {
      if (next === 'active') {
        void startAnalyticsSession();
        return;
      }
      void markAnalyticsBackground();
    };

    const subscription = AppState.addEventListener('change', handleAppState);
    return () => {
      subscription.remove();
    };
  }, []);
}
