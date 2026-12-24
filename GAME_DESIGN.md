# ORBITLE Game Design

ORBITLE is an Android-first 2D casual puzzle game. Each puzzle is a tiny solar system: a bright core, concentric rings, and colored orbs. The player rotates rings until matching orbs line up with outer gates.

This document describes the intended game. The current codebase is the application foundation only. Ring rotation, move counting, win checks, and star awards are not implemented yet.

## Fantasy

You are tuning a pocket galaxy. The board should feel toy-like, readable, and colorful on a phone held in one hand.

## Core loop

1. Open a level from the map.
2. Read the rings, orb colors, and gates.
3. Swipe a ring to rotate it.
4. Spend a move for each completed rotation.
5. Clear every gate before the move budget hits zero.
6. Earn 1–3 stars from remaining moves versus par.
7. Unlock the next orbit.

## Board

- Portrait playfield.
- 2–5 rings depending on chapter.
- One orb color per ring at the start of a level, with extra orbs added later.
- Outer gates sit at fixed angles and accept one color.
- The core is decorative in the first playable version and can later pull, lock, or swap orbs.

## Controls

- Touch a ring to focus it.
- Drag along the ring to rotate clockwise or counter-clockwise.
- Snap to the nearest slot when the finger lifts.
- UI buttons stay outside the board so thumbs do not cover the puzzle.

## Scoring

- Clear: at least 1 star.
- Under par: 2 stars.
- Well under par with spare moves: 3 stars.
- Failure: retry the same layout. No lives.

## Chapters

| Chapter | Name        | Rings | Intent                            |
| ------- | ----------- | ----- | --------------------------------- |
| 1       | Spark Belt  | 2–3   | Teach focus, swipe, and matching. |
| 2       | Drift Rings | 3–4   | Crossed gates and tighter par.    |
| 3       | Corona Gate | 4–5   | Dense systems and longer plans.   |

The foundation ships a 24-level catalog with names, ring counts, move budgets, and par values. Board layouts for those levels will be authored with gameplay.

## Session rules (planned)

- A level starts with a fixed layout and move budget.
- Undo restores the previous ring state and refunds the move.
- Restart resets the layout and move budget.
- Pause returns to the map without losing unlocked progress.

## Presentation

- Dark space backdrop with cyan, magenta, gold, mint, coral, and violet accents.
- Large type, round buttons, and high contrast for outdoor Android use.
- Short motion on buttons. Reduced motion is a saved setting.
- Sound and haptics toggles are saved now and will drive gameplay feedback later.

## Persistence

Saved on device:

- Sound, haptics, reduced motion
- Highest unlocked level
- Stars per level
- Last opened level

## Out of scope for the foundation

- Ring rotation rules
- Gate matching and win/lose
- Star awards
- Authored orb layouts
- Audio playback
- Monetization, accounts, or online features
