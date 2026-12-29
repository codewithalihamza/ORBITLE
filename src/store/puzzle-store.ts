import { planBlasts, type BlastTiming } from '@/game/visual/blast-timing';
import { create } from 'zustand';
import { createJSONStorage, persist, type PersistStorage } from 'zustand/middleware';
import { useProgressStore } from './progress-store';

import { getLevelById, createEngineLevelFromDefinition } from '@/game/data';
import type { TargetingBoosterId } from '@/game/boosters';
import {
  applyExtraMoves,
  applyHammer,
  applyMove,
  applyShuffle,
  clearSelectedConnection,
  createGameState,
} from '@/game/engine/session';
import { restoreAttemptSnapshot } from '@/game/save';
import type {
  BoosterResult,
  CellPosition,
  ConnectionInvalidReason,
  Connection,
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
  moveFeedback: { id: number; score: number; count: number; timing: BlastTiming } | null;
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
  commitSelection: (connection?: Connection) => MoveResult | null;
  applyTargetedBooster: (position: CellPosition) => BoosterResult | null;
  applyExtraMovesBooster: (id?: 'shuffle' | 'extraMoves') => BoosterResult | null;
  setGameState: (state: GameState) => void;
  setHasHydrated: (value: boolean) => void;
};

type Attempt = {
  levelId: string | null;
  isDailyChallenge: boolean;
  gameState: GameState | null;
  level: Level | null;
};
const json = createJSONStorage<Attempt>(() => zustandStorage)!;
let lastAttempt: Attempt | undefined;
// Pause, targeting and animation changes should never serialize the same board again.
const attemptStorage: PersistStorage<Attempt> = {
  ...json,
  setItem(name, value) {
    const next = value.state;
    if (
      lastAttempt &&
      lastAttempt.gameState === next.gameState &&
      lastAttempt.level === next.level &&
      lastAttempt.isDailyChallenge === next.isDailyChallenge
    )
      return;
    lastAttempt = next;
    return Promise.resolve(json.setItem(name, value)).catch((error) => {
      if (lastAttempt === next) lastAttempt = undefined;
      throw error;
    });
  },
  removeItem(name) {
    lastAttempt = undefined;
    return json.removeItem(name);
  },
};
export const usePuzzleStore = create<PuzzleState>()(
  persist(
    (set, get) => ({
      gameState: null,
      level: null,
      isDailyChallenge: false,
      isPaused: false,
      isResolvingMove: false,
      hasHydrated: false,
      moveFeedback: null,
      lastInvalidReason: null,
      targetingBooster: null,
      startPuzzle: (level, isDailyChallenge = false) =>
        set({
          level,
          isDailyChallenge,
          gameState: createGameState(level),
          isPaused: false,
          isResolvingMove: false,
          moveFeedback: null,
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
          moveFeedback: null,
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
          moveFeedback: null,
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
          moveFeedback: null,
          lastInvalidReason: null,
          targetingBooster: null,
        }),
      setPaused: (value) =>
        set({ isPaused: value, targetingBooster: value ? null : get().targetingBooster }),
      setResolvingMove: (value) => set({ isResolvingMove: value }),
      setTargetingBooster: (value) => set({ targetingBooster: value, lastInvalidReason: null }),
      commitSelection: (connection) => {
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

        const result = applyMove(current, connection ?? current.selectedConnection);
        set({
          gameState: result.accepted ? result.state : clearSelectedConnection(current),
          isResolvingMove: result.accepted,
          moveFeedback:
            result.accepted && result.scoreGained > 0
              ? {
                  id: (get().moveFeedback?.id ?? 0) + 1,
                  score: result.scoreGained,
                  count: result.removedCount,
                  timing: planBlasts(result.events),
                }
              : get().moveFeedback,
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

        if ((useProgressStore.getState().boosters[targeting] ?? 0) <= 0) return null;
        const result = applyHammer(current, position, targeting);
        if (result.accepted && !useProgressStore.getState().consumeBooster(targeting)) return null;
        set({
          gameState: result.accepted ? result.state : current,
          isResolvingMove: result.accepted,
          moveFeedback:
            result.accepted && result.scoreGained > 0
              ? {
                  id: (get().moveFeedback?.id ?? 0) + 1,
                  score: result.scoreGained,
                  count: result.removedCount,
                  timing: planBlasts(result.events),
                }
              : get().moveFeedback,
          lastInvalidReason: result.accepted ? null : result.reason,
          targetingBooster: result.accepted ? null : targeting,
        });
        return result;
      },
      applyExtraMovesBooster: (id = 'extraMoves') => {
        const current = get().gameState;
        if (!current || current.status !== 'playing' || get().isPaused || get().isResolvingMove) {
          return null;
        }

        if ((useProgressStore.getState().boosters[id] ?? 0) <= 0) return null;
        const result = id === 'shuffle' ? applyShuffle(current) : applyExtraMoves(current);
        if (result.accepted && !useProgressStore.getState().consumeBooster(id)) return null;
        set({
          gameState: result.accepted ? result.state : current,
          isResolvingMove: id === 'shuffle' && result.accepted,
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
      storage: attemptStorage,
      partialize: (state) => {
        if (!state.level || !state.gameState) {
          return {
            levelId: null,
            isDailyChallenge: false,
            gameState: null,
            level: null,
          };
        }
        return {
          levelId: state.gameState.status === 'playing' ? state.level.id : null,
          isDailyChallenge: state.isDailyChallenge,
          gameState: state.gameState.status === 'playing' ? state.gameState : null,
          level: state.gameState.status === 'playing' ? state.level : null,
        };
      },
      merge: (persisted, current) => {
        const restored = restoreAttemptSnapshot(persisted);
        const definition = restored ? getLevelById(restored.levelId) : undefined;
        if (!restored || !definition) {
          return current;
        }
        return {
          ...current,
          level: createEngineLevelFromDefinition(definition),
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
