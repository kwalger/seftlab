import { NextRequest, NextResponse } from 'next/server';
import { getStudentRankingServer } from '@/lib/firebase-admin';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

/** Public student leaderboard (Zarqa University): public-profile fields and verified points only. */
export async function GET(request: NextRequest) {
  const fresh = request.nextUrl.searchParams.get('fresh') === '1';
  try {
    const rows = await getStudentRankingServer(fresh ? 15_000 : 60_000);
    if (!rows) {
      return NextResponse.json({ ok: false, error: 'not_configured' }, { status: 503 });
    }
    return NextResponse.json(
      { ok: true, rows },
      { headers: { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=60' } }
    );
  } catch (err) {
    console.warn('[student-ranking] failed:', err);
    return NextResponse.json({ ok: false, error: 'unavailable' }, { status: 502 });
  }
}
