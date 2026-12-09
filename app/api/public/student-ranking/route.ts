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
    // a short, secret-free reason so a bad admin key is visible from outside
    const msg = String(err);
    const reason = /invalid_grant|JWT/i.test(msg) ? 'admin_key_rejected' : /OAuth2/i.test(msg) ? 'token_failed' : 'firestore_failed';
    // 500, not 502: Cloudflare swaps a 502 body for its own "error code: 502" page
    return NextResponse.json({ ok: false, error: 'unavailable', reason }, { status: 500 });
  }
}
