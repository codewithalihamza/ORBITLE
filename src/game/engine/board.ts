import {
  DEFAULT_BOARD_COLS,
  DEFAULT_BOARD_ROWS,
  DEFAULT_ORB_COLORS,
  MAX_BOARD_GENERATION_ATTEMPTS,
  MIN_CONNECTION_LENGTH,
} from './constants';
import { getAdjacentCells } from './adjacency';
import { createRngFromSource, pickIndex } from './rng';
import type { Board, Cell, CellPosition, Orb, OrbColor, RandomSource } from '../types/engine';

export interface GenerateBoardOptions {
  rows?: number;
  cols?: number;
  colors?: readonly OrbColor[];
  seed?: number;
  rng?: () => number;
  requirePlayable?: boolean;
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

export function cloneBoard(board: Board): Board {
  return {
    rows: board.rows,
    cols: board.cols,
    nextOrbId: board.nextOrbId,
    cells: board.cells.map((row) =>
      row.map((cell) => ({
        row: cell.row,
        col: cell.col,
        orb: cell.orb ? { id: cell.orb.id, color: cell.orb.color } : null,
      })),
    ),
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
      Array.from({ length: safeCols }, (_, col) => ({
        row,
        col,
        orb: null,
      })),
    ),
  };
}

export function createOrb(board: Board, color: OrbColor): Orb {
  const orb = {
    id: `orb-${board.nextOrbId}`,
    color,
  };
  board.nextOrbId += 1;
  return orb;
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
  return board.cells.every((row) => row.every((cell) => cell.orb !== null));
}

export function hasEmptyCells(board: Board): boolean {
  return board.cells.some((row) => row.some((cell) => cell.orb === null));
}

export function hasValidMove(board: Board): boolean {
  for (let row = 0; row < board.rows; row += 1) {
    for (let col = 0; col < board.cols; col += 1) {
      const start = { row, col };
      const startCell = getCell(board, start);
      const color = startCell?.orb?.color;
      if (!color) {
        continue;
      }

      for (const second of getAdjacentCells(board, start)) {
        if (getCell(board, second)?.orb?.color !== color) {
          continue;
        }

        for (const third of getAdjacentCells(board, second)) {
          if (positionsEqual(third, start)) {
            continue;
          }
          if (getCell(board, third)?.orb?.color === color) {
            return true;
          }
        }
      }
    }
  }

  return false;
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

      const found = visit([...path, next]);
      if (found) {
        return found;
      }
    }

    return null;
  };

  for (let row = 0; row < board.rows; row += 1) {
    for (let col = 0; col < board.cols; col += 1) {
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

function fillBoard(board: Board, colors: readonly OrbColor[], rng: RandomSource): void {
  for (let row = 0; row < board.rows; row += 1) {
    for (let col = 0; col < board.cols; col += 1) {
      const cell = board.cells[row]?.[col];
      if (!cell) {
        throw new Error('Board is missing a cell during generation.');
      }

      const color = colors[pickIndex(rng, colors.length)];
      if (!color) {
        throw new Error('Unable to choose an orb color.');
      }
      cell.orb = createOrb(board, color);
    }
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
    if (!cell) {
      throw new Error('Unable to repair an unplayable board.');
    }
    if (cell.orb) {
      cell.orb = { ...cell.orb, color };
    } else {
      cell.orb = createOrb(next, color);
    }
  }

  return next;
}

export function generateBoard(options: GenerateBoardOptions = {}): Board {
  const rows = options.rows ?? DEFAULT_BOARD_ROWS;
  const cols = options.cols ?? DEFAULT_BOARD_COLS;
  const colors = resolveColors(options.colors);
  const requirePlayable = options.requirePlayable ?? true;
  const rng = createRngFromSource(options.rng, options.seed);

  assertPlayableDimensions(rows, cols);

  for (let attempt = 0; attempt < MAX_BOARD_GENERATION_ATTEMPTS; attempt += 1) {
    const board = createEmptyBoard(rows, cols);
    fillBoard(board, colors, rng);

    if (!requirePlayable || hasValidMove(board)) {
      return board;
    }
  }

  const fallback = createEmptyBoard(rows, cols);
  fillBoard(fallback, colors, rng);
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
      if (cell?.orb) {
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
    occupied[index] = swap;
    occupied[swapIndex] = current;
  }

  for (const entry of occupied) {
    const cell = getCell(next, entry.position);
    if (cell) {
      cell.orb = { ...entry.orb };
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
