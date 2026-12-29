import type { LevelObstacle, Objective, OrbColor, SpecialOrbSpawn } from './engine';

export type ChapterId = 'spark' | 'drift' | 'corona' | 'nova' | 'eclipse';

export type LevelId = string;

export type DifficultyBand = 'tutorial' | 'easy' | 'normal' | 'intermediate' | 'advanced';

export type LevelObjectiveDefinition =
  | {
      kind: 'score';
      target: number;
    }
  | {
      kind: 'collectColor';
      color: OrbColor;
      target: number;
    }
  | {
      kind: 'collectColors';
      targets: { color: OrbColor; target: number }[];
    }
  | {
      kind: 'clearOrbs';
      target: number;
    };

export type LevelDefinition = {
  id: LevelId;
  index: number;
  chapterId: ChapterId;
  indexInChapter: number;
  name: string;
  rows: number;
  cols: number;
  colors: OrbColor[];
  objective: LevelObjectiveDefinition;
  maxMoves: number;
  parMoves: number;
  obstacles: LevelObstacle[];
  specialOrbs: SpecialOrbSpawn[];
  energyOrbChance: number;
  difficulty: DifficultyBand;
  rewardCoins: number;
  seed: number;
  tutorialHint?: string;
};

export type ChapterDefinition = {
  id: ChapterId;
  name: string;
  subtitle: string;
  accent: string;
};

export type BoardLayout = {
  size: number;
  center: number;
  coreRadius: number;
  ringRadii: number[];
};

export type SessionPhase = 'idle' | 'ready';

export function objectivesFromDefinition(level: LevelDefinition): Objective[] {
  if (level.objective.kind === 'score') {
    return [
      {
        id: `${level.id}-score`,
        kind: 'score',
        target: level.objective.target,
        progress: 0,
      },
    ];
  }

  if (level.objective.kind === 'clearOrbs') {
    return [
      {
        id: `${level.id}-clear`,
        kind: 'clearOrbs',
        target: level.objective.target,
        progress: 0,
      },
    ];
  }

  if (level.objective.kind === 'collectColor') {
    return [
      {
        id: `${level.id}-collect-${level.objective.color}`,
        kind: 'collectColor',
        target: level.objective.target,
        progress: 0,
        color: level.objective.color,
      },
    ];
  }

  return level.objective.targets.map((entry) => ({
    id: `${level.id}-collect-${entry.color}`,
    kind: 'collectColor' as const,
    target: entry.target,
    progress: 0,
    color: entry.color,
  }));
}
