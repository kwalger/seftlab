'use client';

import { arrayUnion, doc, getDoc, increment, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

export const ACC1_RESULT_ID = 'acc1-course';

export type SaveOutcome = 'saved' | 'already_saved' | 'signed_out' | 'error';

/**
 * Only the final result leaves the device: progress lives in localStorage.
 * Stored under labProgress.accountingCycle, which the university ranking reads.
 */
export async function saveAcc1Result(r: { percent: number; xp: number }): Promise<SaveOutcome> {
  // on a fresh page load Firebase restores the session asynchronously
  await auth?.authStateReady();
  const user = auth?.currentUser;
  if (!user || !db) return 'signed_out';
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const data = (snap.exists() ? snap.data() : {}) as {
      labProgress?: { accountingCycle?: Record<string, unknown> };
    };
    if (data.labProgress?.accountingCycle?.[ACC1_RESULT_ID]) return 'already_saved';
    const now = new Date().toISOString();
    await setDoc(
      ref,
      {
        labXp: { accounting: increment(r.xp) },
        totalXp: increment(r.xp),
        topAchievements: arrayUnion(`أكمل مختبر محاسبة 1: من طبيعة الحسابات حتى القوائم المالية (${r.percent}%)`),
        labProgress: {
          accountingCycle: {
            [ACC1_RESULT_ID]: { percent: r.percent, xp: r.xp, completedAt: now },
          },
        },
        updatedAt: now,
      },
      { merge: true }
    );
    return 'saved';
  } catch (err) {
    console.warn('[Acc1] Could not save result:', err);
    return 'error';
  }
}
