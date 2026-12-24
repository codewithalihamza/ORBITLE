import { createEmptyInventory, sanitizeInventory, type BoosterInventory } from '@/game/boosters';
import { LAST_LEVEL_ID, LEVEL_COUNT, getLevelById, getNextLevelId } from '@/game/data/levels';
import { clampCoins, creditCoins } from '@/game/economy';
import {
  DEFAULT_ORB_THEME_ID,
  createUnlockedThemes,
  sanitizeUnlockedThemes,
  type OrbThemeId,
} from '@/game/themes';
import type { LevelDefinition } from '@/game/types';

export type PlayerProgress = {
  highestUnlocked: number;
  starsByLevel: Record<string, number>;
  scoresByLevel: Record<string, number>;
  completedLevelIds: string[];
  coins: number;
  boosters: BoosterInventory;
  unlockedThemeIds: OrbThemeId[];
  selectedThemeId: OrbThemeId;
};

export type LevelClearInput = {
  levelId: string;
  stars: number;
  score: number;
};

export type LevelClearResult = {
  progress: PlayerProgress;
  coinsAwarded: number;
  firstClear: boolean;
  stars: number;
  nextLevelId: string | undefined;
};

export const INITIAL_UNLOCKED = 1;

export function createInitialProgress(startingCoins: number): PlayerProgress {
  return {
    highestUnlocked: INITIAL_UNLOCKED,
    starsByLevel: {},
    scoresByLevel: {},
    completedLevelIds: [],
    coins: clampCoins(startingCoins),
    boosters: createEmptyInventory(),
    unlockedThemeIds: createUnlockedThemes(),
    selectedThemeId: DEFAULT_ORB_THEME_ID,
  };
}

export function starsForClear(movesRemaining: number, parMoves: number): number {
  if (movesRemaining >= parMoves + 2) {
    return 3;
  }
  if (movesRemaining >= parMoves) {
    return 2;
  }
  return 1;
}

export function isLevelUnlocked(progress: PlayerProgress, levelId: string): boolean {
  const numericId = Number(levelId);
  return Number.isFinite(numericId) && numericId >= 1 && numericId <= progress.highestUnlocked;
}

export function isLevelCompleted(progress: PlayerProgress, levelId: string): boolean {
  return progress.completedLevelIds.includes(levelId) || (progress.starsByLevel[levelId] ?? 0) > 0;
}

export function nextPlayableLevelId(levelId: string): string | undefined {
  return getNextLevelId(levelId);
}

export function clampUnlocked(value: number): number {
  if (!Number.isFinite(value)) {
    return INITIAL_UNLOCKED;
  }
  return Math.min(LEVEL_COUNT, Math.max(INITIAL_UNLOCKED, Math.trunc(value)));
}

export function completeLevel(progress: PlayerProgress, input: LevelClearInput): LevelClearResult {
  const level = getLevelById(input.levelId);
  if (!level || !isLevelUnlocked(progress, level.id)) {
    return {
      progress,
      coinsAwarded: 0,
      firstClear: false,
      stars: 0,
      nextLevelId: undefined,
    };
  }

  const stars = Math.min(3, Math.max(1, Math.trunc(input.stars)));
  const previousStars = progress.starsByLevel[level.id] ?? 0;
  const previousScore = progress.scoresByLevel[level.id] ?? 0;
  const firstClear = !isLevelCompleted(progress, level.id);
  const coinsAwarded = firstClear ? Math.max(0, Math.trunc(level.rewardCoins)) : 0;
  const credited = creditCoins(progress.coins, coinsAwarded);
  const numericId = Number(level.id);
  const unlockedNext = Number.isFinite(numericId)
    ? clampUnlocked(Math.max(progress.highestUnlocked, numericId + 1))
    : progress.highestUnlocked;

  const completedLevelIds = firstClear
    ? [...progress.completedLevelIds, level.id]
    : [...progress.completedLevelIds];

  return {
    progress: {
      ...progress,
      highestUnlocked: unlockedNext,
      starsByLevel: {
        ...progress.starsByLevel,
        [level.id]: Math.max(previousStars, stars),
      },
      scoresByLevel: {
        ...progress.scoresByLevel,
        [level.id]: Math.max(previousScore, Math.max(0, Math.trunc(input.score))),
      },
      completedLevelIds,
      coins: credited.coins,
      boosters: sanitizeInventory(progress.boosters),
      unlockedThemeIds: sanitizeUnlockedThemes(progress.unlockedThemeIds),
      selectedThemeId: progress.selectedThemeId,
    },
    coinsAwarded,
    firstClear,
    stars: Math.max(previousStars, stars),
    nextLevelId: getNextLevelId(level.id),
  };
}

export function campaignComplete(progress: PlayerProgress): boolean {
  return isLevelCompleted(progress, LAST_LEVEL_ID);
}

export function objectiveSummary(level: LevelDefinition): string {
  if (level.objective.kind === 'score') {
    return `Reach ${level.objective.target} energy`;
  }
  if (level.objective.kind === 'clearOrbs') {
    return `Clear ${level.objective.target} orbs`;
  }
  if (level.objective.kind === 'collectColor') {
    return `Collect ${level.objective.target} ${level.objective.color} orbs`;
  }
  return level.objective.targets.map((entry) => `${entry.target} ${entry.color}`).join(' · ');
}
