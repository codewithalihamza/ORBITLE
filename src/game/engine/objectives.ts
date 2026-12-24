import { hasValidMove, isBoardFilled } from './board';
import type { Board, Objective, Orb, OrbColor } from '../types/engine';

export function cloneObjectives(objectives: readonly Objective[]): Objective[] {
  return objectives.map((objective) => ({ ...objective }));
}

export function createObjective(
  objective: Omit<Objective, 'progress'> & { progress?: number },
): Objective {
  return {
    ...objective,
    progress: objective.progress ?? 0,
    target: Math.max(0, objective.target),
  };
}

export function applyObjectiveProgress(
  objectives: readonly Objective[],
  update: {
    score: number;
    removedOrbs: readonly Orb[];
  },
): Objective[] {
  return objectives.map((objective) => {
    if (objective.kind === 'score') {
      return {
        ...objective,
        progress: update.score,
      };
    }

    if (objective.kind === 'clearOrbs') {
      return {
        ...objective,
        progress: objective.progress + update.removedOrbs.length,
      };
    }

    const collected = update.removedOrbs.filter((orb) => orb.color === objective.color).length;
    return {
      ...objective,
      progress: objective.progress + collected,
    };
  });
}

export function checkLevelCompletion(objectives: readonly Objective[]): boolean {
  if (objectives.length === 0) {
    return false;
  }

  return objectives.every((objective) => objective.progress >= objective.target);
}

export function checkGameOver(input: {
  movesRemaining: number;
  objectives: readonly Objective[];
  board?: Board;
}): boolean {
  if (checkLevelCompletion(input.objectives)) {
    return false;
  }

  if (input.movesRemaining <= 0) {
    return true;
  }

  if (input.board && isBoardFilled(input.board) && !hasValidMove(input.board)) {
    return true;
  }

  return false;
}

export function remainingObjectiveCount(objective: Objective): number {
  return Math.max(0, objective.target - objective.progress);
}

export function collectedColorCount(orbs: readonly Orb[], color: OrbColor): number {
  return orbs.filter((orb) => orb.color === color).length;
}
