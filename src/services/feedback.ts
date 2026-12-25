import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

import { useSettingsStore } from '@/store/settings-store';

export type FeedbackCue =
  | 'orbSelect'
  | 'connection'
  | 'moveSuccess'
  | 'combo'
  | 'levelComplete'
  | 'failure'
  | 'tap'
  | 'booster'
  | 'reward'
  | 'invalid';

type SoundCue = Exclude<FeedbackCue, 'invalid'> | 'connection2' | 'connection3' | 'connection4';

const SOUND_SOURCES: Record<SoundCue, number> = {
  orbSelect: require('../../assets/audio/orb-select.wav'),
  connection: require('../../assets/audio/connection.wav'),
  connection2: require('../../assets/audio/connection-2.wav'),
  connection3: require('../../assets/audio/connection-3.wav'),
  connection4: require('../../assets/audio/connection-4.wav'),
  moveSuccess: require('../../assets/audio/move-success.wav'),
  combo: require('../../assets/audio/combo.wav'),
  levelComplete: require('../../assets/audio/level-complete.wav'),
  failure: require('../../assets/audio/failure.wav'),
  tap: require('../../assets/audio/tap.wav'),
  booster: require('../../assets/audio/booster.wav'),
  reward: require('../../assets/audio/reward.wav'),
};

const players = new Map<SoundCue, AudioPlayer>();
let audioReady = false;
let lastConnectionSoundAt = 0;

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

function playerFor(cue: SoundCue): AudioPlayer | null {
  const existing = players.get(cue);
  if (existing) {
    return existing;
  }

  try {
    const player = createAudioPlayer(SOUND_SOURCES[cue]);
    players.set(cue, player);
    return player;
  } catch {
    return null;
  }
}

async function playSound(cue: FeedbackCue, chainLength: number): Promise<void> {
  if (!useSettingsStore.getState().soundEnabled) {
    return;
  }

  if (cue === 'connection') {
    const now = Date.now();
    if (now - lastConnectionSoundAt < 70) {
      return;
    }
    lastConnectionSoundAt = now;
  }

  const soundCue: SoundCue =
    cue === 'invalid'
      ? 'failure'
      : cue === 'connection' && chainLength >= 5
        ? 'connection4'
        : cue === 'connection' && chainLength === 4
          ? 'connection3'
          : cue === 'connection' && chainLength === 3
            ? 'connection2'
            : cue;
  await ensureAudio();
  const player = playerFor(soundCue);
  if (!player) {
    return;
  }

  try {
    await player.seekTo(0);
    player.play();
  } catch {
    // Playback can fail on web autoplay policies; gameplay should continue.
  }
}

async function playHaptic(cue: FeedbackCue): Promise<void> {
  if (!useSettingsStore.getState().hapticsEnabled) {
    return;
  }

  try {
    if (cue === 'moveSuccess' || cue === 'reward' || cue === 'levelComplete') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    }
    if (cue === 'failure' || cue === 'invalid') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (cue === 'booster' || cue === 'combo') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      return;
    }
    if (cue === 'connection') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      return;
    }
    await Haptics.selectionAsync();
  } catch {
    // Some devices and browsers ignore haptics.
  }
}

export function playFeedback(cue: FeedbackCue, chainLength = 0): void {
  void playSound(cue, chainLength);
  void playHaptic(cue);
}
