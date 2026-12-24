# ORBITLE Architecture

ORBITLE is an Expo SDK 58 / React Native app with Expo Router, TypeScript strict mode, Skia rendering, Reanimated motion, Gesture Handler touch, Zustand state, and AsyncStorage persistence.

Gameplay rules are intentionally absent. The current layers exist so a later gameplay pass can plug into a stable shell.

## Runtime stack

| Concern       | Choice                                              |
| ------------- | --------------------------------------------------- |
| App framework | Expo SDK 58, React Native 0.88                      |
| Language      | TypeScript strict                                   |
| Navigation    | Expo Router file routes in `src/app`                |
| Rendering     | `@shopify/react-native-skia`                        |
| Motion        | `react-native-reanimated`                           |
| Touch         | `react-native-gesture-handler` v3 (`usePanGesture`) |
| State         | Zustand                                             |
| Persistence   | AsyncStorage via Zustand `persist`                  |

Expo Router in this project uses the `src/app` directory. That is the SDK 58 `src` layout already configured by the template and by `AGENTS.md`.

## Folder map

```
src/app/                 Expo Router screens and root stack
src/components/ui/       Shared presentational UI
src/components/game/     Board rendering and level widgets
src/game/engine/         Pure board math (layout, hit testing)
src/game/hooks/          Session, hydration, and sizing hooks
src/game/data/           Chapter and level catalog
src/game/types/          Shared game types
src/store/               Zustand stores
src/services/            AsyncStorage adapters
src/theme/               Color, spacing, and type tokens
assets/                  Icons, splash, future fonts and audio
docs/                    Design and architecture notes
public/                  CanvasKit WASM for Skia on web
```

## Navigation

The root layout mounts `GestureHandlerRootView`, a dark navigation theme, and a stack:

- `/` home
- `/levels` chapter map
- `/play/[levelId]` board shell
- `/settings` saved preferences
- `/how-to-play` rules

Screens own layout and navigation. They read stores and hooks. They do not contain puzzle rules.

## State

- `useSettingsStore` persists sound, haptics, and reduced motion.
- `useProgressStore` persists unlocks, stars, and the last opened level.
- `useSessionStore` holds the in-memory board session: current level, phase, and focused ring.

Hydration flags stay out of persisted payloads. The root layout marks stores hydrated through Zustand persist listeners so the home screen does not race AsyncStorage.

## Rendering and input

`OrbitBoardCanvas` draws the core, rings, and decorative orbs with Skia. A pan gesture hit-tests the touched ring and stores the focused index. That is input plumbing, not a rotate rule.

On web, Skia loads through `WithSkiaWeb` and `public/canvaskit.wasm`. `postinstall` runs `setup-skia-web public` because Expo SDK 58 defaults to Metro even when `web.bundler` was previously omitted.

## Engine boundary

`src/game/engine` is pure TypeScript:

- `createBoardLayout` converts canvas size and ring count into radii.
- `ringIndexFromPoint` maps a touch to the nearest ring.

Future gameplay modules should stay in this folder: rotation, snapping, gate checks, and scoring. React components should call those functions rather than encode rules in UI.

## Data

`src/game/data` is the catalog. Level records currently store identity, chapter, ring count, move budget, and par. Authored orb and gate layouts will extend `LevelDefinition` when gameplay lands.

## Tooling

- `npm run typecheck` — `tsc --noEmit`
- `npm run lint` — Expo ESLint with Prettier
- `npm run format` — Prettier write
- Path alias `@/*` maps to `src/*`

## Next gameplay slice

1. Extend level data with orb slots and gates.
2. Add rotate/snap/move-budget functions in `src/game/engine`.
3. Drive Skia orb angles from session state.
4. Award stars and unlock the next level through `useProgressStore`.
