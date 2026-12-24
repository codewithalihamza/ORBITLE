import { LEVELS } from '@/game/data/levels';
import { STARTING_COINS } from '@/game/economy';

export const DAILY_REWARD_COINS = 40;
export { STARTING_COINS };
export const CLOCK_ROLLBACK_SKEW_MS = 5 * 60 * 1000;
export const DAILY_LOGIN_REWARDS = [20, 25, 30, 35, 40, 50, 80] as const;

export type DailyClaimKind = 'login' | 'puzzle';

export type DailyClaimReason = 'ok' | 'alreadyClaimed' | 'clockRollback' | 'puzzleIncomplete';

export type DailyRewardState = {
  lastSeenAt: number | null;
  lastLoginClaimDate: string | null;
  loginStreak: number;
  lastPuzzleClaimDate: string | null;
  lastPuzzleCompleteDate: string | null;
};

export type DailyClaimCheck = {
  allowed: boolean;
  reason: DailyClaimReason;
  today: string;
  coins: number;
  nextStreak: number;
};

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function shiftDateKey(dateKey: string, days: number): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null;
  }

  date.setDate(date.getDate() + days);
  return getLocalDateKey(date);
}

export function createDailyRewardState(): DailyRewardState {
  return {
    lastSeenAt: null,
    lastLoginClaimDate: null,
    loginStreak: 0,
    lastPuzzleClaimDate: null,
    lastPuzzleCompleteDate: null,
  };
}

export function detectClockRollback(
  lastSeenAt: number | null,
  now: number,
  lastClaimDate: string | null,
  today: string,
): boolean {
  if (!Number.isFinite(now)) {
    return true;
  }
  if (
    typeof lastSeenAt === 'number' &&
    Number.isFinite(lastSeenAt) &&
    now + CLOCK_ROLLBACK_SKEW_MS < lastSeenAt
  ) {
    return true;
  }
  if (lastClaimDate && lastClaimDate > today) {
    return true;
  }
  return false;
}

export function observeDailyClock(state: DailyRewardState, now = Date.now()): DailyRewardState {
  if (!Number.isFinite(now)) {
    return { ...state };
  }
  if (typeof state.lastSeenAt === 'number' && now + CLOCK_ROLLBACK_SKEW_MS < state.lastSeenAt) {
    return { ...state };
  }
  return {
    ...state,
    lastSeenAt: Math.max(state.lastSeenAt ?? now, now),
  };
}

export function nextLoginStreak(
  lastLoginClaimDate: string | null,
  currentStreak: number,
  today: string,
): number {
  const safeStreak = Number.isFinite(currentStreak) ? Math.max(0, Math.trunc(currentStreak)) : 0;
  if (!lastLoginClaimDate) {
    return 1;
  }
  if (lastLoginClaimDate === today) {
    return Math.max(1, safeStreak);
  }
  const yesterday = shiftDateKey(today, -1);
  if (yesterday && lastLoginClaimDate === yesterday) {
    return safeStreak + 1;
  }
  return 1;
}

export function loginRewardForStreak(streak: number): number {
  const safe = Math.max(1, Math.trunc(streak));
  const index = (safe - 1) % DAILY_LOGIN_REWARDS.length;
  return DAILY_LOGIN_REWARDS[index] ?? DAILY_LOGIN_REWARDS[0];
}

export function evaluateDailyClaim(
  state: DailyRewardState,
  kind: DailyClaimKind,
  now = Date.now(),
): DailyClaimCheck {
  const today = getLocalDateKey(new Date(now));
  const lastClaimDate = kind === 'login' ? state.lastLoginClaimDate : state.lastPuzzleClaimDate;
  const nextStreak =
    kind === 'login'
      ? nextLoginStreak(state.lastLoginClaimDate, state.loginStreak, today)
      : state.loginStreak;
  const coins = kind === 'login' ? loginRewardForStreak(nextStreak) : DAILY_REWARD_COINS;

  if (
    detectClockRollback(state.lastSeenAt, now, lastClaimDate, today) ||
    detectClockRollback(state.lastSeenAt, now, state.lastLoginClaimDate, today) ||
    detectClockRollback(state.lastSeenAt, now, state.lastPuzzleClaimDate, today)
  ) {
    return {
      allowed: false,
      reason: 'clockRollback',
      today,
      coins: 0,
      nextStreak: state.loginStreak,
    };
  }

  if (lastClaimDate === today) {
    return {
      allowed: false,
      reason: 'alreadyClaimed',
      today,
      coins: 0,
      nextStreak: state.loginStreak,
    };
  }

  if (kind === 'puzzle' && state.lastPuzzleCompleteDate !== today) {
    return {
      allowed: false,
      reason: 'puzzleIncomplete',
      today,
      coins: 0,
      nextStreak: state.loginStreak,
    };
  }

  return { allowed: true, reason: 'ok', today, coins, nextStreak };
}

export function applyDailyClaim(
  state: DailyRewardState,
  kind: DailyClaimKind,
  now = Date.now(),
): { state: DailyRewardState; check: DailyClaimCheck } {
  const check = evaluateDailyClaim(state, kind, now);
  const observed = observeDailyClock(state, now);
  if (!check.allowed) {
    return { state: observed, check };
  }

  if (kind === 'login') {
    return {
      check,
      state: {
        ...observed,
        lastLoginClaimDate: check.today,
        loginStreak: check.nextStreak,
      },
    };
  }

  return {
    check,
    state: {
      ...observed,
      lastPuzzleClaimDate: check.today,
    },
  };
}

export function markDailyPuzzleComplete(
  state: DailyRewardState,
  now = Date.now(),
): DailyRewardState {
  const today = getLocalDateKey(new Date(now));
  const observed = observeDailyClock(state, now);
  if (detectClockRollback(state.lastSeenAt, now, state.lastPuzzleCompleteDate, today)) {
    return observed;
  }
  return {
    ...observed,
    lastPuzzleCompleteDate: today,
  };
}

export function getDailyLevelId(highestUnlocked: number, dateKey = getLocalDateKey()): string {
  const unlocked = LEVELS.filter((level) => Number(level.id) <= highestUnlocked);
  const pool = unlocked.length > 0 ? unlocked : LEVELS.slice(0, 1);
  let hash = 0;

  for (let index = 0; index < dateKey.length; index += 1) {
    hash = (hash * 33 + dateKey.charCodeAt(index)) >>> 0;
  }

  return pool[hash % pool.length]?.id ?? LEVELS[0]?.id ?? '1';
}

export function getPlayerLevel(
  highestUnlocked: number,
  starsByLevel: Record<string, number>,
): number {
  const stars = Object.values(starsByLevel).reduce((sum, value) => sum + value, 0);
  return Math.max(1, highestUnlocked + Math.floor(stars / 6));
}
