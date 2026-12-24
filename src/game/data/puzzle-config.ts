import { createDefaultLevel } from '@/game/engine/session';
import {
  objectivesFromDefinition,
  type Level,
  type LevelDefinition,
  type Objective,
} from '@/game/types';

export function createEngineLevelFromDefinition(definition: LevelDefinition): Level {
  return createDefaultLevel({
    id: definition.id,
    name: definition.name,
    rows: definition.rows,
    cols: definition.cols,
    colors: definition.colors,
    moveLimit: definition.maxMoves,
    seed: definition.seed,
    objectives: objectivesFromDefinition(definition),
    obstacles: definition.obstacles,
    specialOrbs: definition.specialOrbs,
    energyOrbChance: definition.energyOrbChance,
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
