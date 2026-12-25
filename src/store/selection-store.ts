import { create } from 'zustand';

import { extendConnection, startConnection } from '@/game/engine/connection';
import type { Board, CellPosition, Connection } from '@/game/types';

type SelectionState = {
  connection: Connection;
  tryExtend: (board: Board, position: CellPosition) => boolean;
  clear: () => void;
};

function connectionsEqual(left: Connection, right: Connection): boolean {
  return (
    left.color === right.color &&
    left.cells.length === right.cells.length &&
    left.cells.every((cell, index) => {
      const other = right.cells[index];
      return cell.row === other?.row && cell.col === other?.col;
    })
  );
}

export const useSelectionStore = create<SelectionState>((set, get) => ({
  connection: { cells: [], color: null },
  tryExtend: (board, position) => {
    const current = get().connection;
    const next =
      current.cells.length === 0
        ? startConnection(board, position)
        : extendConnection(board, current, position);
    if (connectionsEqual(current, next)) {
      return false;
    }
    set({ connection: next });
    return true;
  },
  clear: () => {
    if (get().connection.cells.length > 0 || get().connection.color !== null) {
      set({ connection: { cells: [], color: null } });
    }
  },
}));
