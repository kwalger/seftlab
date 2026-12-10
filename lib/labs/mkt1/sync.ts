'use client';

import { arrayUnion, doc, getDoc, increment, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';

export const MKT1_RESULT_ID = 'mkt1-course';

export type SaveOutcome = 'saved' | 'already_saved' | 'signed_out' | 'error';

/**
 * التقدّم محفوظ على الجهاز، والنتيجة النهائية بس بتنحفظ بالبروفايل
 * تحت labProgress.marketingLab، واللي بتقراه قائمة المتصدرين.
 */
export async function saveMkt1Result(r: { percent: number; xp: number; roas: number }): Promise<SaveOutcome> {
  await auth?.authStateReady();
  const user = auth?.currentUser;
  if (!user || !db) return 'signed_out';
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const data = (snap.exists() ? snap.data() : {}) as {
      labProgress?: { marketingLab?: Record<string, unknown> };
    };
    if (data.labProgress?.marketingLab?.[MKT1_RESULT_ID]) return 'already_saved';
    const now = new Date().toISOString();
    await setDoc(
      ref,
      {
        labXp: { marketing: increment(r.xp) },
        totalXp: increment(r.xp),
        topAchievements: arrayUnion(
          `أكمل مختبر التسويق: خطة تسويق كاملة مبنية على بيانات (ROAS متوقع ${r.roas}، دقة ${r.percent}%)`
        ),
        labProgress: {
          marketingLab: {
            [MKT1_RESULT_ID]: { percent: r.percent, xp: r.xp, roas: r.roas, completedAt: now },
          },
        },
        updatedAt: now,
      },
      { merge: true }
    );
    return 'saved';
  } catch (err) {
    console.warn('[Mkt1] Could not save result:', err);
    return 'error';
  }
}
