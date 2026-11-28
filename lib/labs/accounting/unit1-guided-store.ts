'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ssrSafeLocalStorage } from '@/lib/ssr-safe-storage';

export type GuidedLabPhase = 'explain' | 'practice';

interface GuidedUnit1State {
  activeLessonId: number;
  activePhase: GuidedLabPhase;
  completedLessons: number[];
  lessonScores: Record<number, number>;
  setActiveLesson: (id: number, phase?: GuidedLabPhase) => void;
  setActivePhase: (phase: GuidedLabPhase) => void;
  markLessonCompleted: (id: number, scorePct: number) => void;
  resetProgress: () => void;
}

export const useGuidedUnit1Store = create<GuidedUnit1State>()(
  persist(
    (set) => ({
      activeLessonId: 1,
      activePhase: 'explain',
      completedLessons: [],
      lessonScores: {},
      setActiveLesson: (id, phase) =>
        set((state) => ({
          activeLessonId: Math.min(11, Math.max(1, id)),
          activePhase: phase ?? state.activePhase,
        })),
      setActivePhase: (phase) => set({ activePhase: phase }),
      markLessonCompleted: (id, scorePct) =>
        set((state) => {
          const already = state.completedLessons.includes(id);
          const prevBest = state.lessonScores[id] ?? 0;
          return {
            completedLessons: already
              ? state.completedLessons
              : [...state.completedLessons, id].sort((a, b) => a - b),
            lessonScores: {
              ...state.lessonScores,
              [id]: Math.max(prevBest, Math.round(scorePct)),
            },
          };
        }),
      resetProgress: () =>
        set({
          activeLessonId: 1,
          activePhase: 'explain',
          completedLessons: [],
          lessonScores: {},
        }),
    }),
    {
      name: 'seftlab-unit1-guided-lab-v1',
      storage: ssrSafeLocalStorage,
    }
  )
);
