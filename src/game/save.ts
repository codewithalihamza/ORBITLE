import { sanitizeInventory, type BoosterInventory } from '@/game/boosters';
import { createDailyRewardState, type DailyRewardState } from '@/game/daily';
import { clampCoins, STARTING_COINS } from '@/game/economy';
import { cloneGameState } from '@/game/engine/session';
import { clampUnlocked, createInitialProgress, type PlayerProgress } from '@/game/progression';
import {
  DEFAULT_ORB_THEME_ID,
  isOrbThemeId,
  isThemeUnlocked,
  sanitizeUnlockedThemes,
} from '@/game/themes';
import type { GameState, LevelStatus, OrbColor } from '@/game/types';

export const SAVE_VERSION = 1;

export type PersistedProgressSnapshot = PlayerProgress &
  DailyRewardState & {
    lastPlayedLevelId: string | null;
    saveVersion: number;
  };

export type PersistedAttemptSnapshot = {
  saveVersion: number;
  levelId: string;
  isDailyChallenge: boolean;
  gameState: GameState;
};

const ORB_COLORS: readonly OrbColor[] = ['cyan', 'violet', 'pink', 'orange', 'yellow'];
const LEVEL_STATUSES: readonly LevelStatus[] = ['playing', 'completed', 'failed'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

export function createDefaultPersistedProgress(): PersistedProgressSnapshot {
  return {
    ...createInitialProgress(STARTING_COINS),
    ...createDailyRewardState(),
    lastPlayedLevelId: '1',
    saveVersion: SAVE_VERSION,
  };
}

export function serializeProgressSnapshot(
  snapshot: Omit<PersistedProgressSnapshot, 'saveVersion'>,
): PersistedProgressSnapshot {
  return restoreProgressSnapshot(snapshot);
}

export function restoreProgressSnapshot(saved: unknown): PersistedProgressSnapshot {
  const fallback = createDefaultPersistedProgress();
  if (!isRecord(saved)) {
    return fallback;
  }

  const starsByLevel = isRecord(saved.starsByLevel)
    ? Object.fromEntries(
        Object.entries(saved.starsByLevel).filter(
          (entry): entry is [string, number] =>
            typeof entry[1] === 'number' && Number.isFinite(entry[1]),
        ),
      )
    : fallback.starsByLevel;
  const scoresByLevel = isRecord(saved.scoresByLevel)
    ? Object.fromEntries(
        Object.entries(saved.scoresByLevel).filter(
          (entry): entry is [string, number] =>
            typeof entry[1] === 'number' && Number.isFinite(entry[1]),
        ),
      )
    : fallback.scoresByLevel;
  const completedFromStars = Object.entries(starsByLevel)
    .filter(([, stars]) => stars > 0)
    .map(([levelId]) => levelId);
  const completedLevelIds = Array.isArray(saved.completedLevelIds)
    ? saved.completedLevelIds.filter((levelId): levelId is string => typeof levelId === 'string')
    : completedFromStars;
  const unlockedThemeIds = sanitizeUnlockedThemes(
    Array.isArray(saved.unlockedThemeIds) ? saved.unlockedThemeIds : fallback.unlockedThemeIds,
  );
  const selectedThemeId =
    typeof saved.selectedThemeId === 'string' &&
    isOrbThemeId(saved.selectedThemeId) &&
    isThemeUnlocked(unlockedThemeIds, saved.selectedThemeId)
      ? saved.selectedThemeId
      : DEFAULT_ORB_THEME_ID;
  const lastPlayedLevelId = asString(saved.lastPlayedLevelId) ?? fallback.lastPlayedLevelId;
  const lastLoginClaimDate = asString(saved.lastLoginClaimDate) ?? fallback.lastLoginClaimDate;
  const lastPuzzleClaimDate =
    asString(saved.lastPuzzleClaimDate) ??
    asString(saved.dailyClaimedDate) ??
    fallback.lastPuzzleClaimDate;
  const lastPuzzleCompleteDate =
    asString(saved.lastPuzzleCompleteDate) ??
    asString(saved.dailyAttemptedDate) ??
    fallback.lastPuzzleCompleteDate;

  return {
    saveVersion: SAVE_VERSION,
    highestUnlocked: clampUnlocked(asFiniteNumber(saved.highestUnlocked, fallback.highestUnlocked)),
    starsByLevel,
    scoresByLevel,
    completedLevelIds: completedLevelIds.length > 0 ? completedLevelIds : completedFromStars,
    lastPlayedLevelId,
    coins: clampCoins(asFiniteNumber(saved.coins, fallback.coins)),
    boosters: sanitizeInventory(
      isRecord(saved.boosters) ? (saved.boosters as Partial<BoosterInventory>) : undefined,
    ),
    unlockedThemeIds,
    selectedThemeId,
    lastSeenAt:
      typeof saved.lastSeenAt === 'number' && Number.isFinite(saved.lastSeenAt)
        ? saved.lastSeenAt
        : fallback.lastSeenAt,
    lastLoginClaimDate,
    loginStreak: Math.max(0, Math.trunc(asFiniteNumber(saved.loginStreak, 0))),
    lastPuzzleClaimDate,
    lastPuzzleCompleteDate,
  };
}

function isOrbColor(value: unknown): value is OrbColor {
  return typeof value === 'string' && ORB_COLORS.includes(value as OrbColor);
}

export function isRestorableGameState(value: unknown): value is GameState {
  if (!isRecord(value) || !isRecord(value.board) || !Array.isArray(value.board.cells)) {
    return false;
  }
  if (typeof value.levelId !== 'string' || value.levelId.length === 0) {
    return false;
  }
  if (!LEVEL_STATUSES.includes(value.status as LevelStatus)) {
    return false;
  }
  if (!Array.isArray(value.colors) || !value.colors.every(isOrbColor)) {
    return false;
  }
  if (!Array.isArray(value.objectives) || !isRecord(value.selectedConnection)) {
    return false;
  }
  return (
    Number.isFinite(value.score) &&
    Number.isFinite(value.movesUsed) &&
    Number.isFinite(value.movesRemaining) &&
    Number.isFinite(value.rngState) &&
    Number.isFinite(value.board.rows) &&
    Number.isFinite(value.board.cols)
  );
}

export function serializeAttemptSnapshot(input: {
  levelId: string;
  isDailyChallenge: boolean;
  gameState: GameState;
}): PersistedAttemptSnapshot | null {
  if (input.gameState.status !== 'playing') {
    return null;
  }
  const gameState = cloneGameState(input.gameState);
  gameState.selectedConnection = { cells: [], color: null };
  return {
    saveVersion: SAVE_VERSION,
    levelId: input.levelId,
    isDailyChallenge: input.isDailyChallenge,
    gameState,
  };
}

export function restoreAttemptSnapshot(saved: unknown): PersistedAttemptSnapshot | null {
  if (!isRecord(saved) || typeof saved.levelId !== 'string') {
    return null;
  }
  if (!isRestorableGameState(saved.gameState)) {
    return null;
  }
  if (saved.gameState.levelId !== saved.levelId || saved.gameState.status !== 'playing') {
    return null;
  }
  return {
    saveVersion: SAVE_VERSION,
    levelId: saved.levelId,
    isDailyChallenge: saved.isDailyChallenge === true,
    gameState: cloneGameState(saved.gameState),
  };
}
