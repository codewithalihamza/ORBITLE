/// <reference types="node" />

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { STARTING_COINS } from './daily';
import { getLevelById } from './data/levels';
import {
  completeLevel,
  createInitialProgress,
  isLevelCompleted,
  isLevelUnlocked,
  nextPlayableLevelId,
  starsForClear,
} from './progression';

describe('star rating', () => {
  it('awards 1 to 3 stars from remaining moves versus par', () => {
    assert.equal(starsForClear(2, 6), 1);
    assert.equal(starsForClear(6, 6), 2);
    assert.equal(starsForClear(8, 6), 3);
  });
});

describe('level progression', () => {
  it('starts with only the first level unlocked', () => {
    const progress = createInitialProgress(STARTING_COINS);
    assert.equal(isLevelUnlocked(progress, '1'), true);
    assert.equal(isLevelUnlocked(progress, '2'), false);
    assert.equal(progress.coins, STARTING_COINS);
  });

  it('unlocks the next level, stores score, and awards coins on first clear', () => {
    const progress = createInitialProgress(STARTING_COINS);
    const level = getLevelById('1');
    assert.ok(level);
    if (!level) {
      return;
    }

    const first = completeLevel(progress, { levelId: '1', stars: 2, score: 240 });
    assert.equal(first.firstClear, true);
    assert.equal(first.coinsAwarded, level.rewardCoins);
    assert.equal(first.progress.coins, STARTING_COINS + level.rewardCoins);
    assert.equal(first.progress.highestUnlocked, 2);
    assert.equal(first.progress.starsByLevel['1'], 2);
    assert.equal(first.progress.scoresByLevel['1'], 240);
    assert.equal(isLevelCompleted(first.progress, '1'), true);
    assert.equal(isLevelUnlocked(first.progress, '2'), true);
    assert.equal(nextPlayableLevelId('1'), '2');
  });

  it('keeps the best stars and score without paying coins twice', () => {
    const start = createInitialProgress(STARTING_COINS);
    const first = completeLevel(start, { levelId: '1', stars: 1, score: 180 });
    const replay = completeLevel(first.progress, { levelId: '1', stars: 3, score: 420 });

    assert.equal(replay.firstClear, false);
    assert.equal(replay.coinsAwarded, 0);
    assert.equal(replay.progress.coins, first.progress.coins);
    assert.equal(replay.progress.starsByLevel['1'], 3);
    assert.equal(replay.progress.scoresByLevel['1'], 420);
    assert.equal(replay.progress.highestUnlocked, 2);
  });

  it('ignores clears for levels that are still locked', () => {
    const progress = createInitialProgress(STARTING_COINS);
    const result = completeLevel(progress, { levelId: '4', stars: 3, score: 900 });
    assert.equal(result.coinsAwarded, 0);
    assert.equal(result.progress.highestUnlocked, 1);
    assert.equal(isLevelUnlocked(result.progress, '2'), false);
    assert.equal(isLevelCompleted(result.progress, '4'), false);
  });
});
