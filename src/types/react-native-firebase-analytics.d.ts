declare module '@react-native-firebase/analytics' {
  type AnalyticsParams = Record<string, string | number | boolean>;

  type AnalyticsModule = {
    logEvent: (name: string, params?: AnalyticsParams) => Promise<void>;
    setAnalyticsCollectionEnabled: (enabled: boolean) => Promise<void>;
  };

  export default function analytics(): AnalyticsModule;
}
