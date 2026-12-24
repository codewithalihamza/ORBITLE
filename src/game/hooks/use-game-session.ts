import { useEffect } from 'react';

import { getLevelById } from '@/game/data';
import { createEngineLevelFromDefinition } from '@/game/data/puzzle-config';
import { useProgressStore, usePuzzleStore, useSessionStore } from '@/store';

export function useGameSession(levelId: string | undefined) {
  const startSession = useSessionStore((state) => state.startSession);
  const endSession = useSessionStore((state) => state.endSession);
  const startPuzzle = usePuzzleStore((state) => state.startPuzzle);
  const endPuzzle = usePuzzleStore((state) => state.endPuzzle);
  const markLevelOpened = useProgressStore((state) => state.markLevelOpened);
  const isLevelUnlocked = useProgressStore((state) => state.isLevelUnlocked);
  const level = levelId ? getLevelById(levelId) : undefined;
  const unlocked = levelId ? isLevelUnlocked(levelId) : false;

  useEffect(() => {
    if (!level || !unlocked) {
      return;
    }

    startPuzzle(createEngineLevelFromDefinition(level));
    startSession(level.id);
    markLevelOpened(level.id);

    return () => {
      endPuzzle();
      endSession();
    };
  }, [endPuzzle, endSession, level, markLevelOpened, startPuzzle, startSession, unlocked]);

  return {
    level,
    unlocked,
  };
}
