import {
  buy,
  spin,
  goals,
  restoreRewards,
  freshRewards,
  loseLife,
  type Product,
  type Rewards,
} from '@/game/rewards';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { BOOSTERS, consumeBooster, grantBooster, type BoosterId } from '@/game/boosters';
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
import { creditCoins, debitCoins } from '@/game/economy';
import {
  completeLevel,
  createInitialProgress,
  isLevelCompleted,
  isLevelUnlocked,
  type PlayerProgress,
} from '@/game/progression';
import {
  getOrbTheme,
  isOrbThemeId,
  isThemeUnlocked,
  sanitizeUnlockedThemes,
  type OrbThemeId,
} from '@/game/themes';
import { restoreProgressSnapshot } from '@/game/save';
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
    rewards: Rewards;
    buyPack: (id: Product) => boolean;
    claimPrize: (key: string) => boolean;
    spinWheel: () => number;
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
      rewards: freshRewards(),
      buyPack: (id) => {
        const patch = buy(get(), id);
        if (!patch) return false;
        set(patch);
        return true;
      },
      claimPrize: (key) => {
        const p = get();
        const goal = goals(p).find((g) => g.key === key);
        if (!goal?.ready || p.rewards.claimed.includes(key)) return false;
        set({
          coins: p.coins + goal.coins,
          rewards: { ...p.rewards, claimed: [...p.rewards.claimed, key] },
        });
        return true;
      },
      spinWheel: () => {
        const p = get();
        if (p.getDailyLoginStatus().reason === 'clockRollback') return -1;
        const result = spin(p);
        if (!result) return -1;
        const { index, ...patch } = result;
        set({ ...patch, lastSeenAt: Date.now() });
        return index;
      },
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
          rewards: freshRewards(),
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
          stars: Math.min(3, Math.max(1, Math.trunc(stars))),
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
        set({ lastResult, rewards: loseLife(get().rewards) });
        return lastResult;
      },
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: STORAGE_KEYS.progress,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({
        rewards: state.rewards,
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
        const restored = restoreProgressSnapshot(persisted ?? current);
        return {
          ...current,
          ...restored,
          rewards: restoreRewards((persisted as Partial<ProgressState>)?.rewards),
          lastResult: current.lastResult,
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
