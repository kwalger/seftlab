import { NextRequest, NextResponse } from 'next/server';
import { getPost } from '@/lib/blog';
import { LIMITS, validateSubmission } from '@/lib/blog/community';
import { getCommunityPost, listCommunityPosts, saveCommunityPost } from '@/lib/server/blog-store';
import { getSessionUser } from '@/lib/server/request-user';
import { verifySameOriginRequest } from '@/lib/session';

/**
 * GET:  مقالاتي وحالتها (بانتظار الموافقة / منشور / مرفوض).
 * POST: إرسال مقال جديد. مقال المستخدم العادي بيروح «بانتظار الموافقة»،
 *       ومقال الأدمن بينشر مباشرة.
 */
export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

export async function GET(request: NextRequest) {
  const user = await getSessionUser(request);
  if (!user) return json({ ok: false, error: 'سجّل دخول أولاً.' }, 401);
  try {
    const mine = (await listCommunityPosts())
      .filter((p) => p.authorUid === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(({ slug, title, status, reviewNote, createdAt }) => ({ slug, title, status, reviewNote, createdAt }));
    return json({ ok: true, isAdmin: user.isAdmin, posts: mine });
  } catch (err) {
    console.error('[blog] list mine failed:', err);
    return json({ ok: false, error: 'تعذّر تحميل مقالاتك.' }, 500);
  }
}

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) return json({ ok: false, error: 'طلب غير مسموح.' }, 403);
  const user = await getSessionUser(request);
  if (!user) return json({ ok: false, error: 'سجّل دخول عشان تنشر مقال.' }, 401);

  let input: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 40_000) return json({ ok: false, error: 'المقال كبير كتير.' }, 413);
    input = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return json({ ok: false, error: 'بيانات غير صالحة.' }, 400);
  }

  const result = validateSubmission(input as never);
  if (!result.ok) return json({ ok: false, errors: result.errors }, 422);
  const v = result.value;

  try {
    const all = await listCommunityPosts();
    if (!user.isAdmin) {
      const pending = all.filter((p) => p.authorUid === user.id && p.status === 'pending').length;
      if (pending >= LIMITS.maxPendingPerUser) {
        return json({ ok: false, error: `عندك ${pending} مقالات بانتظار الموافقة. استنى لحد ما تنراجع.` }, 429);
      }
    }
    // رابط فريد: إذا مأخوذ (مقال فريق أو مقال ثاني) بنزيد رقم
    let slug = v.slug;
    for (let n = 2; getPost(slug) || (await getCommunityPost(slug)); n++) slug = `${v.slug}-${n}`;

    const now = new Date().toISOString();
    const status = user.isAdmin ? 'published' : 'pending';
    await saveCommunityPost(slug, {
      ...v,
      slug,
      status,
      authorUid: user.id,
      authorName: user.name,
      authorUsername: user.role === 'student' ? user.username : '',
      createdAt: now,
      updatedAt: now,
      publishedAt: status === 'published' ? now : '',
      reviewNote: '',
    });
    return json({ ok: true, slug, status });
  } catch (err) {
    console.error('[blog] submit failed:', err);
    return json({ ok: false, error: 'تعذّر حفظ المقال، جرّب بعد شوي.' }, 500);
  }
}
