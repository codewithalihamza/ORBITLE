import { create } from 'zustand';

import type { TargetingBoosterId } from '@/game/boosters';
import {
  applyExtraMoves,
  applyHammer,
  applyMove,
  applyRainbowOrb,
  clearSelectedConnection,
  createGameState,
  selectConnectionCell,
} from '@/game/engine/session';
import type {
  BoosterResult,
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
  lastInvalidReason:
    ConnectionInvalidReason | 'levelOver' | 'invalidTarget' | 'alreadyRainbow' | null;
  targetingBooster: TargetingBoosterId | null;
  startPuzzle: (level: Level) => void;
  startPuzzleFromSnapshot: (level: Level, gameState: GameState) => void;
  resetPuzzle: () => void;
  endPuzzle: () => void;
  setPaused: (value: boolean) => void;
  setResolvingMove: (value: boolean) => void;
  setTargetingBooster: (value: TargetingBoosterId | null) => void;
  tryExtendSelection: (position: CellPosition) => void;
  clearSelection: () => void;
  commitSelection: () => MoveResult | null;
  applyTargetedBooster: (position: CellPosition) => BoosterResult | null;
  applyExtraMovesBooster: () => BoosterResult | null;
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
  targetingBooster: null,
  startPuzzle: (level) =>
    set({
      level,
      gameState: createGameState(level),
      isPaused: false,
      isResolvingMove: false,
      lastInvalidReason: null,
      targetingBooster: null,
    }),
  startPuzzleFromSnapshot: (level, gameState) =>
    set({
      level,
      gameState,
      isPaused: false,
      isResolvingMove: false,
      lastInvalidReason: null,
      targetingBooster: null,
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
      targetingBooster: null,
    });
  },
  endPuzzle: () =>
    set({
      gameState: null,
      level: null,
      isPaused: false,
      isResolvingMove: false,
      lastInvalidReason: null,
      targetingBooster: null,
    }),
  setPaused: (value) =>
    set({ isPaused: value, targetingBooster: value ? null : get().targetingBooster }),
  setResolvingMove: (value) => set({ isResolvingMove: value }),
  setTargetingBooster: (value) => set({ targetingBooster: value, lastInvalidReason: null }),
  tryExtendSelection: (position) => {
    const current = get().gameState;
    if (
      !current ||
      current.status !== 'playing' ||
      get().isPaused ||
      get().isResolvingMove ||
      get().targetingBooster
    ) {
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
    if (
      !current ||
      current.status !== 'playing' ||
      get().isPaused ||
      get().isResolvingMove ||
      get().targetingBooster
    ) {
      return null;
    }

    const result = applyMove(current);
    set({
      gameState: result.accepted ? result.state : clearSelectedConnection(current),
      lastInvalidReason: result.accepted ? null : result.reason,
    });
    return result;
  },
  applyTargetedBooster: (position) => {
    const current = get().gameState;
    const targeting = get().targetingBooster;
    if (
      !current ||
      !targeting ||
      current.status !== 'playing' ||
      get().isPaused ||
      get().isResolvingMove
    ) {
      return null;
    }

    const result =
      targeting === 'hammer' ? applyHammer(current, position) : applyRainbowOrb(current, position);
    set({
      gameState: result.accepted ? result.state : current,
      lastInvalidReason: result.accepted ? null : result.reason,
      targetingBooster: result.accepted ? null : targeting,
    });
    return result;
  },
  applyExtraMovesBooster: () => {
    const current = get().gameState;
    if (!current || current.status !== 'playing' || get().isPaused || get().isResolvingMove) {
      return null;
    }

    const result = applyExtraMoves(current);
    set({
      gameState: result.accepted ? result.state : current,
      lastInvalidReason: result.accepted ? null : result.reason,
      targetingBooster: null,
    });
    return result;
  },
  setGameState: (state) => set({ gameState: state }),
}));
