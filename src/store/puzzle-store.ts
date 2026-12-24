import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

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
import { restoreAttemptSnapshot, serializeAttemptSnapshot } from '@/game/save';
import type {
  BoosterResult,
  CellPosition,
  ConnectionInvalidReason,
  GameState,
  Level,
  MoveResult,
} from '@/game/types';
import { STORAGE_KEYS, zustandStorage } from '@/services/storage';

type PuzzleState = {
  gameState: GameState | null;
  level: Level | null;
  isDailyChallenge: boolean;
  isPaused: boolean;
  isResolvingMove: boolean;
  hasHydrated: boolean;
  lastInvalidReason:
    ConnectionInvalidReason | 'levelOver' | 'invalidTarget' | 'alreadyRainbow' | null;
  targetingBooster: TargetingBoosterId | null;
  startPuzzle: (level: Level, isDailyChallenge?: boolean) => void;
  startPuzzleFromSnapshot: (level: Level, gameState: GameState, isDailyChallenge?: boolean) => void;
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
  setHasHydrated: (value: boolean) => void;
};

function lastCell(connection: GameState['selectedConnection']): CellPosition | null {
  const entry = connection.cells[connection.cells.length - 1];
  return entry ?? null;
}

export const usePuzzleStore = create<PuzzleState>()(
  persist(
    (set, get) => ({
      gameState: null,
      level: null,
      isDailyChallenge: false,
      isPaused: false,
      isResolvingMove: false,
      hasHydrated: false,
      lastInvalidReason: null,
      targetingBooster: null,
      startPuzzle: (level, isDailyChallenge = false) =>
        set({
          level,
          isDailyChallenge,
          gameState: createGameState(level),
          isPaused: false,
          isResolvingMove: false,
          lastInvalidReason: null,
          targetingBooster: null,
        }),
      startPuzzleFromSnapshot: (level, gameState, isDailyChallenge = false) =>
        set({
          level,
          isDailyChallenge,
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
          isDailyChallenge: false,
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
          targeting === 'hammer'
            ? applyHammer(current, position)
            : applyRainbowOrb(current, position);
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
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: STORAGE_KEYS.attempt,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => {
        if (!state.level || !state.gameState) {
          return {
            levelId: null,
            isDailyChallenge: false,
            gameState: null,
            level: null,
          };
        }
        const snapshot = serializeAttemptSnapshot({
          levelId: state.level.id,
          isDailyChallenge: state.isDailyChallenge,
          gameState: state.gameState,
        });
        return {
          levelId: snapshot?.levelId ?? null,
          isDailyChallenge: snapshot?.isDailyChallenge ?? false,
          gameState: snapshot?.gameState ?? null,
          level: snapshot ? state.level : null,
        };
      },
      merge: (persisted, current) => {
        const restored = restoreAttemptSnapshot(persisted);
        const saved = (persisted ?? {}) as { level?: Level | null };
        if (!restored || !saved.level || saved.level.id !== restored.levelId) {
          return current;
        }
        return {
          ...current,
          level: saved.level,
          gameState: restored.gameState,
          isDailyChallenge: restored.isDailyChallenge,
        };
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
