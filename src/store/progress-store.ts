import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import {
  BOOSTERS,
  consumeBooster,
  grantBooster,
  sanitizeInventory,
  type BoosterId,
} from '@/game/boosters';
import { FIRST_LEVEL_ID } from '@/game/data';
import {
  applyDailyClaim,
  createDailyRewardState,
  evaluateDailyClaim,
  getPlayerLevel,
  markDailyPuzzleComplete,
  observeDailyClock,
  STARTING_COINS,
  type DailyClaimCheck,
  type DailyRewardState,
} from '@/game/daily';
import { clampCoins, creditCoins, debitCoins } from '@/game/economy';
import {
  completeLevel,
  createInitialProgress,
  isLevelCompleted,
  isLevelUnlocked,
  type PlayerProgress,
} from '@/game/progression';
import {
  DEFAULT_ORB_THEME_ID,
  getOrbTheme,
  isOrbThemeId,
  isThemeUnlocked,
  sanitizeUnlockedThemes,
  type OrbThemeId,
} from '@/game/themes';
import { STORAGE_KEYS, zustandStorage } from '@/services/storage';

export type LastLevelResult = {
  levelId: string;
  status: 'completed' | 'failed';
  score: number;
  stars: number;
  coinsAwarded: number;
  firstClear: boolean;
  movesRemaining: number;
};

type ProgressState = PlayerProgress &
  DailyRewardState & {
    lastPlayedLevelId: string | null;
    lastResult: LastLevelResult | null;
    hasHydrated: boolean;
    isLevelUnlocked: (levelId: string) => boolean;
    isLevelCompleted: (levelId: string) => boolean;
    getStars: (levelId: string) => number;
    getScore: (levelId: string) => number;
    getPlayerLevel: () => number;
    markLevelOpened: (levelId: string) => void;
    touchDailyClock: () => void;
    getDailyLoginStatus: () => DailyClaimCheck;
    getDailyPuzzleStatus: () => DailyClaimCheck;
    claimDailyLoginReward: () => DailyClaimCheck;
    completeDailyPuzzle: () => DailyClaimCheck;
    purchaseBooster: (id: BoosterId) => boolean;
    consumeBooster: (id: BoosterId) => boolean;
    purchaseTheme: (id: OrbThemeId) => boolean;
    selectTheme: (id: OrbThemeId) => boolean;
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
const INITIAL_DAILY = createDailyRewardState();

function dailySlice(state: ProgressState): DailyRewardState {
  return {
    lastSeenAt: state.lastSeenAt,
    lastLoginClaimDate: state.lastLoginClaimDate,
    loginStreak: state.loginStreak,
    lastPuzzleClaimDate: state.lastPuzzleClaimDate,
    lastPuzzleCompleteDate: state.lastPuzzleCompleteDate,
  };
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      ...INITIAL_PROGRESS,
      ...INITIAL_DAILY,
      lastPlayedLevelId: FIRST_LEVEL_ID,
      lastResult: null,
      hasHydrated: false,
      isLevelUnlocked: (levelId) => isLevelUnlocked(get(), levelId),
      isLevelCompleted: (levelId) => isLevelCompleted(get(), levelId),
      getStars: (levelId) => get().starsByLevel[levelId] ?? 0,
      getScore: (levelId) => get().scoresByLevel[levelId] ?? 0,
      getPlayerLevel: () => getPlayerLevel(get().highestUnlocked, get().starsByLevel),
      markLevelOpened: (levelId) => set({ lastPlayedLevelId: levelId }),
      touchDailyClock: () => set(observeDailyClock(dailySlice(get()))),
      getDailyLoginStatus: () => evaluateDailyClaim(dailySlice(get()), 'login'),
      getDailyPuzzleStatus: () => evaluateDailyClaim(dailySlice(get()), 'puzzle'),
      claimDailyLoginReward: () => {
        const result = applyDailyClaim(dailySlice(get()), 'login');
        if (!result.check.allowed) {
          set(result.state);
          return result.check;
        }
        const credited = creditCoins(get().coins, result.check.coins);
        set({
          ...result.state,
          coins: credited.coins,
        });
        return result.check;
      },
      completeDailyPuzzle: () => {
        const completed = markDailyPuzzleComplete(dailySlice(get()));
        const paid = applyDailyClaim(completed, 'puzzle');
        if (!paid.check.allowed) {
          set(paid.state);
          return paid.check;
        }
        const credited = creditCoins(get().coins, paid.check.coins);
        set({
          ...paid.state,
          coins: credited.coins,
        });
        return paid.check;
      },
      purchaseBooster: (id) => {
        const booster = BOOSTERS[id];
        const spent = debitCoins(get().coins, booster.cost);
        if (!spent.ok) {
          return false;
        }
        set({
          coins: spent.coins,
          boosters: grantBooster(get().boosters, id, 1),
        });
        return true;
      },
      consumeBooster: (id) => {
        const used = consumeBooster(get().boosters, id);
        if (!used.ok) {
          return false;
        }
        set({ boosters: used.inventory });
        return true;
      },
      purchaseTheme: (id) => {
        const theme = getOrbTheme(id);
        if (isThemeUnlocked(get().unlockedThemeIds, theme.id)) {
          set({ selectedThemeId: theme.id });
          return true;
        }
        const spent = debitCoins(get().coins, theme.cost);
        if (!spent.ok) {
          return false;
        }
        set({
          coins: spent.coins,
          unlockedThemeIds: sanitizeUnlockedThemes([...get().unlockedThemeIds, theme.id]),
          selectedThemeId: theme.id,
        });
        return true;
      },
      selectTheme: (id) => {
        if (!isOrbThemeId(id) || !isThemeUnlocked(get().unlockedThemeIds, id)) {
          return false;
        }
        set({ selectedThemeId: id });
        return true;
      },
      resetProgress: () =>
        set({
          ...createInitialProgress(STARTING_COINS),
          ...createDailyRewardState(),
          lastPlayedLevelId: FIRST_LEVEL_ID,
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
        boosters: state.boosters,
        unlockedThemeIds: state.unlockedThemeIds,
        selectedThemeId: state.selectedThemeId,
        lastSeenAt: state.lastSeenAt,
        lastLoginClaimDate: state.lastLoginClaimDate,
        loginStreak: state.loginStreak,
        lastPuzzleClaimDate: state.lastPuzzleClaimDate,
        lastPuzzleCompleteDate: state.lastPuzzleCompleteDate,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<ProgressState> & {
          dailyClaimedDate?: string | null;
          dailyAttemptedDate?: string | null;
        };
        const starsByLevel = saved.starsByLevel ?? current.starsByLevel;
        const completedFromStars = Object.entries(starsByLevel)
          .filter(([, stars]) => stars > 0)
          .map(([levelId]) => levelId);
        const unlockedThemeIds = sanitizeUnlockedThemes(saved.unlockedThemeIds);
        const selectedThemeId =
          saved.selectedThemeId &&
          isOrbThemeId(saved.selectedThemeId) &&
          isThemeUnlocked(unlockedThemeIds, saved.selectedThemeId)
            ? saved.selectedThemeId
            : DEFAULT_ORB_THEME_ID;

        return {
          ...current,
          ...saved,
          coins: clampCoins(typeof saved.coins === 'number' ? saved.coins : current.coins),
          scoresByLevel: saved.scoresByLevel ?? current.scoresByLevel,
          completedLevelIds:
            saved.completedLevelIds && saved.completedLevelIds.length > 0
              ? saved.completedLevelIds
              : completedFromStars,
          boosters: sanitizeInventory(saved.boosters),
          unlockedThemeIds,
          selectedThemeId,
          lastSeenAt: typeof saved.lastSeenAt === 'number' ? saved.lastSeenAt : current.lastSeenAt,
          lastLoginClaimDate: saved.lastLoginClaimDate ?? current.lastLoginClaimDate,
          loginStreak:
            typeof saved.loginStreak === 'number' ? Math.max(0, Math.trunc(saved.loginStreak)) : 0,
          lastPuzzleClaimDate:
            saved.lastPuzzleClaimDate ?? saved.dailyClaimedDate ?? current.lastPuzzleClaimDate,
          lastPuzzleCompleteDate:
            saved.lastPuzzleCompleteDate ??
            saved.dailyAttemptedDate ??
            current.lastPuzzleCompleteDate,
          lastResult: current.lastResult,
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
