import { DEFAULT_ORB_COLORS } from './constants';
import {
  cloneBoard,
  generateBoard,
  getCell,
  isRainbowOrb,
  isSelectableCell,
  unlockAdjacentLocks,
} from './board';
import {
  cloneConnection,
  createEmptyConnection,
  extendConnection,
  getConnectionCells,
  startConnection,
  validateConnection,
} from './connection';
import {
  applyObjectiveProgress,
  checkGameOver,
  checkLevelCompletion,
  cloneObjectives,
} from './objectives';
import { applyGravity, refillBoard, removeConnectedOrbs } from './resolve';
import { createSeededRng, normalizeSeed } from './rng';
import { calculateScore, countEnergyOrbs } from './score';
import { EXTRA_MOVES_AMOUNT } from '../boosters';
import type {
  BoosterResult,
  CellPosition,
  Connection,
  GameState,
  Level,
  LevelObstacle,
  MoveResult,
  Objective,
  Orb,
  SpecialOrbSpawn,
} from '../types/engine';

function cloneObstacles(obstacles: readonly LevelObstacle[] = []): LevelObstacle[] {
  return obstacles.map((obstacle) => ({ ...obstacle }));
}

function cloneSpecialOrbs(specialOrbs: readonly SpecialOrbSpawn[] = []): SpecialOrbSpawn[] {
  return specialOrbs.map((spawn) => ({ ...spawn }));
}

export function createDefaultLevel(overrides: Partial<Level> = {}): Level {
  const objectives: Objective[] = overrides.objectives ?? [
    {
      id: 'score-target',
      kind: 'score',
      target: 400,
      progress: 0,
    },
  ];

  return {
    id: overrides.id ?? 'engine-default',
    name: overrides.name ?? 'Default Orbit',
    rows: overrides.rows ?? 7,
    cols: overrides.cols ?? 7,
    colors: overrides.colors ?? [...DEFAULT_ORB_COLORS],
    moveLimit: overrides.moveLimit ?? 20,
    objectives: cloneObjectives(objectives),
    seed: normalizeSeed(overrides.seed ?? 1),
    obstacles: cloneObstacles(overrides.obstacles),
    specialOrbs: cloneSpecialOrbs(overrides.specialOrbs),
    energyOrbChance: overrides.energyOrbChance ?? 0,
  };
}

export function createGameState(level: Level): GameState {
  const rng = createSeededRng(level.seed);
  const board = generateBoard({
    rows: level.rows,
    cols: level.cols,
    colors: level.colors,
    rng: rng.next,
    seed: rng.getState(),
    requirePlayable: true,
    obstacles: level.obstacles,
    specialOrbs: level.specialOrbs,
    energyOrbChance: level.energyOrbChance,
  });

  return {
    levelId: level.id,
    board,
    colors: [...level.colors],
    score: 0,
    movesUsed: 0,
    movesRemaining: Math.max(0, level.moveLimit),
    objectives: cloneObjectives(level.objectives).map((objective) => ({
      ...objective,
      progress: 0,
    })),
    selectedConnection: createEmptyConnection(),
    status: 'playing',
    rngState: rng.getState(),
    energyOrbChance: level.energyOrbChance,
  };
}

export function cloneGameState(state: GameState): GameState {
  return {
    ...state,
    board: cloneBoard(state.board),
    colors: [...state.colors],
    objectives: cloneObjectives(state.objectives),
    selectedConnection: cloneConnection(state.selectedConnection),
  };
}

function withStatus(state: GameState): GameState {
  if (checkLevelCompletion(state.objectives)) {
    return { ...state, status: 'completed' };
  }

  if (
    checkGameOver({
      movesRemaining: state.movesRemaining,
      objectives: state.objectives,
      board: state.board,
    })
  ) {
    return { ...state, status: 'failed' };
  }

  return { ...state, status: 'playing' };
}

export function selectConnectionCell(state: GameState, position: CellPosition): GameState {
  if (state.status !== 'playing') {
    return cloneGameState(state);
  }

  const selectedConnection =
    state.selectedConnection.cells.length === 0
      ? startConnection(state.board, position)
      : extendConnection(state.board, state.selectedConnection, position);
  if (
    selectedConnection.cells.length === state.selectedConnection.cells.length &&
    selectedConnection.color === state.selectedConnection.color &&
    selectedConnection.cells.every(
      (cell, index) =>
        cell.row === state.selectedConnection.cells[index]?.row &&
        cell.col === state.selectedConnection.cells[index]?.col,
    )
  ) {
    return state;
  }
  return { ...state, selectedConnection };
}

export function clearSelectedConnection(state: GameState): GameState {
  const next = cloneGameState(state);
  next.selectedConnection = createEmptyConnection();
  return next;
}

function collectOrbs(state: GameState, connection: Connection): Orb[] {
  const orbs: Orb[] = [];
  const matchColor = connection.color;

  for (const position of connection.cells) {
    const orb = getCell(state.board, position)?.orb;
    if (!orb) {
      continue;
    }

    const collected = orb.special ? { ...orb } : { id: orb.id, color: orb.color };
    if (isRainbowOrb(orb) && matchColor) {
      collected.color = matchColor;
    }
    orbs.push(collected);
  }

  return orbs;
}

function settleBoard(
  state: GameState,
  clearedCells: readonly CellPosition[],
): {
  board: GameState['board'];
  rngState: number;
} {
  const rng = createSeededRng(state.rngState);
  const unlocked = unlockAdjacentLocks(state.board, clearedCells);
  const settled = applyGravity(unlocked);
  const refilled = refillBoard(settled, {
    colors: state.colors,
    rng: rng.next,
    seed: rng.getState(),
    requirePlayable: true,
    energyOrbChance: state.energyOrbChance,
  });

  return {
    board: refilled,
    rngState: rng.getState(),
  };
}

function rejectBooster(state: GameState, reason: BoosterResult['reason']): BoosterResult {
  return {
    accepted: false,
    reason,
    scoreGained: 0,
    removedCount: 0,
    state: cloneGameState(state),
  };
}

export function applyMove(
  state: GameState,
  connection: Connection | readonly CellPosition[] = state.selectedConnection,
): MoveResult {
  if (state.status !== 'playing') {
    return {
      accepted: false,
      reason: 'levelOver',
      scoreGained: 0,
      removedCount: 0,
      state: cloneGameState(state),
    };
  }

  const path = getConnectionCells(connection);
  const validation = validateConnection(state.board, path);

  if (!validation.valid) {
    return {
      accepted: false,
      reason: validation.reason,
      scoreGained: 0,
      removedCount: 0,
      state: cloneGameState(state),
    };
  }

  const resolvedConnection: Connection = {
    cells: path.map((position) => ({ row: position.row, col: position.col })),
    color: validation.color,
  };
  const removedOrbs = collectOrbs(state, resolvedConnection);
  const scoreGained = calculateScore(resolvedConnection, countEnergyOrbs(removedOrbs));
  const cleared = removeConnectedOrbs(state.board, resolvedConnection);
  const settled = settleBoard({ ...state, board: cleared }, resolvedConnection.cells);

  const nextScore = state.score + scoreGained;
  const nextState = withStatus({
    ...cloneGameState(state),
    board: settled.board,
    score: nextScore,
    movesUsed: state.movesUsed + 1,
    movesRemaining: Math.max(0, state.movesRemaining - 1),
    objectives: applyObjectiveProgress(state.objectives, {
      score: nextScore,
      removedOrbs,
    }),
    selectedConnection: createEmptyConnection(),
    rngState: settled.rngState,
  });

  return {
    accepted: true,
    reason: null,
    scoreGained,
    removedCount: removedOrbs.length,
    state: nextState,
  };
}

export function applyHammer(state: GameState, position: CellPosition): BoosterResult {
  if (state.status !== 'playing') {
    return rejectBooster(state, 'levelOver');
  }

  const cell = getCell(state.board, position);
  if (!isSelectableCell(cell) || !cell?.orb) {
    return rejectBooster(state, 'invalidTarget');
  }

  const removedOrb = cell.orb.special
    ? { ...cell.orb }
    : { id: cell.orb.id, color: cell.orb.color };
  const nextBoard = cloneBoard(state.board);
  const target = getCell(nextBoard, position);
  if (!target) {
    return rejectBooster(state, 'invalidTarget');
  }
  target.orb = null;

  const settled = settleBoard({ ...state, board: nextBoard }, [position]);
  const scoreGained = 10;
  const nextScore = state.score + scoreGained;
  const nextState = withStatus({
    ...cloneGameState(state),
    board: settled.board,
    score: nextScore,
    objectives: applyObjectiveProgress(state.objectives, {
      score: nextScore,
      removedOrbs: [removedOrb],
    }),
    selectedConnection: createEmptyConnection(),
    rngState: settled.rngState,
  });

  return {
    accepted: true,
    reason: null,
    scoreGained,
    removedCount: 1,
    state: nextState,
  };
}

export function applyRainbowOrb(state: GameState, position: CellPosition): BoosterResult {
  if (state.status !== 'playing') {
    return rejectBooster(state, 'levelOver');
  }

  const cell = getCell(state.board, position);
  if (!isSelectableCell(cell) || !cell?.orb) {
    return rejectBooster(state, 'invalidTarget');
  }
  if (isRainbowOrb(cell.orb)) {
    return rejectBooster(state, 'alreadyRainbow');
  }

  const nextBoard = cloneBoard(state.board);
  const target = getCell(nextBoard, position);
  if (!target?.orb) {
    return rejectBooster(state, 'invalidTarget');
  }
  target.orb = { ...target.orb, special: 'rainbow' };

  return {
    accepted: true,
    reason: null,
    scoreGained: 0,
    removedCount: 0,
    state: {
      ...cloneGameState(state),
      board: nextBoard,
      selectedConnection: createEmptyConnection(),
    },
  };
}

export function reviveFailedAttempt(state: GameState, amount = EXTRA_MOVES_AMOUNT): GameState {
  if (state.status !== 'failed') {
    return cloneGameState(state);
  }

  const added = Number.isFinite(amount) ? Math.max(0, Math.trunc(amount)) : 0;
  return withStatus({
    ...cloneGameState(state),
    movesRemaining: state.movesRemaining + added,
    selectedConnection: createEmptyConnection(),
  });
}

export function applyExtraMoves(state: GameState, amount = EXTRA_MOVES_AMOUNT): BoosterResult {
  if (state.status !== 'playing') {
    return rejectBooster(state, 'levelOver');
  }

  const added = Number.isFinite(amount) ? Math.max(0, Math.trunc(amount)) : 0;
  if (added <= 0) {
    return rejectBooster(state, 'invalidTarget');
  }

  return {
    accepted: true,
    reason: null,
    scoreGained: 0,
    removedCount: 0,
    state: {
      ...cloneGameState(state),
      movesRemaining: state.movesRemaining + added,
      selectedConnection: createEmptyConnection(),
    },
  };
}
