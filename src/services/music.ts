import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

import { ensureAudioSession, isAudioActive } from './audio-session';
import { useSettingsStore } from '@/store/settings-store';

const BGM_SOURCE = require('../../assets/audio/bgm-loop.wav');

let musicPlayer: AudioPlayer | null = null;
let gameplayDepth = 0;
let syncVersion = 0;
let playbackWanted = false;
let recovery: ReturnType<typeof setInterval> | undefined;

function recoverPlayback() {
  const p = musicPlayer;
  if (!p || !playbackWanted || !shouldPlayMusic(false) || !p.isLoaded || p.playing) return;
  const version = syncVersion;
  const resume = () => {
    if (
      version === syncVersion &&
      p === musicPlayer &&
      playbackWanted &&
      shouldPlayMusic(false) &&
      !p.playing
    )
      p.play();
  };
  try {
    if (p.duration > 0 && p.currentTime >= p.duration - 0.05)
      void p
        .seekTo(0)
        .then(resume)
        .catch(() => {});
    else resume();
  } catch {
    /* Retry after audio focus returns. */
  }
}

function getPlayer(): AudioPlayer | null {
  if (musicPlayer) {
    return musicPlayer;
  }
  try {
    const player = createAudioPlayer(BGM_SOURCE, {
      keepAudioSessionActive: true,
      updateInterval: 1000,
    });
    player.loop = true;
    player.volume = 0.38;
    musicPlayer = player;
    player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish && !status.playing && player === musicPlayer) recoverPlayback();
    });
    recovery = setInterval(recoverPlayback, 2000);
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
  playbackWanted = shouldPlayMusic(paused);
  if (!playbackWanted) {
    musicPlayer?.pause();
    return;
  }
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
  playbackWanted = false;
  clearInterval(recovery);
  recovery = undefined;
  musicPlayer?.remove();
  musicPlayer = null;
}
