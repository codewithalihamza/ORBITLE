import { creditCoins } from '@/game/economy';
import { reviveFailedAttempt } from '@/game/engine/session';
import type { GameState } from '@/game/types';
import admobConfig from '@/config/admob.json';

import type { RewardedOfferKind, ShowRewardedResult } from './types';

export const REWARDED_BONUS_COINS = admobConfig.reward.amount;
export const REWARDED_EXTRA_MOVES = admobConfig.extraMoves;

export type FailedRewardAttempt = {
  levelId: string;
  gameState: GameState;
  claimed: Partial<Record<RewardedOfferKind, boolean>>;
};

export type RewardCallbackFailureReason =
  'unavailable' | 'not_ready' | 'no_fill' | 'already_claimed' | 'error' | 'dismissed';

export type RewardCallbackDecision =
  | { grant: false; reason: RewardCallbackFailureReason }
  | {
      grant: true;
      kind: RewardedOfferKind;
      coinsAwarded: number;
      revivedState: GameState | null;
    };

export function decideRewardedCallback(input: {
  kind: RewardedOfferKind;
  attempt: FailedRewardAttempt | null;
  adResult: ShowRewardedResult;
}): RewardCallbackDecision {
  if (!input.attempt) {
    return { grant: false, reason: 'unavailable' };
  }
  if (input.attempt.claimed[input.kind]) {
    return { grant: false, reason: 'already_claimed' };
  }
  if (!input.adResult.ok) {
    return { grant: false, reason: input.adResult.reason };
  }
  if (input.adResult.kind !== input.kind) {
    return { grant: false, reason: 'error' };
  }

  if (input.kind === 'extra_moves') {
    return {
      grant: true,
      kind: input.kind,
      coinsAwarded: 0,
      revivedState: reviveFailedAttempt(input.attempt.gameState, REWARDED_EXTRA_MOVES),
    };
  }

  return {
    grant: true,
    kind: input.kind,
    coinsAwarded: REWARDED_BONUS_COINS,
    revivedState: null,
  };
}

export function applyBonusCoinReward(balance: number, coinsAwarded: number): number {
  const credited = creditCoins(balance, coinsAwarded);
  return credited.ok ? credited.coins : balance;
}
