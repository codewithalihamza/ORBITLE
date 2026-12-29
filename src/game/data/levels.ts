import { createSeededRng, pickIndex } from '@/game/engine/rng';
import type {
  ChapterId,
  DifficultyBand,
  LevelDefinition,
  LevelObstacle,
  LevelObjectiveDefinition,
  OrbColor,
  SpecialOrbSpawn,
} from '@/game/types';

import { TUTORIAL_LEVELS } from './tutorial-levels';

export const LEVEL_COUNT = 150;
export const FIRST_LEVEL_ID = '1';
export const LAST_LEVEL_ID = String(LEVEL_COUNT);

const ALL_COLORS: OrbColor[] = ['cyan', 'violet', 'pink', 'orange', 'yellow'];

const NAME_PREFIXES = [
  'Amber',
  'Lumen',
  'Nimbus',
  'Vesper',
  'Quasar',
  'Halo',
  'Rift',
  'Solace',
  'Mirage',
  'Kepler',
];

const NAME_SUFFIXES = [
  'Arc',
  'Well',
  'Path',
  'Knot',
  'Field',
  'Wake',
  'Spire',
  'Bloom',
  'Trace',
  'Crown',
];

function chapterFor(index: number): ChapterId {
  if (index <= 10) {
    return 'spark';
  }
  if (index <= 30) {
    return 'drift';
  }
  if (index <= 60) {
    return 'corona';
  }
  return index > 100 ? 'eclipse' : 'nova';
}

function difficultyFor(index: number): DifficultyBand {
  if (index <= 4) {
    return index <= 2 ? 'tutorial' : 'easy';
  }
  if (index <= 10) {
    return 'easy';
  }
  if (index <= 30) {
    return 'normal';
  }
  if (index <= 60) {
    return 'intermediate';
  }
  return 'advanced';
}

function gridSizeFor(index: number): number {
  if (index <= 30) {
    return 7;
  }
  return 8;
}

function colorsFor(index: number): OrbColor[] {
  if (index <= 20) {
    return ALL_COLORS.slice(0, 4);
  }
  return [...ALL_COLORS];
}

function maxMovesFor(index: number): number {
  if (index <= 30) {
    return 20 - Math.floor((index - 11) / 5);
  }
  if (index <= 60) {
    return 18 - Math.floor((index - 31) / 8);
  }
  return Math.max(12, 16 - Math.floor((index - 61) / 10));
}

function rewardFor(index: number, difficulty: DifficultyBand): number {
  const bandBonus =
    difficulty === 'normal'
      ? 8
      : difficulty === 'intermediate'
        ? 18
        : difficulty === 'advanced'
          ? 30
          : 0;
  return 24 + bandBonus + Math.floor(index / 5);
}

function generatedName(index: number): string {
  const prefix = NAME_PREFIXES[(index - 11) % NAME_PREFIXES.length] ?? 'Orbit';
  const suffix =
    NAME_SUFFIXES[Math.floor((index - 11) / NAME_PREFIXES.length) % NAME_SUFFIXES.length] ?? 'Gate';
  return (index > 100 ? 'Eclipse ' : '') + `${prefix} ${suffix}`;
}

function objectiveFor(index: number, colors: readonly OrbColor[]): LevelObjectiveDefinition {
  const accent = colors[(index - 1) % colors.length] ?? 'cyan';
  const second = colors[index % colors.length] ?? 'violet';
  const third = colors[(index + 2) % colors.length] ?? 'pink';

  if (index >= 31 && index % 6 === 0) {
    return {
      kind: 'collectColors',
      targets: [
        { color: accent, target: 10 + Math.floor(index / 12) },
        { color: second, target: 8 + Math.floor(index / 15) },
        { color: third, target: 8 + Math.floor(index / 18) },
      ],
    };
  }

  if (index % 4 === 0) {
    return {
      kind: 'collectColors',
      targets: [
        { color: accent, target: 10 + Math.floor(index / 10) },
        { color: second, target: 9 + Math.floor(index / 12) },
      ],
    };
  }

  if (index % 4 === 1) {
    return {
      kind: 'score',
      target: 480 + index * 18 + (index > 60 ? 120 : 0),
    };
  }

  if (index % 4 === 2) {
    return {
      kind: 'collectColor',
      color: accent,
      target: 14 + Math.floor(index / 8),
    };
  }

  return {
    kind: 'clearOrbs',
    target: 28 + Math.floor(index / 3),
  };
}

function occupiedKey(row: number, col: number): string {
  return `${row}:${col}`;
}

function pickCells(
  seed: number,
  count: number,
  rows: number,
  cols: number,
  taken: Set<string>,
): { row: number; col: number }[] {
  const rng = createSeededRng(seed);
  const pool: { row: number; col: number }[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      if (!taken.has(occupiedKey(row, col))) {
        pool.push({ row, col });
      }
    }
  }

  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swapIndex = pickIndex(rng, index + 1);
    const current = pool[index];
    const swap = pool[swapIndex];
    if (!current || !swap) {
      continue;
    }
    pool[index] = swap;
    pool[swapIndex] = current;
  }

  const picked = pool.slice(0, Math.max(0, count));
  for (const cell of picked) {
    taken.add(occupiedKey(cell.row, cell.col));
  }
  return picked;
}

function obstaclesFor(index: number, rows: number, cols: number): LevelObstacle[] {
  const taken = new Set<string>();
  const obstacles: LevelObstacle[] = [];
  const lockCount =
    index >= 131 ? 6 : index > 100 ? 5 : index < 16 ? 1 : index < 31 ? 2 : index < 61 ? 3 : 4;
  const blockerCount =
    index >= 141 ? 7 : index >= 116 ? 6 : index < 18 ? 1 : index < 31 ? 2 : index < 61 ? 3 : 5;
  const lockHits = index >= 61 ? 2 : 1;

  for (const cell of pickCells(index * 1301 + 17, lockCount, rows, cols, taken)) {
    obstacles.push({ ...cell, kind: 'locked', hits: lockHits });
  }
  for (const cell of pickCells(index * 1709 + 29, blockerCount, rows, cols, taken)) {
    obstacles.push({ ...cell, kind: 'blocker' });
  }

  return obstacles;
}

function specialOrbsFor(
  index: number,
  rows: number,
  cols: number,
  obstacles: LevelObstacle[],
): SpecialOrbSpawn[] {
  const taken = new Set(obstacles.map((obstacle) => occupiedKey(obstacle.row, obstacle.col)));
  const count = index < 21 ? 1 : index < 61 ? 2 : 3;
  return pickCells(index * 1901 + 41, count, rows, cols, taken).map((cell) => ({
    ...cell,
    kind: 'energy' as const,
  }));
}

function energyChanceFor(index: number): number {
  if (index <= 20) {
    return 0.05;
  }
  if (index <= 60) {
    return 0.07;
  }
  return index > 100 ? 0.08 - Math.floor((index - 101) / 10) * 0.01 : 0.09;
}

function buildGeneratedLevel(index: number): LevelDefinition {
  const rows = gridSizeFor(index);
  const cols = rows;
  const colors = colorsFor(index);
  const difficulty = difficultyFor(index);
  const obstacles = obstaclesFor(index, rows, cols);
  const maxMoves = maxMovesFor(index);

  return {
    id: String(index),
    index,
    chapterId: chapterFor(index),
    indexInChapter:
      index <= 30 ? index - 10 : index <= 60 ? index - 30 : index > 100 ? index - 100 : index - 60,
    name: generatedName(index),
    rows,
    cols,
    colors,
    objective: objectiveFor(index, colors),
    maxMoves,
    parMoves: Math.max(3, Math.floor(maxMoves * 0.3)),
    obstacles,
    specialOrbs: specialOrbsFor(index, rows, cols, obstacles),
    energyOrbChance: energyChanceFor(index),
    difficulty,
    rewardCoins: rewardFor(index, difficulty),
    seed: 2000 + index * 97,
  };
}

function buildLevels(): LevelDefinition[] {
  const generated = [];
  for (let index = 11; index <= LEVEL_COUNT; index += 1) {
    generated.push(buildGeneratedLevel(index));
  }
  return [...TUTORIAL_LEVELS, ...generated];
}

export const LEVELS: LevelDefinition[] = buildLevels();

export function getLevelById(levelId: string): LevelDefinition | undefined {
  return LEVELS.find((level) => level.id === levelId);
}

export function getLevelsByChapter(chapterId: ChapterId): LevelDefinition[] {
  return LEVELS.filter((level) => level.chapterId === chapterId);
}

export function getLevelsByDifficulty(difficulty: DifficultyBand): LevelDefinition[] {
  return LEVELS.filter((level) => level.difficulty === difficulty);
}

export function getNextLevelId(levelId: string): string | undefined {
  const index = LEVELS.findIndex((level) => level.id === levelId);
  if (index < 0) {
    return undefined;
  }
  return LEVELS[index + 1]?.id;
}

export function getPreviousLevelId(levelId: string): string | undefined {
  const index = LEVELS.findIndex((level) => level.id === levelId);
  if (index <= 0) {
    return undefined;
  }
  return LEVELS[index - 1]?.id;
}

export function isCampaignLevelId(levelId: string): boolean {
  return LEVELS.some((level) => level.id === levelId);
}
