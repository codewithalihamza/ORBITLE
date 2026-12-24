import { DEFAULT_ORB_COLORS } from './constants';
import {
  cloneBoard,
  cloneOrb,
  createOrb,
  ensurePlayableBoard,
  getCell,
  hasEmptyCells,
  isBoardFilled,
} from './board';
import { getConnectionCells, validateConnection } from './connection';
import { createRngFromSource, pickIndex } from './rng';
import type {
  Board,
  CellPosition,
  Connection,
  OrbColor,
  RandomSource,
  SpecialOrbKind,
} from '../types/engine';

export interface RefillBoardOptions {
  colors?: readonly OrbColor[];
  seed?: number;
  rng?: () => number;
  requirePlayable?: boolean;
  energyOrbChance?: number;
}

function resolvePath(connection: Connection | readonly CellPosition[]): readonly CellPosition[] {
  return getConnectionCells(connection);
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
    if (cell && !cell.obstacle && !cell.locked) {
      cell.orb = null;
    }
  }

  return next;
}

function cellBlocksGravity(
  cell: { obstacle: boolean; locked: boolean; orb: unknown } | null,
): boolean {
  return Boolean(cell && (cell.obstacle || (cell.locked && cell.orb)));
}

export function applyGravity(board: Board): Board {
  const next = cloneBoard(board);

  for (let col = 0; col < next.cols; col += 1) {
    let writeRow = next.rows - 1;

    for (let row = next.rows - 1; row >= 0; row -= 1) {
      const cell = next.cells[row]?.[col] ?? null;
      if (!cell) {
        throw new Error('Board is missing a cell during gravity.');
      }

      if (cellBlocksGravity(cell)) {
        writeRow = row - 1;
        continue;
      }

      if (!cell.orb) {
        continue;
      }

      if (writeRow !== row) {
        const target = next.cells[writeRow]?.[col];
        if (!target || target.obstacle || target.locked) {
          throw new Error('Gravity target cell is blocked.');
        }
        target.orb = cloneOrb(cell.orb);
        cell.orb = null;
      }

      writeRow -= 1;
    }

    for (let row = writeRow; row >= 0; row -= 1) {
      const cell = next.cells[row]?.[col];
      if (!cell || cell.obstacle || cell.locked) {
        continue;
      }
      cell.orb = null;
    }
  }

  return next;
}

function fillEmptyCells(
  board: Board,
  colors: readonly OrbColor[],
  rng: RandomSource,
  energyOrbChance: number,
): Board {
  const next = cloneBoard(board);

  for (let row = 0; row < next.rows; row += 1) {
    for (let col = 0; col < next.cols; col += 1) {
      const cell = next.cells[row]?.[col];
      if (!cell || cell.obstacle || cell.orb) {
        continue;
      }

      const color = colors[pickIndex(rng, colors.length)];
      if (!color) {
        throw new Error('Unable to choose an orb color while refilling.');
      }
      cell.orb = createOrb(next, color, maybeEnergySpecial(rng, energyOrbChance));
    }
  }

  return next;
}

export function refillBoard(board: Board, options: RefillBoardOptions = {}): Board {
  const colors = options.colors && options.colors.length > 0 ? options.colors : DEFAULT_ORB_COLORS;
  const rng = createRngFromSource(options.rng, options.seed);
  const filled = fillEmptyCells(board, colors, rng, options.energyOrbChance ?? 0);

  if (!isBoardFilled(filled) || hasEmptyCells(filled)) {
    throw new Error('Board refill left empty cells.');
  }

  if (options.requirePlayable === false) {
    return filled;
  }

  return ensurePlayableBoard(filled, rng, colors);
}
