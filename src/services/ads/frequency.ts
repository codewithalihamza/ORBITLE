const MIN_INTERSTITIAL_GAP_MS = 60 * 1000;
let lastInterstitialAt = 0;

export function canShowInterstitialNow(): { allowed: boolean; reason?: string } {
  if (Date.now() - lastInterstitialAt < MIN_INTERSTITIAL_GAP_MS) {
    return { allowed: false, reason: 'time_cooldown' };
  }
  return { allowed: true };
}

export function markInterstitialShown(): void {
  lastInterstitialAt = Date.now();
}
