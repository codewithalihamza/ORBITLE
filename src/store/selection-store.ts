import { create } from 'zustand';

import { extendConnection, startConnection } from '@/game/engine/connection';
import type { Board, CellPosition, Connection } from '@/game/types';

type SelectionState = {
  connection: Connection;
  tryExtend: (board: Board, position: CellPosition | readonly CellPosition[]) => boolean;
  clear: () => void;
};

export const useSelectionStore = create<SelectionState>((set, get) => ({
  connection: { cells: [], color: null },
  tryExtend: (board, position) => {
    const current = get().connection;
    let next = current;
    for (const cell of Array.isArray(position) ? position : [position]) {
      next = next.cells.length ? extendConnection(board, next, cell) : startConnection(board, cell);
    }
    if (current === next || (!current.cells.length && !next.cells.length)) {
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
