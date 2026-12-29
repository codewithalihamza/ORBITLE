import { isCampaignLevelId } from '@/game/data/levels';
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
            isCampaignLevelId(entry[0]) &&
            typeof entry[1] === 'number' &&
            Number.isFinite(entry[1]) &&
            entry[1] >= 0,
        ),
      )
    : fallback.starsByLevel;
  const scoresByLevel = isRecord(saved.scoresByLevel)
    ? Object.fromEntries(
        Object.entries(saved.scoresByLevel).filter(
          (entry): entry is [string, number] =>
            isCampaignLevelId(entry[0]) &&
            typeof entry[1] === 'number' &&
            Number.isFinite(entry[1]) &&
            entry[1] >= 0,
        ),
      )
    : fallback.scoresByLevel;
  const completedFromStars = Object.entries(starsByLevel)
    .filter(([, stars]) => stars > 0)
    .map(([levelId]) => levelId);
  const completedLevelIds = Array.isArray(saved.completedLevelIds)
    ? saved.completedLevelIds.filter(
        (levelId): levelId is string => typeof levelId === 'string' && isCampaignLevelId(levelId),
      )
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
  const lastPlayedLevelId =
    typeof saved.lastPlayedLevelId === 'string' &&
    isCampaignLevelId(saved.lastPlayedLevelId) &&
    Number(saved.lastPlayedLevelId) <= clampUnlocked(asFiniteNumber(saved.highestUnlocked, 1))
      ? saved.lastPlayedLevelId
      : fallback.lastPlayedLevelId;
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
    highestUnlocked:
      saved.highestUnlocked === 100 &&
      (completedLevelIds.includes('100') || completedFromStars.includes('100'))
        ? 101
        : clampUnlocked(asFiniteNumber(saved.highestUnlocked, fallback.highestUnlocked)),
    starsByLevel: Object.fromEntries(
      Object.entries(starsByLevel).map(([id, stars]) => [id, Math.min(3, Math.trunc(stars))]),
    ),
    scoresByLevel: Object.fromEntries(
      Object.entries(scoresByLevel).map(([id, score]) => [id, Math.trunc(score)]),
    ),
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
  if (
    !Array.isArray(value.colors) ||
    value.colors.length === 0 ||
    !value.colors.every(isOrbColor)
  ) {
    return false;
  }
  if (!Array.isArray(value.objectives) || !isRecord(value.selectedConnection)) {
    return false;
  }
  const { rows, cols, cells, nextOrbId } = value.board;
  const nonnegativeInteger = (item: unknown): item is number =>
    typeof item === 'number' && Number.isSafeInteger(item) && item >= 0;
  if (
    !nonnegativeInteger(rows) ||
    !nonnegativeInteger(cols) ||
    rows < 1 ||
    cols < 1 ||
    rows > 12 ||
    cols > 12 ||
    cells.length !== rows ||
    !nonnegativeInteger(nextOrbId)
  )
    return false;
  const ids = new Set<string>();
  for (let row = 0; row < rows; row += 1) {
    const line: unknown = cells[row];
    if (!Array.isArray(line) || line.length !== cols) return false;
    for (let col = 0; col < cols; col += 1) {
      const cell: unknown = line[col];
      if (
        !isRecord(cell) ||
        cell.row !== row ||
        cell.col !== col ||
        typeof cell.obstacle !== 'boolean' ||
        typeof cell.locked !== 'boolean' ||
        !nonnegativeInteger(cell.lockHits) ||
        (cell.layers !== undefined &&
          (!nonnegativeInteger(cell.layers) || Number(cell.layers) > 2)) ||
        [cell.item, cell.crystal, cell.frozen].some(
          (v) => v !== undefined && typeof v !== 'boolean',
        )
      )
        return false;
      if (cell.orb === null) {
        if (!cell.obstacle) return false;
      } else {
        const orb = cell.orb;
        if (
          cell.obstacle ||
          !isRecord(orb) ||
          typeof orb.id !== 'string' ||
          !orb.id ||
          ids.has(orb.id) ||
          !isOrbColor(orb.color) ||
          (orb.special !== undefined &&
            !['energy', 'rainbow', 'lightning', 'nova', 'galaxy'].includes(String(orb.special)))
        )
          return false;
        const ordinal = /^orb-(\d+)$/.exec(orb.id);
        if (ordinal && Number(ordinal[1]) >= nextOrbId) return false;
        ids.add(orb.id);
      }
    }
  }
  if (
    value.objectives.length === 0 ||
    !value.objectives.every(
      (objective: unknown) =>
        isRecord(objective) &&
        typeof objective.id === 'string' &&
        ['score', 'collectColor', 'clearOrbs', 'items', 'layers', 'crystals'].includes(
          objective.kind as string,
        ) &&
        nonnegativeInteger(objective.target) &&
        objective.target > 0 &&
        nonnegativeInteger(objective.progress) &&
        (objective.kind !== 'collectColor' || isOrbColor(objective.color)),
    )
  )
    return false;
  return (
    (value.combo === undefined || (nonnegativeInteger(value.combo) && Number(value.combo) <= 5)) &&
    (value.multiplier === undefined || Number.isFinite(value.multiplier)) &&
    nonnegativeInteger(value.score) &&
    nonnegativeInteger(value.movesUsed) &&
    nonnegativeInteger(value.movesRemaining) &&
    Number.isFinite(value.rngState) &&
    typeof value.energyOrbChance === 'number' &&
    Number.isFinite(value.energyOrbChance) &&
    value.energyOrbChance >= 0 &&
    value.energyOrbChance <= 1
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
    gameState: {
      ...cloneGameState({ ...saved.gameState, selectedConnection: { cells: [], color: null } }),
      selectedConnection: { cells: [], color: null },
    },
  };
}
