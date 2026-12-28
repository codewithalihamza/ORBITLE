import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS, zustandStorage } from '@/services/storage';
import { clampVolume, DEFAULT_SETTINGS, restoreSettings } from '@/game/settings';

type SettingsState = {
  soundEnabled: boolean;
  musicEnabled: boolean;
  hapticsEnabled: boolean;
  reducedMotion: boolean;
  tutorialCompleted: boolean;
  musicVolume: number;
  soundVolume: number;
  setMusicVolume: (value: number) => void;
  setSoundVolume: (value: number) => void;
  setTutorialCompleted: (value: boolean) => void;
  hasHydrated: boolean;
  setSoundEnabled: (value: boolean) => void;
  setMusicEnabled: (value: boolean) => void;
  setHapticsEnabled: (value: boolean) => void;
  setReducedMotion: (value: boolean) => void;
  setHasHydrated: (value: boolean) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      setMusicVolume: (value) => set({ musicVolume: clampVolume(value) }),
      setSoundVolume: (value) => set({ soundVolume: clampVolume(value) }),
      setTutorialCompleted: (value) => set({ tutorialCompleted: value }),
      hasHydrated: false,
      setSoundEnabled: (value) => set({ soundEnabled: value }),
      setMusicEnabled: (value) => set({ musicEnabled: value }),
      setHapticsEnabled: (value) => set({ hapticsEnabled: value }),
      setReducedMotion: (value) => set({ reducedMotion: value }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: STORAGE_KEYS.settings,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({
        soundEnabled: state.soundEnabled,
        musicEnabled: state.musicEnabled,
        hapticsEnabled: state.hapticsEnabled,
        reducedMotion: state.reducedMotion,
        musicVolume: state.musicVolume,
        soundVolume: state.soundVolume,
        tutorialCompleted: state.tutorialCompleted,
      }),
      merge: (persisted, current) => ({ ...current, ...restoreSettings(persisted) }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
