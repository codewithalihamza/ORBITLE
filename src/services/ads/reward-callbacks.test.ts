/// <reference types="node" />

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createDefaultLevel, createGameState } from '@/game/engine/session';

import {
  applyBonusCoinReward,
  decideRewardedCallback,
  REWARDED_BONUS_COINS,
  REWARDED_EXTRA_MOVES,
} from './reward-callbacks';

function failedAttempt(): {
  levelId: string;
  gameState: ReturnType<typeof createGameState>;
  claimed: Partial<Record<'extra_moves' | 'bonus_coins', boolean>>;
} {
  const gameState = {
    ...createGameState(createDefaultLevel({ id: '3', moveLimit: 8, seed: 9 })),
    status: 'failed' as const,
    movesRemaining: 0,
  };
  return {
    levelId: '3',
    gameState,
    claimed: {},
  };
}

describe('ad reward callbacks', () => {
  it('grants extra moves only after a successful earned-reward callback', () => {
    const granted = decideRewardedCallback({
      kind: 'extra_moves',
      attempt: failedAttempt(),
      adResult: { ok: true, kind: 'extra_moves' },
    });
    assert.equal(granted.grant, true);
    if (!granted.grant) {
      return;
    }
    assert.equal(granted.revivedState?.status, 'playing');
    assert.equal(granted.revivedState?.movesRemaining, REWARDED_EXTRA_MOVES);
  });

  it('does not grant a reward when the ad is dismissed or unavailable', () => {
    const dismissed = decideRewardedCallback({
      kind: 'bonus_coins',
      attempt: failedAttempt(),
      adResult: { ok: false, reason: 'dismissed' },
    });
    assert.equal(dismissed.grant, false);
    if (dismissed.grant) {
      return;
    }
    assert.equal(dismissed.reason, 'dismissed');

    const unavailable = decideRewardedCallback({
      kind: 'bonus_coins',
      attempt: failedAttempt(),
      adResult: { ok: false, reason: 'unavailable' },
    });
    assert.equal(unavailable.grant, false);
  });

  it('blocks a second claim of the same reward on one failed attempt', () => {
    const attempt = failedAttempt();
    attempt.claimed.bonus_coins = true;
    const second = decideRewardedCallback({
      kind: 'bonus_coins',
      attempt,
      adResult: { ok: true, kind: 'bonus_coins' },
    });
    assert.equal(second.grant, false);
    if (second.grant) {
      return;
    }
    assert.equal(second.reason, 'already_claimed');
  });

  it('credits bonus coins once and ignores a mismatched callback kind', () => {
    const granted = decideRewardedCallback({
      kind: 'bonus_coins',
      attempt: failedAttempt(),
      adResult: { ok: true, kind: 'bonus_coins' },
    });
    assert.equal(granted.grant, true);
    if (!granted.grant) {
      return;
    }
    assert.equal(granted.coinsAwarded, REWARDED_BONUS_COINS);
    assert.equal(applyBonusCoinReward(100, granted.coinsAwarded), 100 + REWARDED_BONUS_COINS);

    const mismatched = decideRewardedCallback({
      kind: 'bonus_coins',
      attempt: failedAttempt(),
      adResult: { ok: true, kind: 'extra_moves' },
    });
    assert.equal(mismatched.grant, false);
  });
});
