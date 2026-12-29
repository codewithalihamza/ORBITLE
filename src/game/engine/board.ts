import {
  DEFAULT_BOARD_COLS,
  DEFAULT_BOARD_ROWS,
  DEFAULT_LOCK_HITS,
  DEFAULT_ORB_COLORS,
  MAX_BOARD_GENERATION_ATTEMPTS,
  MIN_CONNECTION_LENGTH,
} from './constants';
import { getAdjacentCells } from './adjacency';
import { createRngFromSource, pickIndex } from './rng';
import type {
  Board,
  Cell,
  CellPosition,
  LevelObstacle,
  Orb,
  OrbColor,
  RandomSource,
  SpecialOrbKind,
  SpecialOrbSpawn,
} from '../types/engine';

export interface GenerateBoardOptions {
  rows?: number;
  cols?: number;
  colors?: readonly OrbColor[];
  seed?: number;
  rng?: () => number;
  requirePlayable?: boolean;
  obstacles?: readonly LevelObstacle[];
  specialOrbs?: readonly SpecialOrbSpawn[];
  energyOrbChance?: number;
}

export function positionsEqual(left: CellPosition, right: CellPosition): boolean {
  return left.row === right.row && left.col === right.col;
}

export function isInsideBoard(board: Board, position: CellPosition): boolean {
  return (
    Number.isInteger(position.row) &&
    Number.isInteger(position.col) &&
    position.row >= 0 &&
    position.col >= 0 &&
    position.row < board.rows &&
    position.col < board.cols
  );
}

export function getCell(board: Board, position: CellPosition): Cell | null {
  if (!isInsideBoard(board, position)) {
    return null;
  }

  return board.cells[position.row]?.[position.col] ?? null;
}

export function cloneOrb(orb: Orb): Orb {
  return orb.special
    ? { id: orb.id, color: orb.color, special: orb.special }
    : { id: orb.id, color: orb.color };
}

export function isRainbowOrb(orb: Orb | null | undefined): boolean {
  return orb?.special === 'rainbow';
}

export function orbMatchColor(orb: Orb | null | undefined): OrbColor | 'rainbow' | null {
  if (!orb) {
    return null;
  }
  return isRainbowOrb(orb) ? 'rainbow' : orb.color;
}

export function colorsAreCompatible(
  left: OrbColor | 'rainbow' | null,
  right: OrbColor | 'rainbow' | null,
): boolean {
  if (!left || !right) {
    return false;
  }
  return left === 'rainbow' || right === 'rainbow' || left === right;
}

export function pathSharesMatchColor(orbs: readonly (Orb | null | undefined)[]): boolean {
  const colors = new Set<OrbColor>();
  for (const orb of orbs) {
    if (!orb) {
      return false;
    }
    if (!isRainbowOrb(orb)) {
      colors.add(orb.color);
    }
  }
  return colors.size <= 1;
}

export function cloneCell(cell: Cell): Cell {
  return {
    row: cell.row,
    col: cell.col,
    orb: cell.orb ? cloneOrb(cell.orb) : null,
    frozen: cell.frozen,
    item: cell.item,
    crystal: cell.crystal,
    layers: cell.layers,
    obstacle: cell.obstacle,
    locked: cell.locked,
    lockHits: cell.lockHits,
  };
}

export function cloneBoard(board: Board): Board {
  return {
    rows: board.rows,
    cols: board.cols,
    nextOrbId: board.nextOrbId,
    cells: board.cells.map((row) => row.map((cell) => cloneCell(cell))),
  };
}

export function createEmptyCell(row: number, col: number): Cell {
  return {
    row,
    col,
    orb: null,
    obstacle: false,
    locked: false,
    lockHits: 0,
  };
}

export function createEmptyBoard(rows: number, cols: number, nextOrbId = 1): Board {
  const safeRows = Math.max(1, Math.trunc(rows));
  const safeCols = Math.max(1, Math.trunc(cols));

  return {
    rows: safeRows,
    cols: safeCols,
    nextOrbId,
    cells: Array.from({ length: safeRows }, (_, row) =>
      Array.from({ length: safeCols }, (_, col) => createEmptyCell(row, col)),
    ),
  };
}

export function createOrb(board: Board, color: OrbColor, special?: SpecialOrbKind): Orb {
  const orb: Orb = special
    ? { id: `orb-${board.nextOrbId}`, color, special }
    : { id: `orb-${board.nextOrbId}`, color };
  board.nextOrbId += 1;
  return orb;
}

export function isObstacleCell(cell: Cell | null | undefined): boolean {
  return Boolean(cell?.obstacle);
}

export function isLockedCell(cell: Cell | null | undefined): boolean {
  return Boolean(cell?.locked);
}

export function isSelectableCell(cell: Cell | null | undefined): boolean {
  return Boolean(cell && !cell.obstacle && !cell.locked && cell.orb);
}

export function cellHoldsOrb(cell: Cell | null | undefined): boolean {
  return Boolean(cell && !cell.obstacle);
}

export function createBoardFromGrid(
  grid: readonly (readonly (OrbColor | null)[])[],
  nextOrbId = 1,
): Board {
  const rows = grid.length;
  const cols = grid[0]?.length ?? 0;

  if (rows === 0 || cols === 0) {
    throw new Error('Board grid must contain at least one cell.');
  }

  const board = createEmptyBoard(rows, cols, nextOrbId);

  for (let row = 0; row < rows; row += 1) {
    const sourceRow = grid[row];
    if (!sourceRow || sourceRow.length !== cols) {
      throw new Error('Board grid rows must all share the same length.');
    }

    for (let col = 0; col < cols; col += 1) {
      const color = sourceRow[col] ?? null;
      const cell = board.cells[row]?.[col];
      if (!cell) {
        throw new Error('Failed to create board cell.');
      }
      cell.orb = color ? createOrb(board, color) : null;
    }
  }

  return board;
}

export function isBoardFilled(board: Board): boolean {
  return board.cells.every((row) => row.every((cell) => cell.obstacle || cell.orb !== null));
}

export function hasEmptyCells(board: Board): boolean {
  return board.cells.some((row) => row.some((cell) => !cell.obstacle && cell.orb === null));
}

function selectableOrb(cell: Cell | null): Orb | null {
  if (!isSelectableCell(cell) || !cell?.orb) {
    return null;
  }
  return cell.orb;
}

export function hasValidMove(board: Board): boolean {
  return findHint(board).length > 0;
}
export function findHint(board: Board): CellPosition[] {
  for (let row = 0; row < board.rows; row += 1) {
    for (let col = 0; col < board.cols; col += 1) {
      const start = { row, col };
      const startOrb = selectableOrb(getCell(board, start));
      if (!startOrb) {
        continue;
      }

      for (const second of getAdjacentCells(board, start)) {
        const secondOrb = selectableOrb(getCell(board, second));
        if (!secondOrb || !pathSharesMatchColor([startOrb, secondOrb])) {
          continue;
        }

        for (const third of getAdjacentCells(board, second)) {
          if (positionsEqual(third, start)) {
            continue;
          }
          const thirdOrb = selectableOrb(getCell(board, third));
          if (thirdOrb && pathSharesMatchColor([startOrb, secondOrb, thirdOrb])) {
            return [start, second, third];
          }
        }
      }
    }
  }

  return [];
}

export function findGeometricPath(
  board: Board,
  length = MIN_CONNECTION_LENGTH,
): CellPosition[] | null {
  const visit = (path: CellPosition[]): CellPosition[] | null => {
    if (path.length >= length) {
      return path;
    }

    const current = path[path.length - 1];
    if (!current) {
      return null;
    }

    for (const next of getAdjacentCells(board, current)) {
      if (path.some((position) => positionsEqual(position, next))) {
        continue;
      }
      if (isObstacleCell(getCell(board, next))) {
        continue;
      }

      const found = visit([...path, next]);
      if (found) {
        return found;
      }
    }

    return null;
  };

  for (let row = 0; row < board.rows; row += 1) {
    for (let col = 0; col < board.cols; col += 1) {
      if (isObstacleCell(getCell(board, { row, col }))) {
        continue;
      }
      const found = visit([{ row, col }]);
      if (found) {
        return found;
      }
    }
  }

  return null;
}

export function assertPlayableDimensions(rows: number, cols: number): void {
  if (rows < 1 || cols < 1) {
    throw new Error('Board dimensions must be positive integers.');
  }

  const probe = createEmptyBoard(rows, cols);
  if (!findGeometricPath(probe, MIN_CONNECTION_LENGTH)) {
    throw new Error('Board is too small to form a valid connection.');
  }
}

function resolveColors(colors?: readonly OrbColor[]): OrbColor[] {
  const palette = colors && colors.length > 0 ? [...colors] : [...DEFAULT_ORB_COLORS];
  return palette;
}

function applyObstacles(board: Board, obstacles: readonly LevelObstacle[] = []): void {
  for (const obstacle of obstacles) {
    const cell = getCell(board, obstacle);
    if (!cell) {
      continue;
    }

    if (obstacle.kind === 'blocker') {
      cell.obstacle = true;
      cell.orb = null;
      cell.locked = false;
      cell.lockHits = 0;
      continue;
    }

    cell.obstacle = false;
    cell.locked = true;
    cell.lockHits = Math.max(1, Math.trunc(obstacle.hits ?? DEFAULT_LOCK_HITS));
  }
}

function maybeEnergySpecial(
  rng: RandomSource,
  energyOrbChance: number,
): SpecialOrbKind | undefined {
  if (energyOrbChance > 0 && rng.next() < energyOrbChance) {
    return 'energy';
  }
  return undefined;
}

function fillBoard(
  board: Board,
  colors: readonly OrbColor[],
  rng: RandomSource,
  energyOrbChance: number,
): void {
  for (let row = 0; row < board.rows; row += 1) {
    for (let col = 0; col < board.cols; col += 1) {
      const cell = board.cells[row]?.[col];
      if (!cell) {
        throw new Error('Board is missing a cell during generation.');
      }
      if (cell.obstacle) {
        cell.orb = null;
        continue;
      }

      const color = colors[pickIndex(rng, colors.length)];
      if (!color) {
        throw new Error('Unable to choose an orb color.');
      }
      cell.orb = createOrb(board, color, maybeEnergySpecial(rng, energyOrbChance));
    }
  }
}

export function applySpecialOrbs(board: Board, specialOrbs: readonly SpecialOrbSpawn[] = []): void {
  for (const spawn of specialOrbs) {
    const cell = getCell(board, spawn);
    if (!cell?.orb || cell.obstacle) {
      continue;
    }
    cell.orb = { ...cell.orb, special: spawn.kind };
  }
}

export function forcePlayableBoard(board: Board, color: OrbColor): Board {
  const next = cloneBoard(board);
  if (hasValidMove(next)) {
    return next;
  }

  const path = findGeometricPath(next, MIN_CONNECTION_LENGTH);
  if (!path) {
    throw new Error('Board is too small to form a valid connection.');
  }

  for (const position of path) {
    const cell = getCell(next, position);
    if (!cell || cell.obstacle) {
      throw new Error('Unable to repair an unplayable board.');
    }
    cell.locked = false;
    cell.lockHits = 0;
    if (cell.orb) {
      cell.orb = { ...cloneOrb(cell.orb), color };
    } else {
      cell.orb = createOrb(next, color);
    }
  }

  return next;
}

function buildGeneratedBoard(
  rows: number,
  cols: number,
  colors: readonly OrbColor[],
  rng: RandomSource,
  options: GenerateBoardOptions,
): Board {
  const board = createEmptyBoard(rows, cols);
  applyObstacles(board, options.obstacles);
  fillBoard(board, colors, rng, options.energyOrbChance ?? 0);
  applySpecialOrbs(board, options.specialOrbs);
  return board;
}

export function generateBoard(options: GenerateBoardOptions = {}): Board {
  const rows = options.rows ?? DEFAULT_BOARD_ROWS;
  const cols = options.cols ?? DEFAULT_BOARD_COLS;
  const colors = resolveColors(options.colors);
  const requirePlayable = options.requirePlayable ?? true;
  const rng = createRngFromSource(options.rng, options.seed);

  assertPlayableDimensions(rows, cols);

  for (let attempt = 0; attempt < MAX_BOARD_GENERATION_ATTEMPTS; attempt += 1) {
    const board = buildGeneratedBoard(rows, cols, colors, rng, options);

    if (!requirePlayable || hasValidMove(board)) {
      return board;
    }
  }

  const fallback = buildGeneratedBoard(rows, cols, colors, rng, options);
  const repairColor = colors[0];
  if (!repairColor) {
    throw new Error('At least one orb color is required.');
  }

  return requirePlayable ? forcePlayableBoard(fallback, repairColor) : fallback;
}

export function shuffleBoardColors(board: Board, rng: RandomSource): Board {
  const next = cloneBoard(board);
  const occupied: { position: CellPosition; orb: Orb }[] = [];

  for (let row = 0; row < next.rows; row += 1) {
    for (let col = 0; col < next.cols; col += 1) {
      const cell = next.cells[row]?.[col];
      if (cell?.orb && !cell.obstacle && !cell.locked) {
        occupied.push({ position: { row, col }, orb: cell.orb });
      }
    }
  }

  for (let index = occupied.length - 1; index > 0; index -= 1) {
    const swapIndex = pickIndex(rng, index + 1);
    const current = occupied[index];
    const swap = occupied[swapIndex];
    if (!current || !swap) {
      continue;
    }
    [current.orb, swap.orb] = [swap.orb, current.orb];
  }

  for (const entry of occupied) {
    const cell = getCell(next, entry.position);
    if (cell) {
      cell.orb = cloneOrb(entry.orb);
    }
  }

  return next;
}

export function ensurePlayableBoard(
  board: Board,
  rng: RandomSource,
  colors: readonly OrbColor[] = DEFAULT_ORB_COLORS,
): Board {
  if (!isBoardFilled(board)) {
    throw new Error('Playable boards must be fully filled.');
  }

  if (hasValidMove(board)) {
    return cloneBoard(board);
  }

  for (let attempt = 0; attempt < MAX_BOARD_GENERATION_ATTEMPTS; attempt += 1) {
    const shuffled = shuffleBoardColors(board, rng);
    if (hasValidMove(shuffled)) {
      return shuffled;
    }
  }

  const repairColor = colors[0] ?? DEFAULT_ORB_COLORS[0];
  if (!repairColor) {
    throw new Error('At least one orb color is required.');
  }

  return forcePlayableBoard(board, repairColor);
}

export function unlockAdjacentLocks(board: Board, cleared: readonly CellPosition[]): Board {
  const next = cloneBoard(board);
  const touched = new Set<string>();

  for (const position of cleared) {
    for (const neighbor of getAdjacentCells(next, position)) {
      const key = `${neighbor.row}:${neighbor.col}`;
      if (touched.has(key)) {
        continue;
      }
      touched.add(key);

      const cell = getCell(next, neighbor);
      if (cell?.crystal) {
        cell.obstacle = false;
        cell.crystal = false;
      }
      if (!cell?.locked) {
        continue;
      }

      cell.lockHits = Math.max(0, cell.lockHits - 1);
      if (cell.lockHits <= 0) {
        cell.locked = false;
        cell.frozen = false;
        cell.lockHits = 0;
      }
    }
  }

  return next;
}
