'use client';

import { arrayUnion, doc, getDoc, increment, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

export interface CycleResult {
  caseId: string;
  caseTitleAr: string;
  score: number;
  maxScore: number;
  xp: number;
}

export type SaveOutcome = 'saved' | 'already_saved' | 'signed_out' | 'error';

/**
 * Write a completed practice set to the signed-in student's Firestore profile,
 * which is what the public profile page reads (labXp, totalXp, topAchievements).
 * Uses increment() so a stale local XP value never overwrites the stored one,
 * and records the run under labProgress so the same case is counted once.
 */
export async function saveCycleResultToProfile(result: CycleResult): Promise<SaveOutcome> {
  const user = auth?.currentUser;
  if (!user || !db) return 'signed_out';

  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const data = (snap.exists() ? snap.data() : {}) as {
      labProgress?: { accountingCycle?: Record<string, unknown> };
    };
    if (data.labProgress?.accountingCycle?.[result.caseId]) {
      return 'already_saved';
    }

    const pct = result.maxScore > 0 ? Math.round((result.score / result.maxScore) * 100) : 0;
    await setDoc(
      ref,
      {
        labXp: { accounting: increment(result.xp) },
        totalXp: increment(result.xp),
        topAchievements: arrayUnion(`أكمل الدورة المحاسبية الكاملة: ${result.caseTitleAr} (${pct}%)`),
        labProgress: {
          accountingCycle: {
            [result.caseId]: {
              score: result.score,
              maxScore: result.maxScore,
              percent: pct,
              xp: result.xp,
              completedAt: new Date().toISOString(),
            },
          },
        },
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return 'saved';
  } catch (err) {
    console.warn('[CycleSim] Could not save result to profile:', err);
    return 'error';
  }
}
