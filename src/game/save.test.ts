/// <reference types="node" />

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { clampVolume, DEFAULT_SETTINGS, restoreSettings } from './settings';
import { cellCenter, createGridLayout, pointToCell, traceGridSegment } from './engine/grid-layout';
import { STARTING_COINS } from './economy';
import { createDefaultLevel, createGameState } from './engine/session';
import { completeLevel, createInitialProgress } from './progression';
import {
  restoreAttemptSnapshot,
  restoreProgressSnapshot,
  serializeAttemptSnapshot,
  serializeProgressSnapshot,
} from './save';

describe('save and restore', () => {
  it('round-trips campaign progress, coins, and daily flags', () => {
    const start = createInitialProgress(STARTING_COINS);
    const cleared = completeLevel(start, { levelId: '1', stars: 2, score: 240 });
    const snapshot = serializeProgressSnapshot({
      ...cleared.progress,
      lastSeenAt: 1_700_000_000_000,
      lastLoginClaimDate: '2026-12-24',
      loginStreak: 3,
      lastPuzzleClaimDate: '2026-12-24',
      lastPuzzleCompleteDate: '2026-12-24',
      lastPlayedLevelId: '2',
    });

    const restored = restoreProgressSnapshot(JSON.parse(JSON.stringify(snapshot)));
    assert.equal(restored.highestUnlocked, 2);
    assert.equal(restored.coins, STARTING_COINS + cleared.coinsAwarded);
    assert.equal(restored.starsByLevel['1'], 2);
    assert.equal(restored.scoresByLevel['1'], 240);
    assert.equal(restored.lastPlayedLevelId, '2');
    assert.equal(restored.loginStreak, 3);
    assert.equal(restored.lastPuzzleClaimDate, '2026-12-24');
  });

  it('opens Eclipse Reach for players who cleared the original campaign', () => {
    assert.equal(
      restoreProgressSnapshot({ highestUnlocked: 100, starsByLevel: { '100': 2 } }).highestUnlocked,
      101,
    );
    assert.equal(restoreProgressSnapshot({ highestUnlocked: 100 }).highestUnlocked, 100);
  });
  it('repairs corrupt saves instead of unlocking the whole campaign', () => {
    const restored = restoreProgressSnapshot({
      highestUnlocked: 999,
      coins: -40,
      loginStreak: -2,
      unlockedThemeIds: ['classic', 'not-a-theme'],
      selectedThemeId: 'ember',
      starsByLevel: { '1': 3 },
    });

    assert.equal(restored.highestUnlocked, 150);
    assert.equal(restored.coins, 0);
    assert.equal(restored.loginStreak, 0);
    assert.deepEqual(restored.unlockedThemeIds, ['classic']);
    assert.equal(restored.selectedThemeId, 'classic');
    assert.equal(restored.completedLevelIds.includes('1'), true);
  });

  it('restores an in-progress board after a force close', () => {
    const level = createDefaultLevel({ id: '4', seed: 12, rows: 5, cols: 5 });
    const gameState = createGameState(level);
    const snapshot = serializeAttemptSnapshot({
      levelId: '4',
      isDailyChallenge: false,
      gameState,
    });
    assert.ok(snapshot);

    const restored = restoreAttemptSnapshot(JSON.parse(JSON.stringify(snapshot)));
    assert.ok(restored);
    assert.equal(restored?.levelId, '4');
    assert.equal(restored?.gameState.movesRemaining, gameState.movesRemaining);
    assert.equal(
      restored?.gameState.board.cells[0]?.[0]?.orb?.color,
      gameState.board.cells[0]?.[0]?.orb?.color,
    );
    assert.equal(restored?.gameState.selectedConnection.cells.length, 0);
  });

  it('drops completed or mismatched attempts instead of restoring them', () => {
    const level = createDefaultLevel({ id: '4', seed: 12, rows: 5, cols: 5 });
    const completed = { ...createGameState(level), status: 'completed' as const };
    assert.equal(
      serializeAttemptSnapshot({
        levelId: '4',
        isDailyChallenge: false,
        gameState: completed,
      }),
      null,
    );
    assert.equal(
      restoreAttemptSnapshot({
        levelId: '5',
        isDailyChallenge: false,
        gameState: createGameState(level),
      }),
      null,
    );
  });
});

describe('settings recovery', () => {
  it('rejects incorrect types and preserves independent audio switches', () => {
    assert.deepEqual(restoreSettings(null), DEFAULT_SETTINGS);
    const settings = restoreSettings({
      musicEnabled: true,
      soundEnabled: false,
      reducedMotion: 'yes',
      musicVolume: 9,
      soundVolume: -2,
      tutorialCompleted: true,
      setSoundEnabled: 'corrupt',
    });
    assert.equal(settings.musicEnabled, true);
    assert.equal(settings.soundEnabled, false);
    assert.equal(settings.reducedMotion, false);
    assert.equal(settings.musicVolume, 1);
    assert.equal(settings.soundVolume, 0);
    assert.equal(settings.tutorialCompleted, true);
    assert.equal(clampVolume(NaN), 0);
    assert.equal(
      restoreSettings({ musicVolume: Infinity }).musicVolume,
      DEFAULT_SETTINGS.musicVolume,
    );
  });
});

describe('board layout', () => {
  it('keeps equal cells, positive dimensions and room for selection across mobile sizes', () => {
    for (const size of [1, 180, 280, 360, 400]) {
      for (const [rows, cols] of [
        [5, 7],
        [7, 7],
        [8, 6],
      ] as const) {
        const layout = createGridLayout(size, rows, cols);
        assert.ok(layout.cellSize > 0);
        assert.ok(Math.abs(layout.orbRadius / layout.cellSize - 0.4) < 1e-10);
        assert.ok(layout.orbRadius * 2 * 1.08 < layout.cellSize);
        assert.equal(layout.originX * 2 + layout.gridWidth, size);
        const last = { row: rows - 1, col: cols - 1 };
        const center = cellCenter(layout, last);
        assert.deepEqual(pointToCell(layout, center.x, center.y), last);
        assert.equal(pointToCell(layout, -1, -1), null);
      }
    }
  });
});

describe('malformed saves', () => {
  it('rejects invalid board cells, duplicate orb IDs and bad objectives without throwing', () => {
    const fresh = () => ({
      levelId: '1',
      gameState: createGameState(createDefaultLevel({ id: '1' })),
    });
    const brokenRows = fresh();
    brokenRows.gameState.board.cells[0] = [];
    assert.equal(restoreAttemptSnapshot(brokenRows), null);
    const duplicate = fresh();
    duplicate.gameState.board.cells[0]![1]!.orb = duplicate.gameState.board.cells[0]![0]!.orb;
    assert.equal(restoreAttemptSnapshot(duplicate), null);
    const badObjective = fresh();
    badObjective.gameState.objectives[0]!.target = -1;
    assert.equal(restoreAttemptSnapshot(badObjective), null);
    const badConnection = fresh();
    const saved = JSON.parse(JSON.stringify(badConnection));
    saved.gameState.selectedConnection = { cells: null, color: null };
    assert.deepEqual(restoreAttemptSnapshot(saved)?.gameState.selectedConnection, {
      cells: [],
      color: null,
    });
  });
  it('sanitizes ratings, level IDs, and impossible continuation targets', () => {
    const restored = restoreProgressSnapshot({
      highestUnlocked: 2,
      lastPlayedLevelId: '99',
      starsByLevel: { '1': 400, '2': -1, bad: 2 },
      scoresByLevel: { '1': -5, '2': 13.8 },
      completedLevelIds: ['1', 'bad'],
    });
    assert.deepEqual(restored.starsByLevel, { '1': 3 });
    assert.deepEqual(restored.scoresByLevel, { '2': 13 });
    assert.deepEqual(restored.completedLevelIds, ['1']);
    assert.equal(restored.lastPlayedLevelId, '1');
  });
});

describe('finger segment hit testing', () => {
  it('catches fast horizontal and diagonal swipes in both directions', () => {
    const layout = createGridLayout(350, 7, 7);
    const a = cellCenter(layout, { row: 0, col: 0 });
    const b = cellCenter(layout, { row: 0, col: 6 });
    const c = cellCenter(layout, { row: 6, col: 6 });
    assert.deepEqual(
      traceGridSegment(layout, a.x, a.y, b.x, b.y),
      Array.from({ length: 7 }, (_, col) => ({ row: 0, col })),
    );
    assert.deepEqual(
      traceGridSegment(layout, a.x, a.y, c.x, c.y),
      Array.from({ length: 7 }, (_, n) => ({ row: n, col: n })),
    );
    assert.deepEqual(
      traceGridSegment(layout, b.x, b.y, a.x, a.y),
      Array.from({ length: 7 }, (_, n) => ({ row: 0, col: 6 - n })),
    );
  });
  it('does not select unrelated orbs when the finger grazes cell corners', () => {
    const layout = createGridLayout(350, 7, 7);
    assert.deepEqual(
      traceGridSegment(
        layout,
        layout.originX,
        layout.originY,
        layout.originX + layout.gridWidth,
        layout.originY,
      ),
      [],
    );
    assert.deepEqual(traceGridSegment(layout, -10, -10, -5, -5), []);
  });
});
