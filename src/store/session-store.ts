import { create } from 'zustand';

import type { SessionPhase } from '@/game/types';

type SessionState = {
  levelId: string | null;
  phase: SessionPhase;
  focusedRing: number | null;
  isDailyChallenge: boolean;
  startSession: (levelId: string, isDailyChallenge?: boolean) => void;
  setFocusedRing: (ringIndex: number | null) => void;
  endSession: () => void;
};

export const useSessionStore = create<SessionState>((set) => ({
  levelId: null,
  phase: 'idle',
  focusedRing: null,
  isDailyChallenge: false,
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
}));
