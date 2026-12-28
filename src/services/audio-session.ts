import { setAudioModeAsync } from 'expo-audio';

let setup: Promise<void> | null = null;
let active = true;

export function setAudioActive(value: boolean): void {
  active = value;
}

export function isAudioActive(): boolean {
  return active;
}

export function ensureAudioSession(): Promise<void> {
  setup ??= setAudioModeAsync({
    playsInSilentMode: false,
    shouldPlayInBackground: false,
    interruptionMode: 'mixWithOthers',
  }).catch(() => {
    setup = null;
  });
  return setup;
}
