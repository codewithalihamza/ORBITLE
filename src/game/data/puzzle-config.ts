import { createDefaultLevel } from '@/game/engine/session';
import { normalizeSeed } from '@/game/engine/rng';
import type { Level, LevelDefinition, Objective, OrbColor } from '@/game/types';

function scoreTargetForLevel(levelId: string): number {
  const numericId = Number(levelId);
  if (!Number.isFinite(numericId) || numericId < 1) {
    return 360;
  }
  return 240 + numericId * 55;
}

function buildObjectives(definition: LevelDefinition): Objective[] {
  const palette: OrbColor[] = ['cyan', 'violet', 'pink', 'orange', 'yellow'];
  const accent = palette[(Number(definition.id) - 1) % palette.length] ?? 'cyan';

  if (Number(definition.id) % 4 === 0) {
    return [
      {
        id: 'collect-accent',
        kind: 'collectColor',
        target: 18 + definition.ringCount * 2,
        progress: 0,
        color: accent,
      },
    ];
  }

  return [
    {
      id: 'score-primary',
      kind: 'score',
      target: scoreTargetForLevel(definition.id),
      progress: 0,
    },
  ];
}

export function createEngineLevelFromDefinition(definition: LevelDefinition): Level {
  const numericId = Number(definition.id);
  const seed = normalizeSeed(Number.isFinite(numericId) ? numericId * 982451653 : 1);

  return createDefaultLevel({
    id: definition.id,
    name: definition.name,
    rows: 7,
    cols: 7,
    moveLimit: definition.moveBudget,
    seed,
    objectives: buildObjectives(definition),
  });
}

export function objectiveLabel(objective: Objective): string {
  if (objective.kind === 'score') {
    return `Reach ${objective.target} energy`;
  }
  if (objective.kind === 'collectColor') {
    return `Collect ${objective.target} ${objective.color ?? 'matching'} orbs`;
  }
  return `Clear ${objective.target} orbs`;
}
