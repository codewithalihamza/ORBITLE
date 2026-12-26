# ORBITLE

Android-first 2D casual puzzle game built with Expo and React Native.

The current milestone is the application foundation: navigation, theme, persistence, and a Skia board shell. Puzzle rules are not implemented yet.

## Requirements

- Node.js
- Expo SDK 58
- Android device or emulator for the primary target

## Setup

```bash
npm install
npx expo start
```

Then press `a` for Android.

## Scripts

- `npm start` — Expo dev server
- `npm run android` — open Android
- `npm run typecheck` — TypeScript
- `npm run lint` — ESLint
- `npm run format` — Prettier

## Docs

- [Game design](./GAME_DESIGN.md) and [docs/GAME_DESIGN.md](./docs/GAME_DESIGN.md)
- [Architecture](./ARCHITECTURE.md) and [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)

## Project layout

Routes live in `src/app`. Game code lives under `src/game`, with shared UI in `src/components`, state in `src/store`, and persistence in `src/services`.

## Licence: Ali Hamza
