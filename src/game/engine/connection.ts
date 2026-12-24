import { MIN_CONNECTION_LENGTH } from './constants';
import { areCellsAdjacent } from './adjacency';
import {
  getCell,
  isInsideBoard,
  isObstacleCell,
  isRainbowOrb,
  isSelectableCell,
  positionsEqual,
} from './board';
import type {
  Board,
  CellPosition,
  Connection,
  ConnectionValidation,
  Orb,
  OrbColor,
} from '../types/engine';

export function createEmptyConnection(): Connection {
  return {
    cells: [],
    color: null,
  };
}

export function cloneConnection(connection: Connection): Connection {
  return {
    cells: connection.cells.map((position) => ({ row: position.row, col: position.col })),
    color: connection.color,
  };
}

function isCellPath(
  connection: Connection | readonly CellPosition[],
): connection is readonly CellPosition[] {
  return Array.isArray(connection);
}

export function getConnectionCells(
  connection: Connection | readonly CellPosition[],
): readonly CellPosition[] {
  return isCellPath(connection) ? connection : connection.cells;
}

function invalid(
  reason: ConnectionValidation['reason'],
  length: number,
  color: OrbColor | null = null,
): ConnectionValidation {
  return {
    valid: false,
    reason,
    color,
    length,
  };
}

export function validateConnection(
  board: Board,
  connection: Connection | readonly CellPosition[],
): ConnectionValidation {
  const path = getConnectionCells(connection);
  const length = path.length;

  if (length < MIN_CONNECTION_LENGTH) {
    return invalid('tooShort', length);
  }

  const seen = new Set<string>();
  let color: OrbColor | null = null;

  for (let index = 0; index < path.length; index += 1) {
    const position = path[index];
    if (!position || !isInsideBoard(board, position)) {
      return invalid('outOfBounds', length, color);
    }

    const key = `${position.row}:${position.col}`;
    if (seen.has(key)) {
      return invalid('repeatedCell', length, color);
    }
    seen.add(key);

    const cell = getCell(board, position);
    if (isObstacleCell(cell)) {
      return invalid('obstacleCell', length, color);
    }
    if (cell?.locked) {
      return invalid('lockedCell', length, color);
    }
    if (!cell?.orb) {
      return invalid('emptyCell', length, color);
    }

    if (!isRainbowOrb(cell.orb)) {
      if (color === null) {
        color = cell.orb.color;
      } else if (cell.orb.color !== color) {
        return invalid('colorMismatch', length, color);
      }
    }

    if (index > 0) {
      const previous = path[index - 1];
      if (!previous || !areCellsAdjacent(previous, position)) {
        return invalid('notAdjacent', length, color);
      }
    }
  }

  const resolvedColor = color ?? firstOrbColor(board, path);

  return {
    valid: true,
    reason: null,
    color: resolvedColor,
    length,
  };
}

function firstOrbColor(board: Board, path: readonly CellPosition[]): OrbColor | null {
  for (const position of path) {
    const orb = getCell(board, position)?.orb;
    if (orb) {
      return orb.color;
    }
  }
  return null;
}

export function connectionMatchColor(orbs: readonly Orb[]): OrbColor | null {
  for (const orb of orbs) {
    if (!isRainbowOrb(orb)) {
      return orb.color;
    }
  }
  return orbs[0]?.color ?? null;
}

export function isValidConnection(
  board: Board,
  connection: Connection | readonly CellPosition[],
): boolean {
  return validateConnection(board, connection).valid;
}

export function startConnection(board: Board, position: CellPosition): Connection {
  const cell = getCell(board, position);
  if (!isSelectableCell(cell) || !cell?.orb) {
    return createEmptyConnection();
  }

  return {
    cells: [{ row: position.row, col: position.col }],
    color: isRainbowOrb(cell.orb) ? null : cell.orb.color,
  };
}

export function extendConnection(
  board: Board,
  connection: Connection,
  position: CellPosition,
): Connection {
  const cell = getCell(board, position);
  if (!isSelectableCell(cell) || !cell?.orb) {
    return cloneConnection(connection);
  }

  if (connection.cells.length === 0) {
    return startConnection(board, position);
  }

  const last = connection.cells[connection.cells.length - 1];
  if (!last) {
    return startConnection(board, position);
  }

  if (positionsEqual(last, position)) {
    return cloneConnection(connection);
  }

  const previous = connection.cells[connection.cells.length - 2];
  if (previous && positionsEqual(previous, position)) {
    const cells = connection.cells
      .slice(0, -1)
      .map((entry) => ({ row: entry.row, col: entry.col }));
    return {
      cells,
      color: cells.length > 0 ? connection.color : null,
    };
  }

  if (connection.cells.some((entry) => positionsEqual(entry, position))) {
    return cloneConnection(connection);
  }

  if (!areCellsAdjacent(last, position)) {
    return cloneConnection(connection);
  }

  const nextIsRainbow = isRainbowOrb(cell.orb);
  if (connection.color && !nextIsRainbow && cell.orb.color !== connection.color) {
    return cloneConnection(connection);
  }

  return {
    cells: [
      ...connection.cells.map((entry) => ({ row: entry.row, col: entry.col })),
      { ...position },
    ],
    color: connection.color ?? (nextIsRainbow ? null : cell.orb.color),
  };
}
