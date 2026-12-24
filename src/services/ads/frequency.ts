const LEVELS_PER_INTERSTITIAL = 4;
const MIN_INTERSTITIAL_GAP_MS = 6 * 60 * 1000;
const MIN_MS_AFTER_LAUNCH = 90 * 1000;

let appLaunchedAt = Date.now();
let levelsCompletedSinceInterstitial = 0;
let lastInterstitialAt = 0;

export function markAppLaunchForAds(): void {
  appLaunchedAt = Date.now();
}

export function recordLevelCompletedForAds(): void {
  levelsCompletedSinceInterstitial += 1;
}

export function canShowInterstitialNow(): { allowed: boolean; reason?: string } {
  const sinceLaunch = Date.now() - appLaunchedAt;
  if (sinceLaunch < MIN_MS_AFTER_LAUNCH) {
    return { allowed: false, reason: 'launch_cooldown' };
  }
  if (levelsCompletedSinceInterstitial < LEVELS_PER_INTERSTITIAL) {
    return { allowed: false, reason: 'level_threshold' };
  }
  if (Date.now() - lastInterstitialAt < MIN_INTERSTITIAL_GAP_MS) {
    return { allowed: false, reason: 'time_cooldown' };
  }
  return { allowed: true };
}

export function markInterstitialShown(): void {
  levelsCompletedSinceInterstitial = 0;
  lastInterstitialAt = Date.now();
}
