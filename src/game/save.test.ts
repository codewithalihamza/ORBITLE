/// <reference types="node" />

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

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

  it('repairs corrupt saves instead of unlocking the whole campaign', () => {
    const restored = restoreProgressSnapshot({
      highestUnlocked: 999,
      coins: -40,
      loginStreak: -2,
      unlockedThemeIds: ['classic', 'not-a-theme'],
      selectedThemeId: 'ember',
      starsByLevel: { '1': 3 },
    });

    assert.equal(restored.highestUnlocked, 100);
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
