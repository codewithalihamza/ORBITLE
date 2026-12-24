import { useEffect } from 'react';

import { getLevelById } from '@/game/data';
import { useProgressStore, useSessionStore } from '@/store';

export function useGameSession(levelId: string | undefined) {
  const startSession = useSessionStore((state) => state.startSession);
  const endSession = useSessionStore((state) => state.endSession);
  const markLevelOpened = useProgressStore((state) => state.markLevelOpened);
  const isLevelUnlocked = useProgressStore((state) => state.isLevelUnlocked);
  const level = levelId ? getLevelById(levelId) : undefined;
  const unlocked = levelId ? isLevelUnlocked(levelId) : false;

  useEffect(() => {
    if (!level || !unlocked) {
      return;
    }

    startSession(level.id);
    markLevelOpened(level.id);

    return () => {
      endSession();
    };
  }, [endSession, level, markLevelOpened, startSession, unlocked]);

  return {
    level,
    unlocked,
  };
}
