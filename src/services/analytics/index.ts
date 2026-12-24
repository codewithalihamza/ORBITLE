import AsyncStorage from '@react-native-async-storage/async-storage';

import { emitAnalyticsEvent } from './provider';
import { isAnalyticsEventName, sanitizeAnalyticsParams, type AnalyticsEventName } from './events';

const ANALYTICS_STORAGE_KEY = 'orbitle.analytics.v1';
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

type AnalyticsMemory = {
  firstOpenAt: number | null;
  lastSessionAt: number | null;
  tutorialStarted: boolean;
  tutorialCompleted: boolean;
  sessionLevelsCompleted: number;
  sessionLevelsFailed: number;
  sessionStartedAt: number | null;
};

const memory: AnalyticsMemory = {
  firstOpenAt: null,
  lastSessionAt: null,
  tutorialStarted: false,
  tutorialCompleted: false,
  sessionLevelsCompleted: 0,
  sessionLevelsFailed: 0,
  sessionStartedAt: null,
};

let hydrated = false;

async function persistMemory(): Promise<void> {
  try {
    await AsyncStorage.setItem(
      ANALYTICS_STORAGE_KEY,
      JSON.stringify({
        firstOpenAt: memory.firstOpenAt,
        lastSessionAt: memory.lastSessionAt,
        tutorialStarted: memory.tutorialStarted,
        tutorialCompleted: memory.tutorialCompleted,
      }),
    );
  } catch {
    // Local analytics flags are best-effort.
  }
}

async function hydrateMemory(): Promise<void> {
  if (hydrated) {
    return;
  }
  hydrated = true;
  try {
    const raw = await AsyncStorage.getItem(ANALYTICS_STORAGE_KEY);
    if (!raw) {
      return;
    }
    const parsed = JSON.parse(raw) as Partial<AnalyticsMemory>;
    memory.firstOpenAt =
      typeof parsed.firstOpenAt === 'number' ? parsed.firstOpenAt : memory.firstOpenAt;
    memory.lastSessionAt =
      typeof parsed.lastSessionAt === 'number' ? parsed.lastSessionAt : memory.lastSessionAt;
    memory.tutorialStarted = parsed.tutorialStarted === true;
    memory.tutorialCompleted = parsed.tutorialCompleted === true;
  } catch {
    // Ignore corrupt analytics metadata.
  }
}

export async function logAnalyticsEvent(
  name: AnalyticsEventName,
  params: Record<string, unknown> = {},
): Promise<void> {
  if (!isAnalyticsEventName(name)) {
    return;
  }
  await emitAnalyticsEvent(name, sanitizeAnalyticsParams(params));
}

export async function startAnalyticsSession(now = Date.now()): Promise<void> {
  await hydrateMemory();

  if (memory.firstOpenAt === null) {
    memory.firstOpenAt = now;
    await logAnalyticsEvent('first_open', { source: 'app_launch' });
  }

  const timedOut =
    memory.lastSessionAt === null || now - memory.lastSessionAt >= SESSION_TIMEOUT_MS;
  memory.lastSessionAt = now;

  if (timedOut) {
    memory.sessionStartedAt = now;
    memory.sessionLevelsCompleted = 0;
    memory.sessionLevelsFailed = 0;
    const daysSinceFirstOpen =
      memory.firstOpenAt === null
        ? 0
        : Math.max(0, Math.floor((now - memory.firstOpenAt) / 86_400_000));
    await logAnalyticsEvent('session_started', {
      days_since_first_open: daysSinceFirstOpen,
    });
  }

  await persistMemory();
}

export async function markAnalyticsBackground(now = Date.now()): Promise<void> {
  memory.lastSessionAt = now;
  await persistMemory();
}

export async function trackTutorialStarted(
  source: 'how_to_play' | 'first_level' = 'how_to_play',
): Promise<void> {
  await hydrateMemory();
  if (memory.tutorialStarted) {
    return;
  }
  memory.tutorialStarted = true;
  await persistMemory();
  await logAnalyticsEvent('tutorial_started', { source });
}

export async function trackTutorialCompleted(): Promise<void> {
  await hydrateMemory();
  if (memory.tutorialCompleted) {
    return;
  }
  memory.tutorialCompleted = true;
  memory.tutorialStarted = true;
  await persistMemory();
  await logAnalyticsEvent('tutorial_completed', { source: 'how_to_play' });
}

export async function trackLevelStarted(input: {
  levelId: string;
  isDailyChallenge: boolean;
  resumed: boolean;
}): Promise<void> {
  if (input.levelId === '1') {
    await trackTutorialStarted('first_level');
  }
  await logAnalyticsEvent('level_started', {
    level_id: input.levelId,
    daily: input.isDailyChallenge,
    resumed: input.resumed,
  });
}

export async function trackLevelCompleted(input: {
  levelId: string;
  stars: number;
  isDailyChallenge: boolean;
}): Promise<void> {
  memory.sessionLevelsCompleted += 1;
  if (input.levelId === '1') {
    await trackTutorialCompleted();
  }
  await logAnalyticsEvent('level_completed', {
    level_id: input.levelId,
    stars: input.stars,
    daily: input.isDailyChallenge,
    session_levels_completed: memory.sessionLevelsCompleted,
  });
}

export async function trackLevelFailed(input: {
  levelId: string;
  isDailyChallenge: boolean;
}): Promise<void> {
  memory.sessionLevelsFailed += 1;
  await logAnalyticsEvent('level_failed', {
    level_id: input.levelId,
    daily: input.isDailyChallenge,
    session_levels_failed: memory.sessionLevelsFailed,
  });
}

export async function trackRewardedAdOffered(kind: string): Promise<void> {
  await logAnalyticsEvent('rewarded_ad_offered', { kind });
}

export async function trackRewardedAdCompleted(kind: string): Promise<void> {
  await logAnalyticsEvent('rewarded_ad_completed', { kind });
}

export function getSessionLevelCounts(): {
  completed: number;
  failed: number;
} {
  return {
    completed: memory.sessionLevelsCompleted,
    failed: memory.sessionLevelsFailed,
  };
}

export { ANALYTICS_EVENTS, sanitizeAnalyticsParams } from './events';
export type { AnalyticsEventName } from './events';
