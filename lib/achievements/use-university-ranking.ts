'use client';

import { useEffect, useState } from 'react';
import type { UniversityRow } from './university-ranking';

type RankingState =
  | { status: 'loading'; rows: UniversityRow[] }
  | { status: 'ready'; rows: UniversityRow[] }
  | { status: 'error'; rows: UniversityRow[] };

let cache: { at: number; rows: UniversityRow[] } | null = null;
const CACHE_MS = 60_000;

/**
 * The ranking is computed on the server (admin read of `users`), because
 * visitors are not allowed to list user documents; only aggregates come back.
 */
export async function loadUniversityRanking(fresh = false): Promise<UniversityRow[]> {
  if (!fresh && cache && Date.now() - cache.at < CACHE_MS) return cache.rows;
  const res = await fetch(`/api/public/university-ranking${fresh ? '?fresh=1' : ''}`, {
    cache: fresh ? 'no-store' : 'default',
  });
  const body = (await res.json()) as { ok: boolean; rows?: UniversityRow[] };
  if (!res.ok || !body.ok || !Array.isArray(body.rows)) throw new Error(`ranking ${res.status}`);
  cache = { at: Date.now(), rows: body.rows };
  return body.rows;
}

/** Live university ranking; a truthy `refreshKey` asks for fresh data (e.g. right after saving a result). */
export function useUniversityRanking(refreshKey: unknown = 0): RankingState {
  const [state, setState] = useState<RankingState>({ status: 'loading', rows: cache?.rows ?? [] });
  useEffect(() => {
    let alive = true;
    loadUniversityRanking(Boolean(refreshKey))
      .then((rows) => alive && setState({ status: 'ready', rows }))
      .catch((err) => {
        console.warn('[UniversityRanking] could not load:', err);
        if (alive) setState((s) => ({ status: 'error', rows: s.rows }));
      });
    return () => {
      alive = false;
    };
  }, [refreshKey]);
  return state;
}
