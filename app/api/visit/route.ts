import { NextRequest, NextResponse } from 'next/server';
import { isSuperAdminEmail } from '@/lib/auth-constants';
import { quoteFirestoreFieldSegment as q } from '@/lib/firebase-admin';
import {
  verifySameOriginRequest,
  verifySignedSessionToken,
} from '@/lib/session';
import {
  analyticsDay,
  buildReport,
  classifyReferrer,
  dayDiff,
  lastDays,
  MAX_GAP,
  normalizeDay,
  sanitizeHost,
  sanitizePath,
} from '@/lib/analytics/visitor-stats';
import { readDays, recordIncrements } from '@/lib/analytics/visitor-store';

/**
 * POST: نبضة الزائر (sendBeacon) بتزيد عدّادات اليوم.
 *       ما بنخزّن IP ولا user agent ولا هوية: بس أرقام مجمّعة لكل يوم.
 * GET:  تقرير لوحة الإدارة (للأدمن بس) من آخر 30 مستند يومي بقراءة وحدة.
 * الاثنين بنفس الملف عشان بالتطوير يشاركوا نفس ذاكرة الـ fallback.
 */
export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const BOT_UA =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|pingdom|curl|wget|python-requests|httpclient/i;
const MAX_BODY = 2048;
const MAX_PAGE_SECONDS = 30 * 60;

function done() {
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

function int(v: unknown, min: number, max: number): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  return Math.min(max, Math.max(min, Math.round(v)));
}

async function isLoggedIn(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get('seftlab_session')?.value;
  if (!token) return false;
  try {
    return Boolean(await verifySignedSessionToken(token));
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  // احترام Do Not Track / Global Privacy Control حتى لو السكربت تجاوزها
  if (request.headers.get('dnt') === '1' || request.headers.get('sec-gpc') === '1') {
    return done();
  }
  if (BOT_UA.test(request.headers.get('user-agent') || '')) return done();
  if (!verifySameOriginRequest(request)) return done();

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return done();
    body = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return done();
  }

  const path = sanitizePath(body.p);
  if (!path || path.startsWith('/admin') || path.startsWith('/api')) return done();

  const now = Date.now();
  const today = analyticsDay(now);
  const dayAt = (ageSec: number | null) =>
    analyticsDay(now - Math.min(ageSec ?? 0, 3 * 86_400) * 1000);

  const docs: Record<string, Record<string, number>> = {};
  const add = (day: string, field: string, by: number) => {
    const doc = (docs[day] ||= {});
    doc[field] = (doc[field] || 0) + by;
  };
  const pageField = (p: string, f: 'v' | 't' | 'tc' | 'e' | 'x') =>
    `pg.${q(p)}.${f}`;

  if (body.t === 'l') {
    // مغادرة/إخفاء الصفحة: وقت البقاء الظاهر
    const seconds = int(body.u, 0, MAX_PAGE_SECONDS) ?? 0;
    const first = body.f === 1;
    if (seconds === 0 && !first) return done();
    const day = dayAt(int(body.a, 0, 3 * 86_400));
    if (seconds) add(day, pageField(path, 't'), seconds);
    if (first) add(day, pageField(path, 'tc'), 1);
  } else if (body.t === 'v') {
    const seq = int(body.n, 1, 10_000);
    if (!seq) return done();
    const auth = await isLoggedIn(request);

    add(today, 'pv', 1);
    add(today, auth ? 'pva' : 'pvn', 1);
    add(today, pageField(path, 'v'), 1);
    // كل صفحة بتنحسب «آخر صفحة» لحد ما تيجي صفحة بعدها
    add(today, pageField(path, 'x'), 1);

    if (seq === 1) {
      add(today, 'ss', 1);
      add(today, auth ? 'ssa' : 'ssn', 1);
      add(today, body.d === 'm' ? 'dm' : 'dd', 1);
      add(today, 'b', 1); // بتنلغى إذا فتح صفحة ثانية
      add(today, pageField(path, 'e'), 1);

      const host = sanitizeHost(body.r);
      const kind = classifyReferrer(host);
      add(today, `ref.${kind}`, 1);
      if (host) add(today, `rh.${q(host)}`, 1);

      const sinceLast = int(body.ls, -1, 400 * 86_400);
      let gap: number | null;
      if (sinceLast === null || sinceLast < 0) {
        add(today, 'nv', 1);
        gap = MAX_GAP;
      } else {
        gap = dayDiff(today, analyticsDay(now - sinceLast * 1000));
      }
      if (gap >= 1) {
        add(today, 'uv', 1);
        add(today, `g.g${Math.min(gap, MAX_GAP)}`, 1);
      }
    } else if (seq === 2) {
      add(dayAt(int(body.sa, 0, 3 * 86_400)), 'b', -1);
    }

    const prev = seq > 1 ? sanitizePath(body.pp) : null;
    if (prev && !prev.startsWith('/admin')) {
      const prevDay = dayAt(int(body.pa, 0, 3 * 86_400));
      add(prevDay, pageField(prev, 'x'), -1);
      const seconds = int(body.pd, 0, MAX_PAGE_SECONDS) ?? 0;
      if (seconds) add(prevDay, pageField(prev, 't'), seconds);
      if (body.pf === 1) add(prevDay, pageField(prev, 'tc'), 1);
    }
  } else {
    return done();
  }

  try {
    await recordIncrements(docs);
  } catch (err) {
    console.warn('[visit] failed to record:', err instanceof Error ? err.message : err);
  }
  return done();
}

const NO_STORE_HEADERS = { 'Cache-Control': 'no-store, max-age=0' };

async function isAuthorizedAdmin(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get('seftlab_session')?.value;
  if (!token) return false;
  const verified = await verifySignedSessionToken<{ role?: string; email?: string }>(token);
  if (!verified) return false;
  const email = typeof verified.email === 'string' ? verified.email.trim().toLowerCase() : '';
  return verified.role === 'admin' || isSuperAdminEmail(email);
}

export async function GET(request: NextRequest) {
  if (!(await isAuthorizedAdmin(request))) {
    return NextResponse.json(
      { ok: false, error: 'غير مصرح بالوصول.' },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }
  try {
    const dayKeys = lastDays(30);
    const { storage, docs } = await readDays(dayKeys);
    if (storage === 'none') {
      return NextResponse.json(
        { ok: false, error: 'Firebase Admin غير مُعدّ، فما في مكان تنحفظ فيه الإحصائيات.' },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }
    const report = buildReport(
      dayKeys,
      dayKeys.map((k) => normalizeDay(docs[k] ?? null))
    );
    return NextResponse.json(
      { ok: true, storage, report },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error('[visit] report failed:', err);
    return NextResponse.json(
      { ok: false, error: 'تعذّر تحميل إحصائيات الزوار.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
