# ORBITLE release checklist

## AdMob and development builds

ORBITLE uses `react-native-google-mobile-ads`, which requires a **development build** or store build. **Expo Go cannot load ads.**

1. Install dependencies: `npm install`
2. Copy `env.example` to `.env.local` (optional overrides).
3. Create a dev client:
   - `npx @expo/agent-cli dev --android --plan` (or `--ios`)
   - Run the printed `eas build` / local prebuild steps if native folders are missing.
4. Start Metro for the dev client: `npx @expo/agent-cli dev --android`

### Environment variables

| Variable                                 | Purpose                                                         |
| ---------------------------------------- | --------------------------------------------------------------- |
| `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID`       | Native Android AdMob app ID for the config plugin.              |
| `EXPO_PUBLIC_ADMOB_IOS_APP_ID`           | Native iOS AdMob app ID for the config plugin.                  |
| `EXPO_PUBLIC_ADMOB_UNIT_MODE`            | `test` (default) or `production`.                               |
| `EXPO_PUBLIC_ADMOB_REWARDED_UNIT_ID`     | Production rewarded unit (used only when mode is `production`). |
| `EXPO_PUBLIC_ADMOB_INTERSTITIAL_UNIT_ID` | Production interstitial unit.                                   |
| `EXPO_PUBLIC_ADMOB_BANNER_UNIT_ID`       | Reserved for future banners (not shown on the play board).      |

When variables are unset, `app.config.ts` falls back to **Google’s published test app IDs** and the app uses **Google test ad units** in JavaScript whenever `EXPO_PUBLIC_ADMOB_UNIT_MODE` is not `production`.

**Never** set `EXPO_PUBLIC_ADMOB_UNIT_MODE=production` or production unit IDs in day-to-day development or QA.

### Test procedure (rewarded + interstitial)

1. Confirm `EXPO_PUBLIC_ADMOB_UNIT_MODE` is `test` (or unset).
2. Install the **development build** on a device or emulator.
3. Fail a level deliberately:
   - Tap **Watch ad · +5 moves** — complete the test video; verify the board resumes with extra moves and the reward cannot be claimed twice on the same attempt.
   - Tap **Watch ad · +25 coins** — complete the test video; verify coins increase once per attempt.
4. Complete several levels in a row; after the configured threshold, leaving the complete screen may show a test interstitial (never on the play board).
5. With airplane mode or ad blockers, verify buttons disable gracefully and **Try again** still works.

### Production AdMob setup

1. Create Android and iOS apps in [AdMob](https://admob.google.com/).
2. Create ad units: **Rewarded**, **Interstitial** (banner optional later).
3. Configure **UMP / consent** in AdMob and link the privacy policy URL required in your store listings.
4. Set CI / EAS secrets (not committed to git):
   - `EXPO_PUBLIC_ADMOB_ANDROID_APP_ID` / `EXPO_PUBLIC_ADMOB_IOS_APP_ID`
   - `EXPO_PUBLIC_ADMOB_UNIT_MODE=production`
   - Production unit IDs for rewarded and interstitial
5. Rebuild native binaries (`eas build`); OTA updates alone cannot change native app IDs.
6. Before release, run one build with test IDs on internal track, then switch secrets to production for the store build.

### Analytics and policy notes

- Ad events are logged in development via `[ads] …` console lines (`src/services/ads/analytics.ts`). Wire this to your analytics provider before production if required.
- Rewards are granted only after `EARNED_REWARD` from the SDK.
- Interstitials are rate-limited (`src/services/ads/frequency.ts`) and are not shown immediately after launch or during active play.

### Privacy

- Consent is collected with the Google UMP flow (`AdsConsent.gatherConsent`) before `mobileAds().initialize()`.
- Offer a privacy options entry point in Settings if you enable `privacyOptionsRequirementStatus` in AdMob (future UI hook).
