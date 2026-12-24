import { getLevelById } from '@/game/data';
import { createEngineLevelFromDefinition } from '@/game/data/puzzle-config';
import { creditCoins } from '@/game/economy';
import { reviveFailedAttempt } from '@/game/engine/session';
import { useProgressStore, useSessionStore } from '@/store';

import {
  REWARDED_BONUS_COINS,
  rewardedExtraMovesAmount,
  showRewardedAd,
} from './ads-service.native';
import type { RewardedOfferKind, ShowRewardedResult } from './types';

export async function requestRewardedOffer(kind: RewardedOfferKind): Promise<ShowRewardedResult> {
  const attempt = useSessionStore.getState().failedAttempt;
  if (!attempt) {
    return { ok: false, reason: 'unavailable' };
  }
  if (!useSessionStore.getState().canClaimFailedReward(kind)) {
    return { ok: false, reason: 'already_claimed' };
  }

  const result = await showRewardedAd(kind);
  if (!result.ok) {
    return result;
  }

  const granted = useSessionStore.getState().markFailedRewardClaimed(kind);
  if (!granted) {
    return { ok: false, reason: 'already_claimed' };
  }

  if (kind === 'extra_moves') {
    const levelDef = getLevelById(attempt.levelId);
    if (!levelDef) {
      return { ok: false, reason: 'error' };
    }
    const level = createEngineLevelFromDefinition(levelDef);
    const revived = reviveFailedAttempt(attempt.gameState, rewardedExtraMovesAmount());
    useSessionStore.getState().setPendingContinue({
      levelId: attempt.levelId,
      level,
      gameState: revived,
    });
    return result;
  }

  const wallet = creditCoins(useProgressStore.getState().coins, REWARDED_BONUS_COINS);
  if (!wallet.ok) {
    return { ok: false, reason: 'error' };
  }
  useProgressStore.setState({ coins: wallet.coins });
  return result;
}
