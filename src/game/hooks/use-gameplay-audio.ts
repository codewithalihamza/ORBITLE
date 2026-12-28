import { useEffect } from 'react';
import { enterGameplayMusic, leaveGameplayMusic } from '@/services';

export function useGameplayAudio() {
  useEffect(() => {
    enterGameplayMusic();
    return leaveGameplayMusic;
  }, []);
}
