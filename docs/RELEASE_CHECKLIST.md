# ORBITLE release readiness report

Date: 24 December 2026  
App: ORBITLE 1.0.0  
Target: first Google Play build, with AdMob optional until a later EAS rebuild

## Verdict

**Ready for a first Play Store build without ads**, provided the remaining device-only checks in this report are signed off on a physical Android phone.

The campaign, wallet, daily rewards, save/restore path, and offline play do not depend on AdMob. Ads stay disabled unless `EXPO_PUBLIC_ADS_ENABLED=true` is set for an EAS build.

Critical and high-priority issues found in this pass were fixed before this report:

- AdMob is no longer mandatory. The native plugin, autolinking, consent flow, and rewarded buttons stay off until ads are explicitly enabled.
- Corrupt saves can no longer unlock the whole campaign or restore a negative wallet.
- An in-progress board is persisted and restored after a force close.
- Play waits for saved progress before deciding that a level is locked.
- Gameplay pauses when the app backgrounds.
- The fail screen no longer shows dead ad buttons when ads are unavailable.
- A render error boundary keeps a crash from wiping the session UI.

## What shipped in this QA pass

### Automated tests

Run with `npm test`. Coverage added or confirmed for:

| Area | Result |
| --- | --- |
| Game engine | Pass |
| Connection validation | Pass |
| Scoring | Pass |
| Level progression | Pass |
| Coin economy | Pass |
| Reward calculations | Pass |
| Save and restore | Pass |
| Daily reward restrictions | Pass |
| Ad reward callbacks | Pass |
| Long gameplay session | Pass |
| Analytics privacy sanitizer | Pass |

64 tests passed in the latest local run.

### Ads are optional

Default Play Store / local config:

- `EXPO_PUBLIC_ADS_ENABLED` is unset or `false`
- `react-native-google-mobile-ads` is not applied as a config plugin
- Native autolinking for AdMob is disabled in `react-native.config.js`
- Rewarded and interstitial calls resolve as unavailable
- The fail screen keeps **Try again** and **Level select**

To add ads later with EAS:

1. Create AdMob apps and units.
2. Set EAS secrets:
   - `EXPO_PUBLIC_ADS_ENABLED=true`
   - `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID`
   - `EXPO_PUBLIC_ADMOB_IOS_APP_ID`
   - `EXPO_PUBLIC_ADMOB_UNIT_MODE=production` for the store binary
   - Production rewarded and interstitial unit IDs
3. Rebuild the native app with EAS. An OTA update cannot add the AdMob native module.

Until that rebuild, do not set production ad IDs. The first store build should keep ads off.

### Firebase Analytics

Gameplay now emits these events through `src/services/analytics`:

- `first_open`
- `tutorial_started`
- `tutorial_completed`
- `level_started`
- `level_completed`
- `level_failed`
- `rewarded_ad_offered`
- `rewarded_ad_completed`
- `session_started`

Privacy rules:

- No account, email, phone, advertising ID, precise location, or contact fields
- Event params are limited to level id, stars, daily flag, resume flag, reward kind, and session counters
- Email-like strings and blocked personal keys are dropped before send
- Firebase stays off until `google-services.json` / `GoogleService-Info.plist` are present **and** `EXPO_PUBLIC_FIREBASE_ENABLED=true`

`first_open` is recorded locally on the first launch. When native Firebase is enabled, the SDK also collects the reserved `first_open` event automatically.

## Metric tracking plan

These metrics are available from Firebase Analytics plus Play Console after Firebase is enabled. The app does not build a custom analytics backend.

| Metric | How it is measured |
| --- | --- |
| Daily active users | Firebase `session_started` / automatic `session_start` |
| Levels completed per session | `level_completed.session_levels_completed` |
| Level failure rates | `level_failed` divided by `level_started` |
| Day 1 retention | Firebase retention from first open + return on day 1 |
| Day 7 retention | Firebase retention from first open + return on day 7 |
| Rewarded ad opt-in rate | `rewarded_ad_completed` / `rewarded_ad_offered` |
| Crashes | Play Console Android vitals; in-app error boundary for JS render failures |
| App performance | Play Console Android vitals (slow start, frozen frames, ANRs) |

Rewarded opt-in will stay at zero on the first store build because ads are off. That is expected.

## Scenario results

No Android emulator or USB device was bound to this worktree during the pass. Automated tests, static review, code fixes, and a web playthrough were completed. Device sign-off is still required for the rows marked **Device QA**.

Web playthrough on 24 December 2026:

- Home launched with 240 coins and level 1 open
- Login gift paid +20 once; a second claim was blocked
- Level 1 opened, pause/resume worked, and the in-progress board restored after reload
- How to play, shop, and the fail/retry screen rendered
- Fail screen showed **Try again** with no ad buttons
- Analytics logged `first_open`, `session_started`, `tutorial_started`, and `level_started`

| Scenario | Status | Notes |
| --- | --- | --- |
| Android low-memory devices | Code ready, Device QA | Home decorative orbs are skipped when `Device.totalMemory` is under 3 GB. Confirm on a 2–3 GB phone. |
| Different screen sizes | Web 360×640 pass, Device QA | Board size now reserves HUD space; play header wraps. Pause overlay stayed usable on a 360×640 viewport. Confirm on a physical small phone and a tall phone. |
| Backgrounding and resuming | Code ready, Device QA | Gameplay pauses and music stops when the app leaves the foreground. Resume uses the pause overlay. |
| Internet unavailable | Pass by design | Campaign, shop, daily rewards, and saves are local. Ads are off by default, so offline launch does not wait on AdMob. |
| Ads unavailable | Pass | Fail screen hides rewarded buttons and retry still works. Reward callbacks refuse dismissed, unavailable, and duplicate claims. |
| App force close and restore | Pass in unit tests, Device QA | Progress, coins, daily flags, and an in-progress board serialize and restore. Confirm by killing the app mid-level. |
| Long gameplay sessions | Pass in unit tests | 40-move engine session kept a filled board, rising score, and stable move counts. Device QA should play 20+ minutes and watch memory. |

## Manual Play Store checklist

- [ ] Install a release or internal-track build on a low-memory Android phone
- [ ] Cold start with airplane mode on; confirm home, play, shop, and daily still work
- [ ] Play level 1, background the app, resume, then force-close and reopen the same level
- [ ] Fail a level and confirm **Try again** works with no ad buttons
- [ ] Claim the login gift twice on the same local date; the second claim must be blocked
- [ ] Clear the daily puzzle once; the daily coin reward must not pay twice
- [ ] Rotate through a small screen and a large screen; the board and HUD must stay usable
- [ ] Play for 20+ minutes and confirm the app stays responsive
- [ ] Confirm Play Console shows the package `com.orbitle.game` and a privacy policy URL
- [ ] After the first publish, enable ads only in a new EAS native build

## Firebase enablement, later

1. Create a Firebase project and Android app for `com.orbitle.game`.
2. Download `google-services.json` into the repo root. Do not commit it if the team treats it as secret.
3. Set `EXPO_PUBLIC_FIREBASE_ENABLED=true` in EAS.
4. Rebuild natively. Then confirm DebugView shows the events listed above.
5. In Firebase / Google Analytics, disable advertising ID collection if the console still offers it. The app never sends a custom advertising ID.

## Remaining risks

- Device QA on physical Android hardware is still outstanding.
- Firebase events will not appear in the console until the native Firebase files and flag are added.
- Crash and performance dashboards for the first store build come from Play Console, not an in-app Crashlytics SDK.
- `runtimeVersion` is still unset, so EAS Update targeting is not ready. This does not block a first store binary.

## Commands used

```bash
npm test
npx @expo/agent-cli typecheck
npx @expo/agent-cli lint
```
