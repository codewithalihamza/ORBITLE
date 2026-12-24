import { useEffect } from 'react';

import { getLevelById } from '@/game/data';
import { createEngineLevelFromDefinition } from '@/game/data/puzzle-config';
import { useProgressStore, usePuzzleStore, useSessionStore } from '@/store';

export function useGameSession(levelId: string | undefined, isDailyChallenge = false) {
  const startSession = useSessionStore((state) => state.startSession);
  const endSession = useSessionStore((state) => state.endSession);
  const consumePendingContinue = useSessionStore((state) => state.consumePendingContinue);
  const startPuzzle = usePuzzleStore((state) => state.startPuzzle);
  const startPuzzleFromSnapshot = usePuzzleStore((state) => state.startPuzzleFromSnapshot);
  const endPuzzle = usePuzzleStore((state) => state.endPuzzle);
  const markLevelOpened = useProgressStore((state) => state.markLevelOpened);
  const isLevelUnlocked = useProgressStore((state) => state.isLevelUnlocked);
  const level = levelId ? getLevelById(levelId) : undefined;
  const unlocked = levelId ? isLevelUnlocked(levelId) : false;

  useEffect(() => {
    if (!level || !unlocked) {
      return;
    }

    const pending = consumePendingContinue();
    if (pending && pending.levelId === level.id) {
      startPuzzleFromSnapshot(pending.level, pending.gameState);
    } else {
      startPuzzle(createEngineLevelFromDefinition(level));
    }
    startSession(level.id, isDailyChallenge);
    markLevelOpened(level.id);

    return () => {
      endPuzzle();
      endSession();
    };
  }, [
    consumePendingContinue,
    endPuzzle,
    endSession,
    isDailyChallenge,
    level,
    markLevelOpened,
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
