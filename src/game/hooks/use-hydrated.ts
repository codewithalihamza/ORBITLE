import { useProgressStore, useSettingsStore } from '@/store';

export function useStoresHydrated(): boolean {
  const settingsHydrated = useSettingsStore((state) => state.hasHydrated);
  const progressHydrated = useProgressStore((state) => state.hasHydrated);
  return settingsHydrated && progressHydrated;
}
