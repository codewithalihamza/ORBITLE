export type AdAnalyticsEvent =
  | 'consent_request'
  | 'consent_form_shown'
  | 'consent_ready'
  | 'consent_blocked'
  | 'sdk_initialize'
  | 'sdk_initialize_failed'
  | 'app_open_load'
  | 'app_open_ready'
  | 'app_open_show'
  | 'app_open_closed'
  | 'app_open_error'
  | 'rewarded_load'
  | 'rewarded_ready'
  | 'rewarded_no_fill'
  | 'rewarded_show'
  | 'rewarded_earned'
  | 'rewarded_closed'
  | 'rewarded_error'
  | 'interstitial_load'
  | 'interstitial_ready'
  | 'interstitial_no_fill'
  | 'interstitial_show'
  | 'interstitial_closed'
  | 'interstitial_skipped'
  | 'interstitial_error';

export function logAdEvent(event: AdAnalyticsEvent, payload: Record<string, unknown> = {}): void {
  if (__DEV__) {
    console.info(`[ads] ${event}`, payload);
  }
}
