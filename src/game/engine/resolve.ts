import { DEFAULT_ORB_COLORS } from './constants';
import {
  cloneBoard,
  createOrb,
  ensurePlayableBoard,
  getCell,
  hasEmptyCells,
  isBoardFilled,
} from './board';
import { getConnectionCells, validateConnection } from './connection';
import { createRngFromSource, pickIndex } from './rng';
import type { Board, CellPosition, Connection, OrbColor, RandomSource } from '../types/engine';

export interface RefillBoardOptions {
  colors?: readonly OrbColor[];
  seed?: number;
  rng?: () => number;
  requirePlayable?: boolean;
}

function resolvePath(connection: Connection | readonly CellPosition[]): readonly CellPosition[] {
  return getConnectionCells(connection);
}

export function removeConnectedOrbs(
  board: Board,
  connection: Connection | readonly CellPosition[],
): Board {
  const validation = validateConnection(board, connection);
  if (!validation.valid) {
    return cloneBoard(board);
  }

  const next = cloneBoard(board);

  for (const position of resolvePath(connection)) {
    const cell = getCell(next, position);
    if (cell) {
      cell.orb = null;
    }
  }

  return next;
}

export function applyGravity(board: Board): Board {
  const next = cloneBoard(board);

  for (let col = 0; col < next.cols; col += 1) {
    const stacked: { id: string; color: OrbColor }[] = [];

    for (let row = next.rows - 1; row >= 0; row -= 1) {
      const orb = next.cells[row]?.[col]?.orb ?? null;
      if (orb) {
        stacked.push(orb);
      }
    }

    for (let row = next.rows - 1, index = 0; row >= 0; row -= 1, index += 1) {
      const cell = next.cells[row]?.[col];
      if (!cell) {
        throw new Error('Board is missing a cell during gravity.');
      }
      const orb = stacked[index];
      cell.orb = orb ? { id: orb.id, color: orb.color } : null;
    }
  }

  return next;
}

function fillEmptyCells(board: Board, colors: readonly OrbColor[], rng: RandomSource): Board {
  const next = cloneBoard(board);

  for (let row = 0; row < next.rows; row += 1) {
    for (let col = 0; col < next.cols; col += 1) {
      const cell = next.cells[row]?.[col];
      if (!cell || cell.orb) {
        continue;
      }

      const color = colors[pickIndex(rng, colors.length)];
      if (!color) {
        throw new Error('Unable to choose an orb color while refilling.');
      }
      cell.orb = createOrb(next, color);
    }
  }

  return next;
}

export function refillBoard(board: Board, options: RefillBoardOptions = {}): Board {
  const colors = options.colors && options.colors.length > 0 ? options.colors : DEFAULT_ORB_COLORS;
  const rng = createRngFromSource(options.rng, options.seed);
  const filled = fillEmptyCells(board, colors, rng);

  if (!isBoardFilled(filled) || hasEmptyCells(filled)) {
    throw new Error('Board refill left empty cells.');
  }

  if (options.requirePlayable === false) {
    return filled;
  }

  return ensurePlayableBoard(filled, rng, colors);
}
