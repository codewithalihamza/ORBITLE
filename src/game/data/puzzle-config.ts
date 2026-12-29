import { createDefaultLevel } from '@/game/engine/session';
import {
  objectivesFromDefinition,
  type Level,
  type LevelDefinition,
  type Objective,
} from '@/game/types';

export function createEngineLevelFromDefinition(definition: LevelDefinition): Level {
  const n = definition.index;
  const objectives = objectivesFromDefinition(definition);
  const kind =
    n >= 24 && n % 3 === 0
      ? 'layers'
      : n >= 18 && n % 3 === 1
        ? 'crystals'
        : n >= 11 && n % 3 === 2
          ? 'items'
          : null;
  if (kind) {
    const target =
      kind === 'layers'
        ? n >= 121
          ? 6
          : n >= 61
            ? 4
            : 2
        : kind === 'items'
          ? n >= 111
            ? 4
            : n >= 40
              ? 3
              : 2
          : definition.obstacles.filter((o) => o.kind === 'blocker').length;
    objectives.splice(1);
    objectives.push({ id: kind, kind, target, progress: 0 });
  }
  return createDefaultLevel({
    id: definition.id,
    name: definition.name,
    rows: definition.rows,
    cols: definition.cols,
    colors: definition.colors,
    moveLimit: definition.maxMoves + (kind ? 3 : 0),
    seed: definition.seed,
    objectives,
    obstacles: definition.obstacles,
    specialOrbs: definition.specialOrbs,
    energyOrbChance: definition.energyOrbChance,
  });
}

export function objectiveLabel(objective: Objective): string {
  if (objective.kind === 'layers') return 'Strip double tiles';
  if (objective.kind === 'items') return 'Collect marked stars';
  if (objective.kind === 'crystals') return 'Break crystals nearby';
  if (objective.kind === 'score') {
    return `Reach ${objective.target} energy`;
  }
  if (objective.kind === 'collectColor') {
    return `Collect ${objective.target} ${objective.color ?? 'matching'} orbs`;
  }
  return `Clear ${objective.target} orbs`;
}
