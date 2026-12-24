import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { enterGameplayMusic, leaveGameplayMusic, syncGameplayMusic } from '@/services';
import { usePuzzleStore, useSettingsStore } from '@/store';

export function useGameplayAudio() {
  const isPaused = usePuzzleStore((state) => state.isPaused);
  const musicEnabled = useSettingsStore((state) => state.musicEnabled);
  const soundEnabled = useSettingsStore((state) => state.soundEnabled);

  useEffect(() => {
    enterGameplayMusic();
    return () => {
      leaveGameplayMusic();
    };
  }, []);

  useEffect(() => {
    void syncGameplayMusic(isPaused);
  }, [isPaused, musicEnabled, soundEnabled]);

  useEffect(() => {
    const handleAppState = (next: AppStateStatus) => {
      if (next !== 'active') {
        usePuzzleStore.getState().setPaused(true);
      }
      const paused = usePuzzleStore.getState().isPaused || next !== 'active';
      void syncGameplayMusic(paused);
    };

    const subscription = AppState.addEventListener('change', handleAppState);
    return () => {
      subscription.remove();
    };
  }, [isPaused]);
}
