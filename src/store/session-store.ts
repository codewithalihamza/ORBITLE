import { create } from 'zustand';

import type { GameState, Level, SessionPhase } from '@/game/types';
import type { RewardedOfferKind } from '@/services/ads/types';

export type FailedAttempt = {
  id: string;
  levelId: string;
  gameState: GameState;
  claimed: Partial<Record<RewardedOfferKind, boolean>>;
};

export type PendingContinue = {
  levelId: string;
  level: Level;
  gameState: GameState;
};

type SessionState = {
  levelId: string | null;
  phase: SessionPhase;
  focusedRing: number | null;
  isDailyChallenge: boolean;
  failedAttempt: FailedAttempt | null;
  pendingContinue: PendingContinue | null;
  startSession: (levelId: string, isDailyChallenge?: boolean) => void;
  setFocusedRing: (ringIndex: number | null) => void;
  endSession: () => void;
  captureFailedAttempt: (input: { levelId: string; gameState: GameState }) => void;
  clearFailedAttempt: () => void;
  canClaimFailedReward: (kind: RewardedOfferKind) => boolean;
  markFailedRewardClaimed: (kind: RewardedOfferKind) => boolean;
  setPendingContinue: (payload: PendingContinue) => void;
  consumePendingContinue: () => PendingContinue | null;
};

export const useSessionStore = create<SessionState>((set, get) => ({
  levelId: null,
  phase: 'idle',
  focusedRing: null,
  isDailyChallenge: false,
  failedAttempt: null,
  pendingContinue: null,
  startSession: (levelId, isDailyChallenge = false) =>
    set({
      levelId,
      phase: 'ready',
      focusedRing: null,
      isDailyChallenge,
    }),
  setFocusedRing: (ringIndex) => set({ focusedRing: ringIndex }),
  endSession: () =>
    set({
      levelId: null,
      phase: 'idle',
      focusedRing: null,
      isDailyChallenge: false,
    }),
  captureFailedAttempt: ({ levelId, gameState }) =>
    set({
      failedAttempt: {
        id: `${levelId}:${Date.now()}`,
        levelId,
        gameState,
        claimed: {},
      },
    }),
  clearFailedAttempt: () => set({ failedAttempt: null }),
  canClaimFailedReward: (kind) => {
    const attempt = get().failedAttempt;
    if (!attempt) {
      return false;
    }
    return !attempt.claimed[kind];
  },
  markFailedRewardClaimed: (kind) => {
    const attempt = get().failedAttempt;
    if (!attempt || attempt.claimed[kind]) {
      return false;
    }
    set({
      failedAttempt: {
        ...attempt,
        claimed: { ...attempt.claimed, [kind]: true },
      },
    });
    return true;
  },
  setPendingContinue: (payload) => set({ pendingContinue: payload }),
  consumePendingContinue: () => {
    const current = get().pendingContinue;
    if (!current) {
      return null;
    }
    set({ pendingContinue: null });
    return current;
  },
}));
