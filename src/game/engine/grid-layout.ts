import { DEFAULT_BOARD_COLS, DEFAULT_BOARD_ROWS } from './constants';
import type { CellPosition } from '../types/engine';

export type GridLayout = {
  size: number;
  rows: number;
  cols: number;
  padding: number;
  cellSize: number;
  originX: number;
  originY: number;
  orbRadius: number;
  gridWidth: number;
  gridHeight: number;
};

export function createGridLayout(
  size: number,
  rows = DEFAULT_BOARD_ROWS,
  cols = DEFAULT_BOARD_COLS,
): GridLayout {
  const safeSize = Math.max(size, 1);
  const safeRows = Math.max(1, Math.trunc(rows));
  const safeCols = Math.max(1, Math.trunc(cols));
  const padding = Math.max(8, safeSize * 0.04);
  const inner = safeSize - padding * 2;
  const cellSize = inner / Math.max(safeRows, safeCols);
  const gridWidth = cellSize * safeCols;
  const gridHeight = cellSize * safeRows;
  const originX = (safeSize - gridWidth) / 2;
  const originY = (safeSize - gridHeight) / 2;

  return {
    size: safeSize,
    rows: safeRows,
    cols: safeCols,
    padding,
    cellSize,
    originX,
    originY,
    orbRadius: cellSize * 0.34,
    gridWidth,
    gridHeight,
  };
}

export function cellCenter(layout: GridLayout, position: CellPosition): { x: number; y: number } {
  return {
    x: layout.originX + (position.col + 0.5) * layout.cellSize,
    y: layout.originY + (position.row + 0.5) * layout.cellSize,
  };
}

export function cellKey(position: CellPosition): string {
  return `${position.row}:${position.col}`;
}

export function pointToCell(layout: GridLayout, x: number, y: number): CellPosition | null {
  if (
    x < layout.originX ||
    y < layout.originY ||
    x > layout.originX + layout.gridWidth ||
    y > layout.originY + layout.gridHeight
  ) {
    return null;
  }

  const col = Math.floor((x - layout.originX) / layout.cellSize);
  const row = Math.floor((y - layout.originY) / layout.cellSize);

  if (row < 0 || col < 0 || row >= layout.rows || col >= layout.cols) {
    return null;
  }

  return { row, col };
}
