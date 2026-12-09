'use client';

import { useEffect, useState } from 'react';
import type { StudentRow } from './student-ranking';

type RankingState =
  | { status: 'loading'; rows: StudentRow[] }
  | { status: 'ready'; rows: StudentRow[] }
  | { status: 'error'; rows: StudentRow[] };

let cache: { at: number; rows: StudentRow[] } | null = null;
const CACHE_MS = 60_000;

async function loadFromServer(fresh: boolean): Promise<StudentRow[]> {
  const res = await fetch(`/api/public/student-ranking${fresh ? '?fresh=1' : ''}`, {
    cache: fresh ? 'no-store' : 'default',
  });
  const body = (await res.json().catch(() => ({ ok: false }))) as { ok: boolean; rows?: StudentRow[] };
  if (!res.ok || !body.ok || !Array.isArray(body.rows)) throw new Error(`ranking ${res.status}`);
  return body.rows;
}

/**
 * Fallback when the server has no admin credentials: a signed-in user may list
 * `users` (the dashboards already do), so the same ranking rules run here.
 */
async function loadFromClient(): Promise<StudentRow[]> {
  const [{ auth, db }, { collection, getDocs }, { rankStudents }] = await Promise.all([
    import('@/lib/firebase'),
    import('firebase/firestore'),
    import('./student-ranking'),
  ]);
  await auth.authStateReady();
  if (!auth.currentUser) throw new Error('ranking: signed out');
  const snap = await getDocs(collection(db, 'users'));
  return rankStudents(snap.docs.map((d) => ({ id: d.id, data: d.data() as Record<string, unknown> })));
}

/**
 * The leaderboard is computed on the server (admin read of `users`), because
 * visitors are not allowed to list user documents.
 */
export async function loadStudentRanking(fresh = false): Promise<StudentRow[]> {
  if (!fresh && cache && Date.now() - cache.at < CACHE_MS) return cache.rows;
  let rows: StudentRow[];
  try {
    rows = await loadFromServer(fresh);
  } catch (serverErr) {
    try {
      rows = await loadFromClient();
    } catch (clientErr) {
      console.warn('[StudentRanking] client fallback failed:', clientErr);
      throw serverErr;
    }
  }
  cache = { at: Date.now(), rows };
  return rows;
}

/** Live student leaderboard; a truthy `refreshKey` asks for fresh data (e.g. right after saving a result). */
export function useStudentRanking(refreshKey: unknown = 0): RankingState {
  const [state, setState] = useState<RankingState>({ status: 'loading', rows: cache?.rows ?? [] });
  useEffect(() => {
    let alive = true;
    loadStudentRanking(Boolean(refreshKey))
      .then((rows) => alive && setState({ status: 'ready', rows }))
      .catch((err) => {
        console.warn('[StudentRanking] could not load:', err);
        if (alive) setState((s) => ({ status: 'error', rows: s.rows }));
      });
    return () => {
      alive = false;
    };
  }, [refreshKey]);
  return state;
}
