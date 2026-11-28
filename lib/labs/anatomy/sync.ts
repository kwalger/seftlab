'use client';

import { doc, getDoc, increment, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { XP_PER_MASTERY, type QuizMode } from './quiz';

export type AnatomySaveOutcome = 'saved' | 'nothing_new' | 'signed_out' | 'error';

/**
 * Write newly mastered structures to the signed-in student's Firestore profile.
 * Same pattern as the accounting cycle lab: the stored labProgress decides what counts as
 * new, so a structure only adds XP once per mode even across devices or after
 * local storage is cleared. Uses increment() so a stale local total never overwrites the stored one.
 */
export async function saveAnatomyMastery(
  mode: QuizMode,
  structureIds: string[]
): Promise<{ outcome: AnatomySaveOutcome; xp: number }> {
  const user = auth?.currentUser;
  if (!user || !db) return { outcome: 'signed_out', xp: 0 };
  if (structureIds.length === 0) return { outcome: 'nothing_new', xp: 0 };

  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    const data = (snap.exists() ? snap.data() : {}) as {
      labProgress?: { anatomy?: { mastered?: Partial<Record<QuizMode, Record<string, unknown>>> } };
    };
    const already = data.labProgress?.anatomy?.mastered?.[mode] ?? {};
    const fresh = structureIds.filter((id) => !(id in already));
    if (fresh.length === 0) return { outcome: 'nothing_new', xp: 0 };

    const xp = fresh.length * XP_PER_MASTERY[mode];
    const now = new Date().toISOString();
    await setDoc(
      ref,
      {
        labXp: { anatomy: increment(xp) },
        totalXp: increment(xp),
        labProgress: {
          anatomy: {
            mastered: { [mode]: Object.fromEntries(fresh.map((id) => [id, now])) },
            updatedAt: now,
          },
        },
        updatedAt: now,
      },
      { merge: true }
    );
    return { outcome: 'saved', xp };
  } catch (err) {
    console.warn('[AnatomyLab] Could not save mastery to profile:', err);
    return { outcome: 'error', xp: 0 };
  }
}
