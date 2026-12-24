import { LEVELS } from '@/game/data/levels';

export const DAILY_REWARD_COINS = 40;
export const STARTING_COINS = 240;

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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
