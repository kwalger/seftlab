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
  /** seed of the current generated round (0 = the original Al-Noor case) */
  seed: number;
  caseId: string;
  tasks: Record<string, TaskProgress>;
  statements: Record<string, TaskProgress>;
  ethics: { picks: string[]; done: boolean };
  /** first ever successful completion; XP and university points come from this run only */
  completedAt: string | null;
  completedCaseId: string | null;
  xpAwarded: number;
  /** the first completion was written to the Firestore profile */
  savedToProfile: boolean;

  recordTaskAttempt: (taskId: string, correct: boolean) => void;
  raiseHint: (taskId: string) => void;
  revealTask: (taskId: string) => void;
  recordStatementAttempt: (qid: string, correct: boolean) => void;
  revealStatement: (qid: string) => void;
  pickEthics: (optionId: string, correct: boolean) => void;
  markCompleted: (xp: number) => void;
  markSaved: () => void;
  /** start a round for `seed` (clears this round's answers, keeps the first-completion record) */
  startCase: (seed: number, caseId: string) => void;
}

const empty = (): TaskProgress => ({ wrong: 0, hintLevel: 0, revealed: false, done: false });

export const useCycleSimStore = create<CycleSimState>()(
  persist(
    (set) => ({
      seed: 0,
      caseId: '',
      tasks: {},
      statements: {},
      ethics: { picks: [], done: false },
      completedAt: null,
      completedCaseId: null,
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
        set((s) =>
          s.completedAt ? s : { completedAt: new Date().toISOString(), completedCaseId: s.caseId, xpAwarded: xp }
        ),

      markSaved: () => set({ savedToProfile: true }),

      startCase: (seed, caseId) =>
        set((s) => ({
          seed,
          caseId,
          tasks: {},
          statements: {},
          ethics: { picks: [], done: false },
          // completion/xp history is kept so XP is never awarded twice
          completedAt: s.completedAt,
          completedCaseId: s.completedCaseId ?? (s.completedAt ? s.caseId : null),
          xpAwarded: s.xpAwarded,
          savedToProfile: s.savedToProfile,
        })),
    }),
    {
      name: 'seft-cycle-sim-v1',
      storage: ssrSafeLocalStorage,
      partialize: (s) => ({
        seed: s.seed,
        caseId: s.caseId,
        tasks: s.tasks,
        statements: s.statements,
        ethics: s.ethics,
        completedAt: s.completedAt,
        completedCaseId: s.completedCaseId,
        xpAwarded: s.xpAwarded,
        savedToProfile: s.savedToProfile,
      }),
    }
  )
);
