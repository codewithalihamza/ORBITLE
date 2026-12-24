import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

import { useSettingsStore } from '@/store/settings-store';

const BGM_SOURCE = require('../../assets/audio/bgm-loop.wav');

let musicPlayer: AudioPlayer | null = null;
let audioReady = false;
let gameplayDepth = 0;

async function ensureAudio(): Promise<void> {
  if (audioReady) {
    return;
  }
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'mixWithOthers',
    });
    audioReady = true;
  } catch {
    audioReady = false;
  }
}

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
  const { musicEnabled, soundEnabled } = useSettingsStore.getState();
  return musicEnabled && soundEnabled && gameplayDepth > 0 && !paused;
}

export async function syncGameplayMusic(paused: boolean): Promise<void> {
  await ensureAudio();
  const player = getPlayer();
  if (!player) {
    return;
  }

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
    void syncGameplayMusic(true);
  }
}

export function toggleMusicEnabled(): void {
  const next = !useSettingsStore.getState().musicEnabled;
  useSettingsStore.getState().setMusicEnabled(next);
  void syncGameplayMusic(!next);
}
