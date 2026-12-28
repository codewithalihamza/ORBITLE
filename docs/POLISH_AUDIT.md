# ORBITLE polish audit — 28 December 2026

## Architecture and scope

The existing app uses Expo SDK 58, Expo Router routes under `src/app`, Skia board rendering, Gesture Handler 3, Reanimated 4, Zustand, AsyncStorage, expo-audio and expo-haptics. The pure engine already covers diagonal adjacency, backtracking, scoring, gravity, refill, locks, special orbs and playable-board repair. The campaign contains 100 seeded levels. Existing ORBITLE artwork, fonts, theme tokens and original procedural WAV assets were retained. No dependencies, backend or ad integrations were added.

## Prioritized implementation checklist

- [x] Audit engine, stores, routes, presentation components, audio, assets and build configuration.
- [x] Make move acceptance lock input immediately; wait for animation completion before result navigation.
- [x] Save the result before the celebration delay, keeping first-clear rewards idempotent.
- [x] Cancel interrupted and paused gestures; reject callbacks belonging to an old board.
- [x] Sample real finger segments for fast swipes, while rejecting corner grazes.
- [x] Keep board geometry stable when contextual feedback appears.
- [x] Use an 80% orb-to-cell diameter, animated selection, shape markers, and selected-only blur.
- [x] Sequence popping before falling/refill, remove the fixed resolution timer, and cap bursts at 48 particles.
- [x] Add floating score/combo feedback, animated objective bars and low-move emphasis.
- [x] Improve completion heading, sequential stars, result navigation and failure objective progress.
- [x] Add a scrollable native pause modal with settings/home, focus-aware cancellation and Android back handling.
- [x] Add a skippable practice chain and persisted tutorial status; expose instructions in Settings.
- [x] Virtualize level tiles, highlight the current level, and position the list near it using deterministic, font-scaled row dimensions.
- [x] Separate music/effects preferences, add persisted volume controls, preload effects and limit overlap/haptics.
- [x] Centralize audio session configuration and foreground/background handling; release players at root teardown.
- [x] Validate persisted preferences, board structure, orb IDs and objective data; recover from invalid JSON.
- [x] Move booster inventory consumption into the accepted store action rather than UI handlers.
- [x] Add regression tests for malformed saves, preferences, responsive geometry and fast/reverse finger paths.
- [ ] Complete native Android smoke and physical-device release acceptance.

## Important fixes

Previously, result navigation could unmount the board before its final animation. A fixed 240 ms input timer also differed from the visual lifecycle. The store now locks on acceptance, the Reanimated completion unlocks the matching board, and result navigation waits. Paused/interrupted gestures no longer clear a chain or spend a move. Contextual selection text now occupies a fixed slot so it cannot resize the board under a moving finger.

Music previously depended on the sound-effects toggle and ran only during gameplay. The two switches are now independent, the existing cosmic loop also plays on menu routes, and settings update active volumes. Audio is silenced on backgrounding and pending playback requests are invalidated. No new music was generated.

Corrupt saves could contain malformed rows, duplicate IDs, bad objectives or invalid preferences. Restoration now checks these structures before cloning them and reconstructs level definitions from the trusted catalog. Invalid selection data is discarded. Replays show the current attempt's stars while retaining the best rating in progress.

## Performance work and evidence

- Finger coordinates and connection paths remain on shared values; JavaScript receives newly hit cells rather than every pointer frame.
- Invalid selections preserve the existing board reference, avoiding unnecessary sprite transitions.
- Unselected orbs no longer allocate blur effects.
- Popping and settling use UI-thread completion callbacks, rather than a fixed JavaScript timeout.
- Level selection uses a windowed `FlatList` instead of mounting every level tile.
- Practice-chain state changes only when a new tutorial cell is entered.
- Browser inspection captured 24,129,220 bytes of JavaScript heap, 458 DOM nodes, 1.678 s aggregate script time and 2.169 s aggregate task time in one short result/replay session. These are exploratory browser measurements, not an Android benchmark or a before/after comparison. No device FPS or battery claim is made.

## Validation

- Unit suite: 70 passing tests, zero failures.
- TypeScript: Expo agent typecheck passed.
- ESLint: direct uncached inspection of 143 source files reported zero errors and zero warnings; `npx @expo/agent-cli lint --no-cache` also passed.
- Web: production export succeeded; screenshots inspected at 320 × 640 and 390 × 844, with an additional 430 × 932 capture. The small board fit without document scrolling. A seeded level-100 profile opened the map with level 100 visible, without JavaScript exceptions.
- Browser interactions: cancelled chain, fast swipe with backtracking, score/move updates, pause/settings/return, volume persistence, win, replay reset, first-clear reward, replay without duplicate coins, competing next/replay taps, and a seeded out-of-moves fixture followed by retry checked without JavaScript exceptions.
- Expo diagnostics: 19/20 passed. The React Native Directory metadata check received an unexpected server response.
- Android smoke: first attempt failed because `ANDROID_HOME` was absent. Retried using the installed SDK path; the CLI generated the CNG native project and started its development build. A Gradle thread snapshot showed a dependency download waiting on network reads. After approximately 16 minutes, the retry was stopped using `agent-cli dev:stop`; the smoke gate did not reach app launch. Native runtime acceptance remains pending until the build and smoke gate succeed. Generated package-script changes were restored; no native files were hand-edited.
- The Expo skill installation was attempted with authorization; the Codex plugin lookup timed out. SDK 58 local docs were used.

## Changed files

Routes: `_layout`, home, levels, play, complete, failed, settings and how-to-play under `src/app`.

New components: `chain-tutorial`, `move-feedback`, `objective-meter`, `puzzle-board/orb-burst` and `ui/volume-control`. Existing level tiles, puzzle board, sprite transitions, orb renderer, buttons, music toggle and star row were updated.

Logic and state: `game/engine/grid-layout.ts`, `game/engine/session.ts`, `game/save.ts`, `game/save.test.ts`, `game/settings.ts`, `game/hooks/use-gameplay-audio.ts`, and the puzzle/progress/settings stores.

Infrastructure: `services/audio-session.ts`, `services/feedback.ts`, `services/music.ts`, `services/storage.ts`, `hooks/use-replace-once.ts`, and `.prettierrc` for Windows-compatible line-ending checks.

## Remaining release work

Run the native smoke gate and the checklist in `RELEASE_CHECKLIST.md`. Verify real Android touch latency, audio focus/headphone interruptions, safe areas/navigation bars, background/foreground transitions, offline cold starts, force-close restoration, low-memory devices and extended-session frame times. Check iOS separately. Browser audio controls and asset loading were checked, but subjective audio quality and native haptics require a device. Campaign difficulty still needs human playtesting; unit tests do not establish that all 100 levels feel balanced.

The original music loop is reused for menus and gameplay. Existing ad code remains in the repository; this change adds no advertising. Privacy Policy is omitted because no validated policy URL was provided. The app should not be described as release-certified until native testing is complete.

## Run

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:PATH = "$env:ANDROID_HOME\platform-tools;$env:PATH"
npx @expo/agent-cli dev --android
```

Use `npx @expo/agent-cli dev --web` for browser development. Expo Go cannot run the existing native dependencies; use a development build. For cloud builds, use `npx eas-cli@latest build --platform android --profile development` with the project's configured account.
