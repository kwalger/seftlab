import { NextRequest, NextResponse } from 'next/server';
import { lookupSeat, SEAT_EXAM } from '@/lib/server/mid-seats';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

/**
 * بيرجّع للطالب رقمه التسلسلي وقاعته بس، وما بيرجّع أي أسماء ثانية.
 * القائمة الكاملة ضايلة على السيرفر.
 */
export async function POST(request: NextRequest) {
  let name = '';
  try {
    const body = (await request.json()) as { name?: unknown };
    name = typeof body.name === 'string' ? body.name.slice(0, 80) : '';
  } catch {
    return NextResponse.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }
  const result = lookupSeat(name);
  return NextResponse.json(
    { ok: true, exam: SEAT_EXAM, ...result },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
