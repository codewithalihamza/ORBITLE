import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

import { ensureAudioSession, isAudioActive } from './audio-session';
import { useSettingsStore } from '@/store/settings-store';

const BGM_SOURCE = require('../../assets/audio/bgm-loop.wav');

let musicPlayer: AudioPlayer | null = null;
let gameplayDepth = 0;
let syncVersion = 0;

function getPlayer(): AudioPlayer | null {
  if (musicPlayer) {
    return musicPlayer;
  }
  try {
    const player = createAudioPlayer(BGM_SOURCE);
    player.loop = true;
    player.volume = 0.38;
    musicPlayer = player;
    return player;
  } catch {
    return null;
  }
}

function shouldPlayMusic(paused: boolean): boolean {
  const { musicEnabled } = useSettingsStore.getState();
  return musicEnabled && isAudioActive() && !paused;
}

export async function syncGameplayMusic(paused: boolean): Promise<void> {
  const version = ++syncVersion;
  await ensureAudioSession();
  if (version !== syncVersion) return;
  const player = getPlayer();
  if (!player) {
    return;
  }

  player.volume = useSettingsStore.getState().musicVolume * (gameplayDepth > 0 ? 1 : 0.8);
  if (!shouldPlayMusic(paused)) {
    try {
      player.pause();
    } catch {
      // Ignore pause errors on web.
    }
    return;
  }

  try {
    if (!player.playing) {
      player.play();
    }
  } catch {
    // Autoplay policies may block until user interaction.
  }
}

export function enterGameplayMusic(): void {
  gameplayDepth += 1;
  void syncGameplayMusic(false);
}

export function leaveGameplayMusic(): void {
  gameplayDepth = Math.max(0, gameplayDepth - 1);
  if (gameplayDepth === 0) {
    void syncGameplayMusic(false);
  }
}

export function toggleMusicEnabled(): void {
  const next = !useSettingsStore.getState().musicEnabled;
  useSettingsStore.getState().setMusicEnabled(next);
  void syncGameplayMusic(!next);
}

export function releaseMusic(): void {
  syncVersion += 1;
  musicPlayer?.remove();
  musicPlayer = null;
}
