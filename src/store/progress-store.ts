import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { FIRST_LEVEL_ID } from '@/game/data';
import { DAILY_REWARD_COINS, getLocalDateKey, getPlayerLevel, STARTING_COINS } from '@/game/daily';
import { STORAGE_KEYS, zustandStorage } from '@/services';

type ProgressState = {
  highestUnlocked: number;
  starsByLevel: Record<string, number>;
  lastPlayedLevelId: string | null;
  coins: number;
  dailyClaimedDate: string | null;
  dailyAttemptedDate: string | null;
  hasHydrated: boolean;
  isLevelUnlocked: (levelId: string) => boolean;
  getStars: (levelId: string) => number;
  getPlayerLevel: () => number;
  markLevelOpened: (levelId: string) => void;
  markDailyAttempted: () => void;
  claimDailyReward: () => boolean;
  addCoins: (amount: number) => void;
  resetProgress: () => void;
  recordLevelResult: (levelId: string, stars: number) => void;
  setHasHydrated: (value: boolean) => void;
};

const INITIAL_UNLOCKED = 1;

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      highestUnlocked: INITIAL_UNLOCKED,
      starsByLevel: {},
      lastPlayedLevelId: FIRST_LEVEL_ID,
      coins: STARTING_COINS,
      dailyClaimedDate: null,
      dailyAttemptedDate: null,
      hasHydrated: false,
      isLevelUnlocked: (levelId) => {
        const numericId = Number(levelId);
        return Number.isFinite(numericId) && numericId <= get().highestUnlocked;
      },
      getStars: (levelId) => get().starsByLevel[levelId] ?? 0,
      getPlayerLevel: () => getPlayerLevel(get().highestUnlocked, get().starsByLevel),
      markLevelOpened: (levelId) => set({ lastPlayedLevelId: levelId }),
      markDailyAttempted: () => set({ dailyAttemptedDate: getLocalDateKey() }),
      claimDailyReward: () => {
        const today = getLocalDateKey();
        if (get().dailyClaimedDate === today) {
          return false;
        }
        set({
          coins: get().coins + DAILY_REWARD_COINS,
          dailyClaimedDate: today,
        });
        return true;
      },
      addCoins: (amount) => set({ coins: Math.max(0, get().coins + amount) }),
      resetProgress: () =>
        set({
          highestUnlocked: INITIAL_UNLOCKED,
          starsByLevel: {},
          lastPlayedLevelId: FIRST_LEVEL_ID,
          coins: STARTING_COINS,
          dailyClaimedDate: null,
          dailyAttemptedDate: null,
        }),
      recordLevelResult: (levelId, stars) => {
        const numericId = Number(levelId);
        if (!Number.isFinite(numericId)) {
          return;
        }
        set((state) => ({
          starsByLevel: {
            ...state.starsByLevel,
            [levelId]: Math.max(state.starsByLevel[levelId] ?? 0, stars),
          },
          highestUnlocked: Math.max(state.highestUnlocked, numericId + 1),
        }));
      },
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: STORAGE_KEYS.progress,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({
        highestUnlocked: state.highestUnlocked,
        starsByLevel: state.starsByLevel,
        lastPlayedLevelId: state.lastPlayedLevelId,
        coins: state.coins,
        dailyClaimedDate: state.dailyClaimedDate,
        dailyAttemptedDate: state.dailyAttemptedDate,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<ProgressState>;
        return {
          ...current,
          ...saved,
          coins: typeof saved.coins === 'number' ? saved.coins : current.coins,
          dailyClaimedDate: saved.dailyClaimedDate ?? current.dailyClaimedDate,
          dailyAttemptedDate: saved.dailyAttemptedDate ?? current.dailyAttemptedDate,
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
