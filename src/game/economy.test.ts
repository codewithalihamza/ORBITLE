/// <reference types="node" />

import {
  buy,
  balance,
  lives,
  loseLife,
  HEART_MS,
  spin,
  freshRewards,
  restoreRewards,
} from './rewards';

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  BOOSTERS,
  canUseBooster,
  consumeBooster,
  createEmptyInventory,
  grantBooster,
} from './boosters';
import {
  applyDailyClaim,
  createDailyRewardState,
  evaluateDailyClaim,
  loginRewardForStreak,
  markDailyPuzzleComplete,
  nextLoginStreak,
} from './daily';
import { canAfford, clampCoins, creditCoins, debitCoins, STARTING_COINS } from './economy';
import { completeLevel, createInitialProgress } from './progression';
import { getOrbTheme, isThemeUnlocked, sanitizeUnlockedThemes } from './themes';

describe('coin wallet', () => {
  it('clamps balances so they never go negative', () => {
    assert.equal(clampCoins(-12), 0);
    assert.equal(clampCoins(18.9), 18);
    assert.equal(clampCoins(Number.NaN), 0);
  });

  it('credits and debits without allowing overdrafts or invalid amounts', () => {
    const credited = creditCoins(STARTING_COINS, 40);
    assert.equal(credited.ok, true);
    assert.equal(credited.coins, STARTING_COINS + 40);

    const spent = debitCoins(credited.coins, BOOSTERS.hammer.cost);
    assert.equal(spent.ok, true);
    assert.equal(spent.coins, credited.coins - BOOSTERS.hammer.cost);

    const blocked = debitCoins(20, BOOSTERS.rainbow.cost);
    assert.equal(blocked.ok, false);
    assert.equal(blocked.reason, 'insufficient');
    assert.equal(blocked.coins, 20);

    const invalid = debitCoins(80, -5);
    assert.equal(invalid.ok, false);
    assert.equal(invalid.reason, 'invalidAmount');
    assert.equal(canAfford(79, 80), false);
  });
});

describe('booster inventory', () => {
  it('defines a coin cost and refuses to consume an empty booster', () => {
    assert.equal(BOOSTERS.hammer.cost, 80);
    assert.equal(BOOSTERS.rainbow.cost, 120);
    assert.equal(BOOSTERS.extraMoves.cost, 60);

    const empty = createEmptyInventory();
    assert.equal(canUseBooster(empty, 'hammer'), false);
    assert.equal(consumeBooster(empty, 'hammer').ok, false);

    const stocked = grantBooster(empty, 'extraMoves', 2);
    const used = consumeBooster(stocked, 'extraMoves');
    assert.equal(used.ok, true);
    assert.equal(used.inventory.extraMoves, 1);
  });
});

describe('daily rewards', () => {
  it('pays a streak login reward once per local date', () => {
    const morning = new Date(2026, 11, 24, 9, 0, 0).getTime();
    const first = applyDailyClaim(createDailyRewardState(), 'login', morning);
    assert.equal(first.check.allowed, true);
    assert.equal(first.check.coins, loginRewardForStreak(1));
    assert.equal(first.state.loginStreak, 1);

    const duplicate = applyDailyClaim(first.state, 'login', morning + 60_000);
    assert.equal(duplicate.check.allowed, false);
    assert.equal(duplicate.check.reason, 'alreadyClaimed');
    assert.equal(duplicate.check.coins, 0);
  });

  it('continues a streak on the next day and resets after a gap', () => {
    assert.equal(nextLoginStreak('2026-12-23', 3, '2026-12-24'), 4);
    assert.equal(nextLoginStreak('2026-12-21', 3, '2026-12-24'), 1);
    assert.equal(loginRewardForStreak(7), 80);
    assert.equal(loginRewardForStreak(8), 20);
  });

  it('blocks claims when the device clock moves backwards', () => {
    const claimedAt = new Date(2026, 11, 24, 18, 0, 0).getTime();
    const claimed = applyDailyClaim(createDailyRewardState(), 'login', claimedAt);
    const rolledBack = evaluateDailyClaim(
      claimed.state,
      'login',
      new Date(2026, 11, 23, 18, 0, 0).getTime(),
    );
    assert.equal(rolledBack.allowed, false);
    assert.equal(rolledBack.reason, 'clockRollback');
  });

  it('awards the daily puzzle reward only after that puzzle is cleared', () => {
    const now = new Date(2026, 11, 24, 12, 0, 0).getTime();
    const start = createDailyRewardState();
    const blocked = evaluateDailyClaim(start, 'puzzle', now);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.reason, 'puzzleIncomplete');

    const completed = markDailyPuzzleComplete(start, now);
    const paid = applyDailyClaim(completed, 'puzzle', now);
    assert.equal(paid.check.allowed, true);
    assert.equal(paid.check.coins, 40);

    const again = applyDailyClaim(paid.state, 'puzzle', now + 1_000);
    assert.equal(again.check.reason, 'alreadyClaimed');
  });
});

describe('level rewards and themes', () => {
  it('does not pay first-clear coins twice and keeps the high score', () => {
    const start = createInitialProgress(STARTING_COINS);
    const first = completeLevel(start, { levelId: '1', stars: 2, score: 240 });
    const replay = completeLevel(first.progress, { levelId: '1', stars: 3, score: 180 });
    assert.equal(replay.coinsAwarded, 0);
    assert.equal(replay.progress.coins, first.progress.coins);
    assert.equal(replay.progress.scoresByLevel['1'], 240);
    assert.equal(replay.progress.starsByLevel['1'], 3);
  });

  it('keeps the classic theme unlocked and sanitizes unknown theme ids', () => {
    const unlocked = sanitizeUnlockedThemes(['classic', 'aurora', 'not-a-theme']);
    assert.deepEqual(unlocked, ['classic', 'aurora']);
    assert.equal(isThemeUnlocked(unlocked, 'ember'), false);
    assert.equal(getOrbTheme('missing').id, 'classic');
  });
});

describe('local rewards', () => {
  it('preserves partial heart time, caps recovery, and restores purchases', () => {
    const t = 10000000;
    const r = loseLife(loseLife(freshRewards(), t), t + 1000);
    assert.equal(lives(r, t + HEART_MS - 1), 3);
    assert.equal(lives(restoreRewards(r), t + HEART_MS), 4);
    assert.equal(lives(r, t + HEART_MS * 6), 5);
    const p = { ...createInitialProgress(500), rewards: r };
    const full = buy(p, 'refill', t + 1000)!;
    assert.equal(full.coins, 410);
    assert.equal(buy({ ...p, ...full }, 'refill', t + 1000), null);
  });
  it('spends stars once, preserves ratings and enforces one-time offers', () => {
    const p = { ...createInitialProgress(500), starsByLevel: { '1': 3 }, rewards: freshRewards() };
    const q = { ...p, ...buy(p, 'small')! };
    assert.equal(balance(q), 0);
    assert.equal(q.starsByLevel['1'], 3);
    assert.equal(q.coins, 560);
    assert.equal(buy(q, 'small'), null);
    const intro = { ...q, ...buy(q, 'offer')! };
    assert.equal(intro.boosters.shuffle, 1);
    assert.equal(buy(intro, 'offer'), null);
  });
  it('blocks repeated spins and clock rollback', () => {
    const p = { ...createInitialProgress(0), rewards: freshRewards() };
    const q = { ...p, ...spin(p, new Date(2026, 1, 2), () => 0)! };
    assert.equal(q.coins, 20);
    assert.equal(spin(q, new Date(2026, 1, 2)), null);
    assert.equal(spin(q, new Date(2026, 1, 1)), null);
    assert.ok(spin(q, new Date(2026, 1, 3)));
  });
});
