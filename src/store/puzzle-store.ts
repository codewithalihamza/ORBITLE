import { create } from 'zustand';

import {
  applyMove,
  clearSelectedConnection,
  createGameState,
  selectConnectionCell,
} from '@/game/engine/session';
import type {
  CellPosition,
  ConnectionInvalidReason,
  GameState,
  Level,
  MoveResult,
} from '@/game/types';

type PuzzleState = {
  gameState: GameState | null;
  level: Level | null;
  isPaused: boolean;
  isResolvingMove: boolean;
  lastInvalidReason: ConnectionInvalidReason | 'levelOver' | null;
  startPuzzle: (level: Level) => void;
  resetPuzzle: () => void;
  endPuzzle: () => void;
  setPaused: (value: boolean) => void;
  setResolvingMove: (value: boolean) => void;
  tryExtendSelection: (position: CellPosition) => void;
  clearSelection: () => void;
  commitSelection: () => MoveResult | null;
  setGameState: (state: GameState) => void;
};

function lastCell(connection: GameState['selectedConnection']): CellPosition | null {
  const entry = connection.cells[connection.cells.length - 1];
  return entry ?? null;
}

export const usePuzzleStore = create<PuzzleState>((set, get) => ({
  gameState: null,
  level: null,
  isPaused: false,
  isResolvingMove: false,
  lastInvalidReason: null,
  startPuzzle: (level) =>
    set({
      level,
      gameState: createGameState(level),
      isPaused: false,
      isResolvingMove: false,
      lastInvalidReason: null,
    }),
  resetPuzzle: () => {
    const level = get().level;
    if (!level) {
      return;
    }
    set({
      gameState: createGameState(level),
      isPaused: false,
      isResolvingMove: false,
      lastInvalidReason: null,
    });
  },
  endPuzzle: () =>
    set({
      gameState: null,
      level: null,
      isPaused: false,
      isResolvingMove: false,
      lastInvalidReason: null,
    }),
  setPaused: (value) => set({ isPaused: value }),
  setResolvingMove: (value) => set({ isResolvingMove: value }),
  tryExtendSelection: (position) => {
    const current = get().gameState;
    if (!current || current.status !== 'playing' || get().isPaused || get().isResolvingMove) {
      return;
    }

    const tail = lastCell(current.selectedConnection);
    if (tail && tail.row === position.row && tail.col === position.col) {
      return;
    }

    const next = selectConnectionCell(current, position);

    if (next.selectedConnection.cells.length === current.selectedConnection.cells.length) {
      return;
    }

    set({
      gameState: next,
      lastInvalidReason: null,
    });
  },
  clearSelection: () => {
    const current = get().gameState;
    if (!current) {
      return;
    }
    set({ gameState: clearSelectedConnection(current) });
  },
  commitSelection: () => {
    const current = get().gameState;
    if (!current || current.status !== 'playing' || get().isPaused || get().isResolvingMove) {
      return null;
    }

    const result = applyMove(current);
    set({
      gameState: result.accepted ? result.state : clearSelectedConnection(current),
      lastInvalidReason: result.accepted ? null : result.reason,
    });
    return result;
  },
  setGameState: (state) => set({ gameState: state }),
}));
