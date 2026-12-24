import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { FIRST_LEVEL_ID } from '@/game/data';
import { STORAGE_KEYS, zustandStorage } from '@/services';

type ProgressState = {
  highestUnlocked: number;
  starsByLevel: Record<string, number>;
  lastPlayedLevelId: string | null;
  hasHydrated: boolean;
  isLevelUnlocked: (levelId: string) => boolean;
  getStars: (levelId: string) => number;
  markLevelOpened: (levelId: string) => void;
  resetProgress: () => void;
  setHasHydrated: (value: boolean) => void;
};

const INITIAL_UNLOCKED = 1;

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      highestUnlocked: INITIAL_UNLOCKED,
      starsByLevel: {},
      lastPlayedLevelId: FIRST_LEVEL_ID,
      hasHydrated: false,
      isLevelUnlocked: (levelId) => {
        const numericId = Number(levelId);
        return Number.isFinite(numericId) && numericId <= get().highestUnlocked;
      },
      getStars: (levelId) => get().starsByLevel[levelId] ?? 0,
      markLevelOpened: (levelId) => set({ lastPlayedLevelId: levelId }),
      resetProgress: () =>
        set({
          highestUnlocked: INITIAL_UNLOCKED,
          starsByLevel: {},
          lastPlayedLevelId: FIRST_LEVEL_ID,
        }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: STORAGE_KEYS.progress,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({
        highestUnlocked: state.highestUnlocked,
        starsByLevel: state.starsByLevel,
        lastPlayedLevelId: state.lastPlayedLevelId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
