import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

import { useSettingsStore } from '@/store/settings-store';

export type FeedbackCue = 'tap' | 'match' | 'booster' | 'reward' | 'fail' | 'invalid';

const SOUND_SOURCES: Record<Exclude<FeedbackCue, 'invalid'>, number> = {
  tap: require('../../assets/audio/tap.wav'),
  match: require('../../assets/audio/match.wav'),
  booster: require('../../assets/audio/booster.wav'),
  reward: require('../../assets/audio/reward.wav'),
  fail: require('../../assets/audio/fail.wav'),
};

const players = new Map<Exclude<FeedbackCue, 'invalid'>, AudioPlayer>();
let audioReady = false;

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

function playerFor(cue: Exclude<FeedbackCue, 'invalid'>): AudioPlayer | null {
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

async function playSound(cue: FeedbackCue): Promise<void> {
  if (!useSettingsStore.getState().soundEnabled) {
    return;
  }

  const soundCue = cue === 'invalid' ? 'fail' : cue;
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
    if (cue === 'match' || cue === 'reward') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    }
    if (cue === 'fail' || cue === 'invalid') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (cue === 'booster') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      return;
    }
    await Haptics.selectionAsync();
  } catch {
    // Some devices and browsers ignore haptics.
  }
}

export function playFeedback(cue: FeedbackCue): void {
  void playSound(cue);
  void playHaptic(cue);
}
