export const ANALYTICS_EVENTS = [
  'first_open',
  'tutorial_started',
  'tutorial_completed',
  'level_started',
  'level_completed',
  'level_failed',
  'rewarded_ad_offered',
  'rewarded_ad_completed',
  'session_started',
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[number];

export type AnalyticsParams = Record<string, string | number | boolean>;

const BLOCKED_PARAM_KEYS = new Set([
  'email',
  'phone',
  'name',
  'username',
  'user_id',
  'userid',
  'advertising_id',
  'idfa',
  'gaid',
  'android_id',
  'ip',
  'ip_address',
  'latitude',
  'longitude',
  'address',
]);

const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

export function sanitizeAnalyticsParams(params: Record<string, unknown> = {}): AnalyticsParams {
  const sanitized: AnalyticsParams = {};

  for (const [rawKey, rawValue] of Object.entries(params)) {
    const key = rawKey
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .slice(0, 40);
    if (!key || BLOCKED_PARAM_KEYS.has(key)) {
      continue;
    }

    if (typeof rawValue === 'boolean') {
      sanitized[key] = rawValue;
      continue;
    }
    if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
      sanitized[key] = rawValue;
      continue;
    }
    if (typeof rawValue === 'string') {
      const value = rawValue.trim().slice(0, 100);
      if (!value || EMAIL_PATTERN.test(value)) {
        continue;
      }
      sanitized[key] = value;
    }
  }

  return sanitized;
}

export function isAnalyticsEventName(value: string): value is AnalyticsEventName {
  return (ANALYTICS_EVENTS as readonly string[]).includes(value);
}
