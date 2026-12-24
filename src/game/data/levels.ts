import type { ChapterId, LevelDefinition } from '@/game/types';

const CHAPTER_LEVEL_COUNTS: Record<ChapterId, number> = {
  spark: 8,
  drift: 8,
  corona: 8,
};

const CHAPTER_ORDER: ChapterId[] = ['spark', 'drift', 'corona'];

const LEVEL_NAMES: Record<ChapterId, string[]> = {
  spark: [
    'First Light',
    'Soft Arc',
    'Twin Glow',
    'Pebble Moon',
    'Blue Hour',
    'Kindling',
    'Wide Halo',
    'Spark Gate',
  ],
  drift: [
    'Slow Tide',
    'Crosswind',
    'Lantern Path',
    'Split Orbit',
    'Night Ferry',
    'Echo Ring',
    'Far Beacon',
    'Drift Gate',
  ],
  corona: [
    'Hot Rim',
    'Flare Step',
    'Crown Line',
    'Solar Knot',
    'Bright Wake',
    'Pulse Field',
    'Last Arc',
    'Corona Gate',
  ],
};

function ringCountFor(chapterId: ChapterId, indexInChapter: number): number {
  if (chapterId === 'spark') {
    return indexInChapter < 4 ? 2 : 3;
  }
  if (chapterId === 'drift') {
    return indexInChapter < 4 ? 3 : 4;
  }
  return indexInChapter < 4 ? 4 : 5;
}

function buildLevels(): LevelDefinition[] {
  const levels: LevelDefinition[] = [];
  let sequence = 1;

  for (const chapterId of CHAPTER_ORDER) {
    const count = CHAPTER_LEVEL_COUNTS[chapterId];
    const names = LEVEL_NAMES[chapterId];

    for (let index = 0; index < count; index += 1) {
      const name = names[index];
      if (!name) {
        throw new Error(`Missing level name for ${chapterId} #${index + 1}`);
      }

      const ringCount = ringCountFor(chapterId, index);
      levels.push({
        id: String(sequence),
        chapterId,
        indexInChapter: index + 1,
        name,
        ringCount,
        moveBudget: 8 + ringCount * 2 + index,
        parMoves: 4 + ringCount + Math.floor(index / 2),
      });
      sequence += 1;
    }
  }

  return levels;
}

export const LEVELS: LevelDefinition[] = buildLevels();

export const FIRST_LEVEL_ID = LEVELS[0]?.id ?? '1';

export function getLevelById(levelId: string): LevelDefinition | undefined {
  return LEVELS.find((level) => level.id === levelId);
}

export function getLevelsByChapter(chapterId: ChapterId): LevelDefinition[] {
  return LEVELS.filter((level) => level.chapterId === chapterId);
}

export function getNextLevelId(levelId: string): string | undefined {
  const index = LEVELS.findIndex((level) => level.id === levelId);
  if (index < 0) {
    return undefined;
  }
  return LEVELS[index + 1]?.id;
}
