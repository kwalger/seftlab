'use client';

// Local, per-browser progress for the anatomy lab (localStorage via ssrSafeLocalStorage).
// Holds real attempts only. The spaced-repetition review (review.ts) reads `stats`.

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ssrSafeLocalStorage } from '@/lib/ssr-safe-storage';
import type { QuizAnswer, QuizMode } from './quiz';
import { scheduleAfter } from './review';

export interface StructureStats {
  seen: number;
  correct: number;
  /** ISO time of the last attempt and of the last miss. */
  lastAt: string;
  lastMissAt: string | null;
  /** Leitner box and next review time (see review.ts). Missing in progress saved before review existed. */
  box?: number;
  dueAt?: string | null;
}

interface AnatomyProgressState {
  mastered: Record<QuizMode, Record<string, string>>;
  stats: Record<string, StructureStats>;
  roundsCompleted: number;
  recordAnswer: (a: QuizAnswer) => void;
  /** Mark ids mastered in a mode; returns the ids that were new. */
  addMastered: (mode: QuizMode, ids: string[]) => string[];
  completeRound: () => void;
}

export const useAnatomyProgress = create<AnatomyProgressState>()(
  persist(
    (set, get) => ({
      mastered: { 'identify-mcq': {}, 'identify-typed': {}, locate: {}, label: {} },
      stats: {},
      roundsCompleted: 0,

      recordAnswer: (a) =>
        set((s) => {
          const prev: StructureStats = s.stats[a.targetId] ?? { seen: 0, correct: 0, lastAt: '', lastMissAt: null };
          const date = new Date();
          const now = date.toISOString();
          return {
            stats: {
              ...s.stats,
              [a.targetId]: {
                seen: prev.seen + 1,
                correct: prev.correct + (a.correct ? 1 : 0),
                lastAt: now,
                lastMissAt: a.correct ? prev.lastMissAt : now,
                ...scheduleAfter(prev, a.correct, date),
              },
            },
          };
        }),

      addMastered: (mode, ids) => {
        const current = get().mastered[mode] ?? {};
        const fresh = ids.filter((id) => !(id in current));
        if (fresh.length) {
          const now = new Date().toISOString();
          set((s) => ({
            mastered: {
              ...s.mastered,
              [mode]: { ...(s.mastered[mode] ?? {}), ...Object.fromEntries(fresh.map((id) => [id, now])) },
            },
          }));
        }
        return fresh;
      },

      completeRound: () => set((s) => ({ roundsCompleted: s.roundsCompleted + 1 })),
    }),
    {
      name: 'seft-anatomy-progress-v1',
      storage: ssrSafeLocalStorage,
      partialize: (s) => ({ mastered: s.mastered, stats: s.stats, roundsCompleted: s.roundsCompleted }),
    }
  )
);
