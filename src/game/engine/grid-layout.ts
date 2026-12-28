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
  const padding = Math.min(safeSize * 0.15, Math.max(8, safeSize * 0.04));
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
    orbRadius: cellSize * 0.4,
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

/** Sample the actual finger segment, rejecting cell corners and out-of-board points. */
export function traceGridSegment(
  layout: Pick<GridLayout, 'originX' | 'originY' | 'cellSize' | 'rows' | 'cols'>,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
): CellPosition[] {
  'worklet';
  const cells: CellPosition[] = [];
  const dx = toX - fromX;
  const dy = toY - fromY;
  const steps = Math.min(
    256,
    Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / (layout.cellSize * 0.2))),
  );
  for (let index = 0; index <= steps; index += 1) {
    const x = (fromX + (dx * index) / steps - layout.originX) / layout.cellSize;
    const y = (fromY + (dy * index) / steps - layout.originY) / layout.cellSize;
    const col = Math.floor(x);
    const row = Math.floor(y);
    if (row < 0 || col < 0 || row >= layout.rows || col >= layout.cols) continue;
    if ((x - col - 0.5) ** 2 + (y - row - 0.5) ** 2 > 0.48 ** 2) continue;
    const last = cells[cells.length - 1];
    if (!last || last.row !== row || last.col !== col) cells.push({ row, col });
  }
  return cells;
}
