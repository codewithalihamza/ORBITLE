import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { FIRST_LEVEL_ID } from '@/game/data';
import { DAILY_REWARD_COINS, getLocalDateKey, getPlayerLevel, STARTING_COINS } from '@/game/daily';
import {
  completeLevel,
  createInitialProgress,
  isLevelCompleted,
  isLevelUnlocked,
  type PlayerProgress,
} from '@/game/progression';
import { STORAGE_KEYS, zustandStorage } from '@/services';

export type LastLevelResult = {
  levelId: string;
  status: 'completed' | 'failed';
  score: number;
  stars: number;
  coinsAwarded: number;
  firstClear: boolean;
  movesRemaining: number;
};

type ProgressState = PlayerProgress & {
  lastPlayedLevelId: string | null;
  dailyClaimedDate: string | null;
  dailyAttemptedDate: string | null;
  lastResult: LastLevelResult | null;
  hasHydrated: boolean;
  isLevelUnlocked: (levelId: string) => boolean;
  isLevelCompleted: (levelId: string) => boolean;
  getStars: (levelId: string) => number;
  getScore: (levelId: string) => number;
  getPlayerLevel: () => number;
  markLevelOpened: (levelId: string) => void;
  markDailyAttempted: () => void;
  claimDailyReward: () => boolean;
  addCoins: (amount: number) => void;
  resetProgress: () => void;
  recordLevelResult: (input: {
    levelId: string;
    stars: number;
    score: number;
    movesRemaining: number;
  }) => LastLevelResult;
  recordLevelFailure: (input: {
    levelId: string;
    score: number;
    movesRemaining: number;
  }) => LastLevelResult;
  setHasHydrated: (value: boolean) => void;
};

const INITIAL_PROGRESS = createInitialProgress(STARTING_COINS);

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...INITIAL_PROGRESS,
      lastPlayedLevelId: FIRST_LEVEL_ID,
      dailyClaimedDate: null,
      dailyAttemptedDate: null,
      lastResult: null,
      hasHydrated: false,
      isLevelUnlocked: (levelId) => isLevelUnlocked(get(), levelId),
      isLevelCompleted: (levelId) => isLevelCompleted(get(), levelId),
      getStars: (levelId) => get().starsByLevel[levelId] ?? 0,
      getScore: (levelId) => get().scoresByLevel[levelId] ?? 0,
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
          ...createInitialProgress(STARTING_COINS),
          lastPlayedLevelId: FIRST_LEVEL_ID,
          dailyClaimedDate: null,
          dailyAttemptedDate: null,
          lastResult: null,
        }),
      recordLevelResult: ({ levelId, stars, score, movesRemaining }) => {
        const outcome = completeLevel(get(), { levelId, stars, score });
        const lastResult: LastLevelResult = {
          levelId,
          status: 'completed',
          score,
          stars: outcome.stars,
          coinsAwarded: outcome.coinsAwarded,
          firstClear: outcome.firstClear,
          movesRemaining,
        };
        set({
          ...outcome.progress,
          lastResult,
        });
        return lastResult;
      },
      recordLevelFailure: ({ levelId, score, movesRemaining }) => {
        const lastResult: LastLevelResult = {
          levelId,
          status: 'failed',
          score,
          stars: 0,
          coinsAwarded: 0,
          firstClear: false,
          movesRemaining,
        };
        set({ lastResult });
        return lastResult;
      },
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: STORAGE_KEYS.progress,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({
        highestUnlocked: state.highestUnlocked,
        starsByLevel: state.starsByLevel,
        scoresByLevel: state.scoresByLevel,
        completedLevelIds: state.completedLevelIds,
        lastPlayedLevelId: state.lastPlayedLevelId,
        coins: state.coins,
        dailyClaimedDate: state.dailyClaimedDate,
        dailyAttemptedDate: state.dailyAttemptedDate,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<ProgressState>;
        const starsByLevel = saved.starsByLevel ?? current.starsByLevel;
        const completedFromStars = Object.entries(starsByLevel)
          .filter(([, stars]) => stars > 0)
          .map(([levelId]) => levelId);

        return {
          ...current,
          ...saved,
          coins: typeof saved.coins === 'number' ? saved.coins : current.coins,
          scoresByLevel: saved.scoresByLevel ?? current.scoresByLevel,
          completedLevelIds:
            saved.completedLevelIds && saved.completedLevelIds.length > 0
              ? saved.completedLevelIds
              : completedFromStars,
          dailyClaimedDate: saved.dailyClaimedDate ?? current.dailyClaimedDate,
          dailyAttemptedDate: saved.dailyAttemptedDate ?? current.dailyAttemptedDate,
          lastResult: current.lastResult,
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
