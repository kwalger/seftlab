'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ssrSafeLocalStorage } from '@/lib/ssr-safe-storage';

export interface TaskProgress {
  wrong: number;
  /** written hints opened so far (0–2) */
  hintLevel: number;
  revealed: boolean;
  done: boolean;
}

export interface CycleSimState {
  caseId: string;
  tasks: Record<string, TaskProgress>;
  statements: Record<string, TaskProgress>;
  ethics: { picks: string[]; done: boolean };
  completedAt: string | null;
  xpAwarded: number;
  /** id of the saved run on the profile, set once the result is written */
  savedToProfile: boolean;

  recordTaskAttempt: (taskId: string, correct: boolean) => void;
  raiseHint: (taskId: string) => void;
  revealTask: (taskId: string) => void;
  recordStatementAttempt: (qid: string, correct: boolean) => void;
  revealStatement: (qid: string) => void;
  pickEthics: (optionId: string, correct: boolean) => void;
  markCompleted: (xp: number) => void;
  markSaved: () => void;
  reset: (caseId: string) => void;
}

const empty = (): TaskProgress => ({ wrong: 0, hintLevel: 0, revealed: false, done: false });

export const useCycleSimStore = create<CycleSimState>()(
  persist(
    (set) => ({
      caseId: '',
      tasks: {},
      statements: {},
      ethics: { picks: [], done: false },
      completedAt: null,
      xpAwarded: 0,
      savedToProfile: false,

      recordTaskAttempt: (taskId, correct) =>
        set((s) => {
          const p = s.tasks[taskId] ?? empty();
          if (p.done) return s;
          return {
            tasks: {
              ...s.tasks,
              [taskId]: { ...p, wrong: correct ? p.wrong : p.wrong + 1, done: correct },
            },
          };
        }),

      raiseHint: (taskId) =>
        set((s) => {
          const p = s.tasks[taskId] ?? empty();
          return { tasks: { ...s.tasks, [taskId]: { ...p, hintLevel: Math.min(2, p.hintLevel + 1) } } };
        }),

      revealTask: (taskId) =>
        set((s) => {
          const p = s.tasks[taskId] ?? empty();
          return { tasks: { ...s.tasks, [taskId]: { ...p, revealed: true, done: true } } };
        }),

      recordStatementAttempt: (qid, correct) =>
        set((s) => {
          const p = s.statements[qid] ?? empty();
          if (p.done) return s;
          return {
            statements: {
              ...s.statements,
              [qid]: { ...p, wrong: correct ? p.wrong : p.wrong + 1, done: correct },
            },
          };
        }),

      revealStatement: (qid) =>
        set((s) => {
          const p = s.statements[qid] ?? empty();
          return { statements: { ...s.statements, [qid]: { ...p, revealed: true, done: true } } };
        }),

      pickEthics: (optionId, correct) =>
        set((s) => {
          if (s.ethics.done) return s;
          return {
            ethics: {
              picks: s.ethics.picks.includes(optionId) ? s.ethics.picks : [...s.ethics.picks, optionId],
              done: correct,
            },
          };
        }),

      markCompleted: (xp) =>
        set((s) => (s.completedAt ? s : { completedAt: new Date().toISOString(), xpAwarded: xp })),

      markSaved: () => set({ savedToProfile: true }),

      reset: (caseId) =>
        set((s) => ({
          caseId,
          tasks: {},
          statements: {},
          ethics: { picks: [], done: false },
          // keep completion/xp history so XP is never awarded twice for the same case
          completedAt: s.caseId === caseId ? s.completedAt : null,
          xpAwarded: s.caseId === caseId ? s.xpAwarded : 0,
          savedToProfile: s.caseId === caseId ? s.savedToProfile : false,
        })),
    }),
    {
      name: 'seft-cycle-sim-v1',
      storage: ssrSafeLocalStorage,
      partialize: (s) => ({
        caseId: s.caseId,
        tasks: s.tasks,
        statements: s.statements,
        ethics: s.ethics,
        completedAt: s.completedAt,
        xpAwarded: s.xpAwarded,
        savedToProfile: s.savedToProfile,
      }),
    }
  )
);
