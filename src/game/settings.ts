export const DEFAULT_SETTINGS = {
  soundEnabled: true,
  musicEnabled: true,
  hapticsEnabled: true,
  reducedMotion: false,
  tutorialCompleted: false,
  musicVolume: 0.38,
  soundVolume: 0.75,
};

export function clampVolume(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

/** Only accept known preferences; persisted data must never replace store actions. */
export function restoreSettings(saved: unknown): typeof DEFAULT_SETTINGS {
  const result = { ...DEFAULT_SETTINGS };
  if (!saved || typeof saved !== 'object') return result;
  const values = saved as Record<string, unknown>;
  for (const key of [
    'soundEnabled',
    'musicEnabled',
    'hapticsEnabled',
    'reducedMotion',
    'tutorialCompleted',
  ] as const) {
    if (typeof values[key] === 'boolean') result[key] = values[key];
  }
  for (const key of ['musicVolume', 'soundVolume'] as const) {
    if (typeof values[key] === 'number' && Number.isFinite(values[key]))
      result[key] = clampVolume(values[key]);
  }
  return result;
}
