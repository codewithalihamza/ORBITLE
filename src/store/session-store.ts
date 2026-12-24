import { create } from 'zustand';

import type { SessionPhase } from '@/game/types';

type SessionState = {
  levelId: string | null;
  phase: SessionPhase;
  focusedRing: number | null;
  startSession: (levelId: string) => void;
  setFocusedRing: (ringIndex: number | null) => void;
  endSession: () => void;
};

export const useSessionStore = create<SessionState>((set) => ({
  levelId: null,
  phase: 'idle',
  focusedRing: null,
  startSession: (levelId) =>
    set({
      levelId,
      phase: 'ready',
      focusedRing: null,
    }),
  setFocusedRing: (ringIndex) => set({ focusedRing: ringIndex }),
  endSession: () =>
    set({
      levelId: null,
      phase: 'idle',
      focusedRing: null,
    }),
}));
