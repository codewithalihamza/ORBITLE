import { DEFAULT_ORB_COLORS } from './constants';
import {
  cloneBoard,
  createOrb,
  ensurePlayableBoard,
  shuffleBoardColors,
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
import { applyGravity, refillBoard } from './resolve';
import { createSeededRng, normalizeSeed } from './rng';
import { calculateScore, countEnergyOrbs } from './score';
import { EXTRA_MOVES_AMOUNT } from '../boosters';
import type {
  BlastEvent,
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

  const free = board.cells.flat().filter(isSelectableCell);
  for (const objective of level.objectives) {
    if (objective.kind === 'crystals')
      for (const cell of board.cells.flat()) if (cell.obstacle) cell.crystal = true;
    if (objective.kind === 'items' || objective.kind === 'layers') {
      const count = objective.kind === 'items' ? objective.target : objective.target / 2;
      for (let i = 0; i < count; i++) {
        const cell = free[Math.floor(((i + 0.5) * free.length) / count)];
        if (cell) {
          if (objective.kind === 'items') cell.item = true;
          else cell.layers = 2;
        }
      }
    }
  }
  if (Number(level.id) >= 14) {
    const ice = board.cells.flat().find((c) => c.locked);
    if (ice) {
      ice.frozen = true;
      ice.lockHits = 2;
    }
  }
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
  return { ...state, selectedConnection: createEmptyConnection() };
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

  return detonate(state, resolvedConnection);
}

export function specialFor(length: number) {
  return length >= 10
    ? 'galaxy'
    : length >= 8
      ? 'rainbow'
      : length >= 6
        ? 'nova'
        : length >= 4
          ? 'lightning'
          : undefined;
}

function detonate(
  state: GameState,
  connection: Connection,
  tool?: 'hammer' | 'strike' | 'rainbow',
): MoveResult {
  const board = cloneBoard(state.board);
  const all = board.cells.flat();
  const hits = new Set<(typeof all)[number]>();
  const first = connection.cells[0]!;
  for (const p of connection.cells) hits.add(getCell(board, p)!);
  const events: BlastEvent[] = [];
  // Set iteration visits newly added cells once, even for overlapping blasts.
  for (const cell of hits) {
    const kinds = [cell.orb?.special];
    if (cell.row === first.row && cell.col === first.col && tool && tool !== 'hammer')
      kinds.push(tool === 'strike' ? 'lightning' : 'rainbow');
    for (const kind of kinds) {
      if (!kind || kind === 'energy') continue;
      const event: BlastEvent = {
        id: cell.orb!.id,
        row: cell.row,
        col: cell.col,
        kind,
        targets: [],
      };
      events.push(event);
      for (const other of all) {
        if (!isSelectableCell(other)) continue;
        const dx = Math.abs(other.col - cell.col),
          dy = Math.abs(other.row - cell.row);
        if (
          kind === 'galaxy' ||
          (kind === 'lightning' && (!dx || !dy)) ||
          (kind === 'nova' && dx <= 1 && dy <= 1) ||
          (kind === 'rainbow' && other.orb?.color === (connection.color ?? cell.orb?.color))
        ) {
          event.targets.push({ row: other.row, col: other.col, id: other.orb!.id });
          hits.add(other);
        }
      }
    }
  }
  const blasts = events.length;
  const cells = [...hits];
  const removedOrbs = collectOrbs(state, { cells, color: connection.color });
  let items = 0,
    layers = 0;
  for (const c of cells) {
    c.orb = null;
    if (c.item) {
      items++;
      c.item = false;
    }
    if (c.layers) {
      layers++;
      c.layers--;
    }
  }
  const length = connection.cells.length;
  const special = !tool && specialFor(length);
  const tail = getCell(board, connection.cells[length - 1]!)!;
  if (special) tail.orb = createOrb(board, connection.color ?? removedOrbs[0]!.color, special);
  const settled = settleBoard({ ...state, board }, cells);
  const crystals = all.filter((c) => c.crystal && !getCell(settled.board, c)?.crystal).length;
  const combo = tool ? 1 : special || blasts ? Math.min(5, (state.combo ?? 0) + 1) : 0;
  const base = tool ? 10 : calculateScore(connection, countEnergyOrbs(removedOrbs));
  const multiplier = 1 + Math.max(0, combo - 1) * 0.25 + Math.max(0, blasts - 1) * 0.25;
  const scoreGained = Math.round((base + (hits.size - length) * 25) * multiplier);
  const score = state.score + scoreGained;
  const objectives = applyObjectiveProgress(state.objectives, {
    score,
    removedOrbs,
    items,
    layers,
    crystals,
  });
  const next = withStatus({
    ...state,
    ...settled,
    objectives,
    score,
    combo: tool ? state.combo : combo,
    multiplier,
    blasts,
    movesUsed: state.movesUsed + (tool ? 0 : 1),
    movesRemaining: Math.max(0, state.movesRemaining - (tool ? 0 : 1)),
    selectedConnection: createEmptyConnection(),
  });

  return {
    accepted: true,
    reason: null,
    state: next,
    scoreGained: next.score - state.score,
    removedCount: hits.size,
    events,
  };
}

export function applyHammer(
  state: GameState,
  position: CellPosition,
  tool: 'hammer' | 'strike' | 'rainbow' = 'hammer',
): BoosterResult {
  if (state.status !== 'playing') return rejectBooster(state, 'levelOver');
  const cell = getCell(state.board, position);
  if (!cell?.orb || !isSelectableCell(cell)) return rejectBooster(state, 'invalidTarget');
  const result = detonate(state, { cells: [position], color: cell.orb.color }, tool);
  return { ...result, reason: null };
}
export function applyShuffle(state: GameState): BoosterResult {
  if (state.status !== 'playing') return rejectBooster(state, 'levelOver');
  const rng = createSeededRng(state.rngState);
  const board = ensurePlayableBoard(shuffleBoardColors(state.board, rng), rng, state.colors);
  return {
    accepted: true,
    reason: null,
    removedCount: 0,
    scoreGained: 0,
    state: {
      ...state,
      board,
      rngState: rng.getState(),
      selectedConnection: createEmptyConnection(),
    },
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
