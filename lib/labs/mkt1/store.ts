'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ssrSafeLocalStorage } from '@/lib/ssr-safe-storage';
import { MKT_STAGES, type MktStageId } from './content';
import { EMPTY_PLAN, type PlanDraft } from './grading';

export interface ItemProgress {
  tries: number;
  done: boolean;
  revealed: boolean;
}

interface Mkt1State {
  items: Record<string, ItemProgress>;
  plan: PlanDraft;
  completedAt: string | null;
  xpAwarded: number;
  savedToProfile: boolean;
  attempt: (key: string, correct: boolean) => void;
  reveal: (key: string) => void;
  setPlan: (plan: PlanDraft) => void;
  markCompleted: (xp: number) => void;
  markSaved: () => void;
}

const empty: ItemProgress = { tries: 0, done: false, revealed: false };

export const useMkt1Store = create<Mkt1State>()(
  persist(
    (set) => ({
      items: {},
      plan: EMPTY_PLAN,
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
      setPlan: (plan) => set({ plan }),
      markCompleted: (xp) => set((s) => (s.completedAt ? s : { completedAt: new Date().toISOString(), xpAwarded: xp })),
      markSaved: () => set({ savedToProfile: true }),
    }),
    {
      name: 'seft-mkt1-course-v1',
      storage: ssrSafeLocalStorage,
      partialize: (s) => ({
        items: s.items,
        plan: s.plan,
        completedAt: s.completedAt,
        xpAwarded: s.xpAwarded,
        savedToProfile: s.savedToProfile,
      }),
    }
  )
);

export const useItem = (key: string): ItemProgress => useMkt1Store((s) => s.items[key] ?? empty);

export const taskKey = (stage: MktStageId, taskId: string) => `s${stage}:${taskId}`;
export const PLAN_KEY = 'plan';

export const STAGE_KEYS: Record<MktStageId, string[]> = Object.fromEntries(
  MKT_STAGES.map((st) => [st.id, st.tasks.map((t) => taskKey(st.id, t.id))])
) as Record<MktStageId, string[]>;

export const ALL_KEYS = [...MKT_STAGES.flatMap((st) => STAGE_KEYS[st.id]), PLAN_KEY];

export function countDone(items: Record<string, ItemProgress>, keys: string[]) {
  return keys.filter((k) => items[k]?.done).length;
}

export function stageDone(items: Record<string, ItemProgress>, stage: MktStageId) {
  return STAGE_KEYS[stage].every((k) => items[k]?.done);
}

/** نسبة اللي انحل صح من أول محاولة بدون عرض الحل */
export function firstTryRate(items: Record<string, ItemProgress>) {
  const first = ALL_KEYS.filter((k) => {
    const p = items[k];
    return p?.done && !p.revealed && p.tries <= 1;
  }).length;
  return { first, total: ALL_KEYS.length, pct: Math.round((first / ALL_KEYS.length) * 100) };
}

export const MAX_COURSE_XP = 150;

export function courseXp(pct: number) {
  return Math.round(MAX_COURSE_XP / 3 + ((MAX_COURSE_XP * 2) / 3) * (pct / 100));
}
