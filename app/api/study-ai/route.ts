import { NextRequest, NextResponse } from 'next/server';
import { getRequestContext } from '@cloudflare/next-on-pages';
import { askStudyAi, type AiGetter } from '@/lib/server/study-ai';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

/** ربط Workers AI (اسمه AI بـ wrangler.toml). محلياً بيرجع null وبنكتفي بالبحث بالكلمات. */
const getAi: AiGetter = () => {
  try {
    const env = getRequestContext().env as { AI?: ReturnType<AiGetter> };
    return env.AI ?? null;
  } catch {
    return null;
  }
};

export async function POST(request: NextRequest) {
  let q = '';
  try {
    const body = (await request.json()) as { q?: unknown };
    q = typeof body.q === 'string' ? body.q.trim().slice(0, 300) : '';
  } catch {
    return NextResponse.json({ ok: false, error: 'bad_request' }, { status: 400 });
  }
  if (q.length < 2) return NextResponse.json({ ok: false, error: 'empty' }, { status: 400 });

  try {
    const result = await askStudyAi(q, getAi);
    return NextResponse.json({ ok: true, ...result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.warn('[study-ai] failed:', err);
    return NextResponse.json({ ok: false, error: 'failed' }, { status: 500 });
  }
}
