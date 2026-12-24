import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

export const STORAGE_KEYS = {
  settings: 'orbitle.settings.v1',
  progress: 'orbitle.progress.v1',
  attempt: 'orbitle.attempt.v1',
} as const;

export const zustandStorage: StateStorage = {
  getItem: async (name) => {
    return AsyncStorage.getItem(name);
  },
  setItem: async (name, value) => {
    await AsyncStorage.setItem(name, value);
  },
  removeItem: async (name) => {
    await AsyncStorage.removeItem(name);
  },
};

export async function clearPersistedGameData(): Promise<void> {
  await AsyncStorage.multiRemove([
    STORAGE_KEYS.settings,
    STORAGE_KEYS.progress,
    STORAGE_KEYS.attempt,
  ]);
}
