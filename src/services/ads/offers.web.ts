import type { RewardedOfferKind, ShowRewardedResult } from './types';

export async function requestRewardedOffer(_kind: RewardedOfferKind): Promise<ShowRewardedResult> {
  return { ok: false, reason: 'unavailable' };
}
