import { NextRequest, NextResponse } from 'next/server';
import { validateSubmission } from '@/lib/blog/community';
import { getCommunityPost, listCommunityPosts, saveCommunityPost } from '@/lib/server/blog-store';
import { getSessionUser } from '@/lib/server/request-user';
import { verifySameOriginRequest } from '@/lib/session';

/** مراجعة مقالات المجتمع: للأدمن بس. */
export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
const ORDER = { pending: 0, published: 1, rejected: 2 } as const;

export async function GET(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user?.isAdmin) return json({ ok: false, error: 'غير مصرح بالوصول.' }, 401);
  try {
    const posts = (await listCommunityPosts()).sort(
      (a, b) => ORDER[a.status] - ORDER[b.status] || b.createdAt.localeCompare(a.createdAt)
    );
    return json({ ok: true, posts });
  } catch (err) {
    console.error('[admin-blog] list failed:', err);
    return json({ ok: false, error: 'تعذّر تحميل المقالات.' }, 500);
  }
}

export async function PATCH(request: NextRequest) {
  if (!verifySameOriginRequest(request)) return json({ ok: false, error: 'طلب غير مسموح.' }, 403);
  const user = await getSessionUser(request);
  if (!user?.isAdmin) return json({ ok: false, error: 'غير مصرح بالوصول.' }, 401);

  let body: { slug?: unknown; action?: unknown; note?: unknown; edits?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: 'بيانات غير صالحة.' }, 400);
  }
  const slug = typeof body.slug === 'string' ? body.slug : '';
  const action = body.action;
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';
  if (!slug || !['approve', 'reject', 'unpublish'].includes(action as string)) {
    return json({ ok: false, error: 'طلب ناقص.' }, 400);
  }

  try {
    const post = await getCommunityPost(slug);
    if (!post) return json({ ok: false, error: 'المقال مش موجود.' }, 404);
    const now = new Date().toISOString();

    if (action === 'approve') {
      // الأدمن بيقدر يعدّل قبل الموافقة؛ التعديل بيمر بنفس الفحص
      let edits = {};
      if (body.edits) {
        const r = validateSubmission({ ...post, tags: post.tags.join('، '), ...body.edits, slug } as never);
        if (!r.ok) return json({ ok: false, errors: r.errors }, 422);
        const { slug: _ignored, ...rest } = r.value;
        void _ignored;
        edits = rest;
      }
      await saveCommunityPost(slug, {
        ...edits,
        status: 'published',
        publishedAt: post.publishedAt || now,
        updatedAt: now,
        reviewNote: '',
      });
    } else {
      await saveCommunityPost(slug, { status: 'rejected', updatedAt: now, reviewNote: note });
    }
    return json({ ok: true });
  } catch (err) {
    console.error('[admin-blog] update failed:', err);
    return json({ ok: false, error: 'تعذّر تحديث المقال.' }, 500);
  }
}
