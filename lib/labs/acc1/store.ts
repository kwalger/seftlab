'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ssrSafeLocalStorage } from '@/lib/ssr-safe-storage';
import { NATURE_DECK, EQ_CASES, UFUQ, COMPOUND } from './content';
import { buildLedger } from './books';

/** Progress of one graded item (a drill card, a table row, an entry, a form). */
export interface ItemProgress {
  tries: number;
  done: boolean;
  revealed: boolean;
}

export type StageId = 1 | 2 | 3 | 4;

interface Acc1State {
  items: Record<string, ItemProgress>;
  completedAt: string | null;
  xpAwarded: number;
  savedToProfile: boolean;
  attempt: (key: string, correct: boolean) => void;
  reveal: (key: string) => void;
  markCompleted: (xp: number) => void;
  markSaved: () => void;
}

const empty: ItemProgress = { tries: 0, done: false, revealed: false };

export const useAcc1Store = create<Acc1State>()(
  persist(
    (set) => ({
      items: {},
      completedAt: null,
      xpAwarded: 0,
      savedToProfile: false,
      attempt: (key, correct) =>
        set((s) => {
          const p = s.items[key] ?? empty;
          if (p.done) return s;
          return { items: { ...s.items, [key]: { ...p, tries: p.tries + 1, done: correct } } };
        }),
      reveal: (key) =>
        set((s) => {
          const p = s.items[key] ?? empty;
          return { items: { ...s.items, [key]: { ...p, done: true, revealed: true } } };
        }),
      markCompleted: (xp) => set((s) => (s.completedAt ? s : { completedAt: new Date().toISOString(), xpAwarded: xp })),
      markSaved: () => set({ savedToProfile: true }),
    }),
    {
      name: 'seft-acc1-course-v1',
      storage: ssrSafeLocalStorage,
      partialize: (s) => ({
        items: s.items,
        completedAt: s.completedAt,
        xpAwarded: s.xpAwarded,
        savedToProfile: s.savedToProfile,
      }),
    }
  )
);

export const useItem = (key: string): ItemProgress => useAcc1Store((s) => s.items[key] ?? empty);

// ------------------------------------------------------------- item keys

export const key = {
  nature: (id: string) => `s1:${id}`,
  eqRow: (caseId: string, rowId: string) => `s2:${caseId}:row:${rowId}`,
  eqStatement: (caseId: string, sid: string) => `s2:${caseId}:st:${sid}`,
  analysis: (id: string) => `s3:an:${id}`,
  journal: (id: string) => `s3:jr:${id}`,
  ledger: (accountId: string) => `s3:led:${accountId}`,
  ufuqForm: (id: 'tbt' | 'tbb' | 'is' | 'eq' | 'sfp') => `s3:${id}`,
  compoundEntry: (exId: string, id: string) => `s4:${exId}:jr:${id}`,
  compoundLedger: (exId: string, accountId: string) => `s4:${exId}:led:${accountId}`,
  compoundTb: (exId: string) => `s4:${exId}:tb`,
};

const ufuqLedgerIds = buildLedger(UFUQ.journal).map((r) => r.accountId);

export const STAGE_KEYS: Record<StageId, string[]> = {
  1: NATURE_DECK.map(key.nature),
  2: EQ_CASES.flatMap((c) => [
    ...c.rows.map((r) => key.eqRow(c.id, r.id)),
    ...c.statements.map((s) => key.eqStatement(c.id, s.id)),
  ]),
  3: [
    ...UFUQ.analysis.map((r) => key.analysis(r.id)),
    ...UFUQ.journal.map((t) => key.journal(t.id)),
    ...ufuqLedgerIds.map(key.ledger),
    ...(['tbt', 'tbb', 'is', 'eq', 'sfp'] as const).map(key.ufuqForm),
  ],
  4: COMPOUND.flatMap((ex) => [
    ...ex.tasks.map((t) => key.compoundEntry(ex.id, t.id)),
    ...ex.ledgerAccounts.map((a) => key.compoundLedger(ex.id, a)),
    ...(ex.tbOrder ? [key.compoundTb(ex.id)] : []),
  ]),
};

export function countDone(items: Record<string, ItemProgress>, keys: string[]) {
  return keys.filter((k) => items[k]?.done).length;
}

export function stageDone(items: Record<string, ItemProgress>, stage: StageId) {
  return STAGE_KEYS[stage].every((k) => items[k]?.done);
}

/** Share of items solved on the first try without revealing the answer. */
export function firstTryRate(items: Record<string, ItemProgress>) {
  const all = ([1, 2, 3, 4] as StageId[]).flatMap((s) => STAGE_KEYS[s]);
  const first = all.filter((k) => {
    const p = items[k];
    return p?.done && !p.revealed && p.tries <= 1;
  }).length;
  return { first, total: all.length, pct: Math.round((first / all.length) * 100) };
}

export const MAX_COURSE_XP = 150;

/** Every finished course earns at least a third of the XP; first-try accuracy earns the rest. */
export function courseXp(pct: number) {
  return Math.round(MAX_COURSE_XP / 3 + ((MAX_COURSE_XP * 2) / 3) * (pct / 100));
}
