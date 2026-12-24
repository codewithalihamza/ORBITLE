import { ADJACENT_OFFSETS } from './constants';
import type { Board, CellPosition } from '../types/engine';

function isIntegerPosition(position: CellPosition): boolean {
  return Number.isInteger(position.row) && Number.isInteger(position.col);
}

export function getAdjacentCells(board: Board, position: CellPosition): CellPosition[] {
  if (
    !isIntegerPosition(position) ||
    position.row < 0 ||
    position.col < 0 ||
    position.row >= board.rows ||
    position.col >= board.cols
  ) {
    return [];
  }

  const adjacent: CellPosition[] = [];

  for (const offset of ADJACENT_OFFSETS) {
    const row = position.row + offset.row;
    const col = position.col + offset.col;
    if (row >= 0 && col >= 0 && row < board.rows && col < board.cols) {
      adjacent.push({ row, col });
    }
  }

  return adjacent;
}

export function areCellsAdjacent(left: CellPosition, right: CellPosition): boolean {
  if (!isIntegerPosition(left) || !isIntegerPosition(right)) {
    return false;
  }

  const rowDelta = Math.abs(left.row - right.row);
  const colDelta = Math.abs(left.col - right.col);
  return rowDelta <= 1 && colDelta <= 1 && (rowDelta !== 0 || colDelta !== 0);
}
