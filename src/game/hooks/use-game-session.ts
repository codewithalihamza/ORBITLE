import { isBoosterId, isTargetingBooster } from '@/game/boosters';
import { lives } from '@/game/rewards';
import { useEffect, useRef } from 'react';

import { getLevelById } from '@/game/data';
import { createEngineLevelFromDefinition } from '@/game/data/puzzle-config';
import { trackLevelStarted } from '@/services/analytics';
import { useProgressStore, usePuzzleStore, useSessionStore } from '@/store';

export function useGameSession(
  levelId: string | undefined,
  isDailyChallenge = false,
  booster?: string,
) {
  const applied = useRef<string | null>(null);
  const startSession = useSessionStore((state) => state.startSession);
  const endSession = useSessionStore((state) => state.endSession);
  const consumePendingContinue = useSessionStore((state) => state.consumePendingContinue);
  const startPuzzle = usePuzzleStore((state) => state.startPuzzle);
  const startPuzzleFromSnapshot = usePuzzleStore((state) => state.startPuzzleFromSnapshot);
  const markLevelOpened = useProgressStore((state) => state.markLevelOpened);
  const isLevelUnlocked = useProgressStore((state) => state.isLevelUnlocked);
  const puzzleHydrated = usePuzzleStore((state) => state.hasHydrated);
  const progressHydrated = useProgressStore((state) => state.hasHydrated);
  const level = levelId ? getLevelById(levelId) : undefined;
  const unlocked = levelId ? isLevelUnlocked(levelId) : false;

  useEffect(() => {
    if (!puzzleHydrated || !progressHydrated || !level || !unlocked) {
      return;
    }

    const pending = consumePendingContinue();
    const restored = usePuzzleStore.getState();
    let resumed = false;

    if (pending && pending.levelId === level.id) {
      startPuzzleFromSnapshot(pending.level, pending.gameState, isDailyChallenge);
      resumed = true;
    } else if (
      restored.gameState &&
      restored.level?.id === level.id &&
      restored.gameState.status === 'playing' &&
      restored.isDailyChallenge === isDailyChallenge
    ) {
      startPuzzleFromSnapshot(restored.level, restored.gameState, isDailyChallenge);
      resumed = true;
    } else {
      startPuzzle(createEngineLevelFromDefinition(level), isDailyChallenge);
    }
    const progress = useProgressStore.getState();
    if (
      applied.current !== level.id &&
      booster &&
      isBoosterId(booster) &&
      lives(progress.rewards) &&
      progress.boosters[booster]
    ) {
      applied.current = level.id;
      if (isTargetingBooster(booster)) restored.setTargetingBooster(booster);
      else restored.applyExtraMovesBooster(booster);
    }
    startSession(level.id, isDailyChallenge);
    markLevelOpened(level.id);
    void trackLevelStarted({
      levelId: level.id,
      isDailyChallenge,
      resumed,
    });

    return () => {
      endSession();
    };
  }, [
    booster,
    consumePendingContinue,
    endSession,
    isDailyChallenge,
    level,
    markLevelOpened,
    progressHydrated,
    puzzleHydrated,
    startPuzzle,
    startPuzzleFromSnapshot,
    startSession,
    unlocked,
  ]);

  return {
    level,
    unlocked,
  };
}
