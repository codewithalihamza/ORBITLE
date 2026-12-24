import { getLevelById } from '@/game/data';
import { createEngineLevelFromDefinition } from '@/game/data/puzzle-config';
import { useProgressStore, useSessionStore } from '@/store';

import { showRewardedAd } from './ads-service.native';
import { applyBonusCoinReward, decideRewardedCallback } from './reward-callbacks';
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
  const decision = decideRewardedCallback({
    kind,
    attempt,
    adResult: result,
  });
  if (!decision.grant) {
    return { ok: false, reason: decision.reason };
  }

  const granted = useSessionStore.getState().markFailedRewardClaimed(kind);
  if (!granted) {
    return { ok: false, reason: 'already_claimed' };
  }

  if (kind === 'extra_moves') {
    const levelDef = getLevelById(attempt.levelId);
    if (!levelDef || !decision.revivedState) {
      return { ok: false, reason: 'error' };
    }
    const level = createEngineLevelFromDefinition(levelDef);
    useSessionStore.getState().setPendingContinue({
      levelId: attempt.levelId,
      level,
      gameState: decision.revivedState,
    });
    return result;
  }

  useProgressStore.setState({
    coins: applyBonusCoinReward(useProgressStore.getState().coins, decision.coinsAwarded),
  });
  return result;
}
