import { NextRequest, NextResponse } from 'next/server';

/**
 * للتطوير المحلي بس: مخزن ذاكرة مشترك لمقالات المدونة لما فايرستور مش شغّال محلياً.
 * (كل route بالتطوير إله ذاكرة منفصلة، فكلهم بيحكوا مع هاد الـ route.)
 * امتداد الملف .dev.ts: ما بينبني إلا مع `next dev` (شوف pageExtensions بـ next.config.ts).
 */
export const dynamic = 'force-dynamic';

const g = globalThis as { __seftBlogDevStore?: Map<string, Record<string, unknown>> };
const store = (g.__seftBlogDevStore ??= new Map());
const isDev = process.env.NODE_ENV === 'development';
const local = (req: NextRequest) => ['localhost', '127.0.0.1'].includes(req.nextUrl.hostname);

export async function GET(req: NextRequest) {
  if (!isDev || !local(req)) return new NextResponse(null, { status: 404 });
  const slug = req.nextUrl.searchParams.get('slug');
  if (slug) return NextResponse.json({ data: store.get(slug) ?? null });
  return NextResponse.json({ docs: [...store].map(([id, data]) => ({ id, data })) });
}

export async function POST(req: NextRequest) {
  if (!isDev || !local(req)) return new NextResponse(null, { status: 404 });
  const { slug, fields } = (await req.json()) as { slug: string; fields: Record<string, unknown> };
  store.set(slug, { ...(store.get(slug) ?? {}), ...fields });
  return NextResponse.json({ ok: true });
}
