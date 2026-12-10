/**
 * إحصائيات الزوار: أدوات مشتركة بين راوت التسجيل وراوت لوحة الإدارة.
 *
 * التخزين: مستند واحد لكل يوم (بتوقيت عمّان) فيه عدّادات بس، بدون أي
 * بيانات شخصية (لا IP ولا user agent ولا هوية المستخدم).
 *
 * الزوار الفريدين لفترة (7 أو 30 يوم) بنحسبهم بدقة من «فجوة الأيام»: كل زائر
 * أول ما يجي بيوم معيّن بنسجّل كم يوم مرّ على آخر زيارة إله (g1..g30، و g31 =
 * جديد أو أكثر من 30 يوم). الزيارة بيوم d هي أول زيارة إله بفترة تبدأ بيوم s
 * إذا الفجوة أكبر من (d - s).
 */

export const MAX_GAP = 31;
export const ANALYTICS_TZ = 'Asia/Amman';

export type ReferrerKind = 'direct' | 'google' | 'search' | 'social' | 'other';

export interface PageCounters {
  v: number; // مشاهدات
  t: number; // مجموع ثواني البقاء (الوقت والصفحة ظاهرة)
  tc: number; // عدد المشاهدات اللي انقاس وقتها
  e: number; // زيارات بدأت من هالصفحة
  x: number; // زيارات انتهت عند هالصفحة
}

export interface DayCounters {
  pv: number; // مشاهدات صفحات
  ss: number; // جلسات (زيارات)
  uv: number; // زوار فريدين لهاليوم
  nv: number; // زوار جدد (أول مرة)
  b: number; // زيارات من صفحة وحدة
  dm: number; // جلسات موبايل
  dd: number; // جلسات كمبيوتر
  ssa: number; // جلسات مسجّلين دخول
  ssn: number; // جلسات زوار مجهولين
  pva: number;
  pvn: number;
  ref: Record<ReferrerKind, number>;
  rh: Record<string, number>; // مواقع الإحالة
  g: Record<string, number>; // هيستوغرام فجوة الأيام
  pg: Record<string, PageCounters>;
}

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: ANALYTICS_TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** YYYY-MM-DD بتوقيت عمّان */
export function analyticsDay(ts: number): string {
  return dayFormatter.format(new Date(ts));
}

export function dayToUtcMs(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

export function dayDiff(later: string, earlier: string): number {
  return Math.round((dayToUtcMs(later) - dayToUtcMs(earlier)) / 86_400_000);
}

/** آخر n يوم لحد اليوم، من الأقدم للأحدث */
export function lastDays(n: number, now = Date.now()): string[] {
  const today = analyticsDay(now);
  const base = dayToUtcMs(today);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    out.push(new Date(base - i * 86_400_000).toISOString().slice(0, 10));
  }
  return out;
}

export function classifyReferrer(host: string): ReferrerKind {
  const h = host.toLowerCase();
  if (!h) return 'direct';
  if (/(^|\.)google\.[a-z.]+$/.test(h)) return 'google';
  if (/(^|\.)(bing|yahoo|duckduckgo|yandex|baidu|ecosia|brave)\.[a-z.]+$/.test(h))
    return 'search';
  if (
    /(^|\.)(facebook|fb|instagram|t|x|twitter|whatsapp|wa|telegram|tiktok|linkedin|lnkd|youtube|snapchat|reddit)\.[a-z.]+$/.test(
      h
    ) ||
    h.endsWith('.fbcdn.net')
  )
    return 'social';
  return 'other';
}

/** مسار آمن للتخزين: بدون query، أحرف محدودة، ومعرّفات طويلة بتنضم لـ :id */
export function sanitizePath(raw: unknown): string | null {
  if (typeof raw !== 'string' || !raw.startsWith('/')) return null;
  let p = raw.split(/[?#]/)[0].replace(/[^A-Za-z0-9/_\-.~%]/g, '');
  p = p
    .split('/')
    .map((seg) =>
      /^[0-9a-f-]{16,}$/i.test(seg) || /^\d{6,}$/.test(seg) ? ':id' : seg
    )
    .join('/');
  if (p.length > 1) p = p.replace(/\/+$/, '');
  p = p.slice(0, 100);
  return p || '/';
}

export function sanitizeHost(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .toLowerCase()
    .replace(/^www\./, '')
    .replace(/[^a-z0-9.-]/g, '')
    .slice(0, 60);
}

function num(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

function numMap(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (v && typeof v === 'object') {
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      out[k] = num(val);
    }
  }
  return out;
}

export function emptyDay(): DayCounters {
  return {
    pv: 0,
    ss: 0,
    uv: 0,
    nv: 0,
    b: 0,
    dm: 0,
    dd: 0,
    ssa: 0,
    ssn: 0,
    pva: 0,
    pvn: 0,
    ref: { direct: 0, google: 0, search: 0, social: 0, other: 0 },
    rh: {},
    g: {},
    pg: {},
  };
}

export function normalizeDay(raw: Record<string, unknown> | null): DayCounters {
  const d = emptyDay();
  if (!raw) return d;
  for (const k of ['pv', 'ss', 'uv', 'nv', 'b', 'dm', 'dd', 'ssa', 'ssn', 'pva', 'pvn'] as const) {
    d[k] = Math.max(0, num(raw[k]));
  }
  const ref = numMap(raw.ref);
  for (const k of Object.keys(d.ref) as ReferrerKind[]) d.ref[k] = ref[k] || 0;
  d.rh = numMap(raw.rh);
  d.g = numMap(raw.g);
  if (raw.pg && typeof raw.pg === 'object') {
    for (const [path, val] of Object.entries(raw.pg as Record<string, unknown>)) {
      const m = numMap(val);
      d.pg[path] = { v: m.v || 0, t: m.t || 0, tc: m.tc || 0, e: m.e || 0, x: m.x || 0 };
    }
  }
  return d;
}

// ── التجميع للوحة الإدارة ──────────────────────────────────────────────────

export interface PageRow {
  path: string;
  views: number;
  avgSeconds: number;
  entries: number;
  exits: number;
  exitRate: number; // % من مشاهدات الصفحة اللي كانت آخر صفحة بالزيارة
}

export interface RangeSummary {
  days: number;
  visitors: number;
  newVisitors: number;
  sessions: number;
  pageViews: number;
  bounces: number;
  bounceRate: number; // %
  pagesPerSession: number;
  avgSessionSeconds: number;
  devices: { mobile: number; desktop: number };
  auth: { loggedIn: number; anonymous: number };
  referrers: Record<ReferrerKind, number>;
  referrerHosts: Array<{ host: string; sessions: number }>;
  pages: PageRow[];
  exitPages: PageRow[];
}

export interface DailyPoint {
  day: string;
  visitors: number;
  sessions: number;
  pageViews: number;
  bounces: number;
}

export interface VisitorAnalyticsReport {
  generatedAt: string;
  timezone: string;
  daily: DailyPoint[];
  ranges: { today: RangeSummary; week: RangeSummary; month: RangeSummary };
}

function pct(a: number, b: number): number {
  return b > 0 ? Math.round((a / b) * 1000) / 10 : 0;
}

export function summarizeRange(days: DayCounters[]): RangeSummary {
  const s: RangeSummary = {
    days: days.length,
    visitors: 0,
    newVisitors: 0,
    sessions: 0,
    pageViews: 0,
    bounces: 0,
    bounceRate: 0,
    pagesPerSession: 0,
    avgSessionSeconds: 0,
    devices: { mobile: 0, desktop: 0 },
    auth: { loggedIn: 0, anonymous: 0 },
    referrers: { direct: 0, google: 0, search: 0, social: 0, other: 0 },
    referrerHosts: [],
    pages: [],
    exitPages: [],
  };
  const hosts: Record<string, number> = {};
  const pages: Record<string, PageCounters> = {};
  let totalSeconds = 0;

  days.forEach((d, idx) => {
    // idx = (d - s): الزيارة أول زيارة بالفترة إذا الفجوة > idx
    for (let gap = idx + 1; gap <= MAX_GAP; gap += 1) {
      s.visitors += d.g[`g${gap}`] || 0;
    }
    s.newVisitors += d.nv;
    s.sessions += d.ss;
    s.pageViews += d.pv;
    s.bounces += d.b;
    s.devices.mobile += d.dm;
    s.devices.desktop += d.dd;
    s.auth.loggedIn += d.ssa;
    s.auth.anonymous += d.ssn;
    for (const k of Object.keys(s.referrers) as ReferrerKind[]) s.referrers[k] += d.ref[k];
    for (const [h, n] of Object.entries(d.rh)) hosts[h] = (hosts[h] || 0) + n;
    for (const [p, c] of Object.entries(d.pg)) {
      const acc = (pages[p] ||= { v: 0, t: 0, tc: 0, e: 0, x: 0 });
      acc.v += c.v;
      acc.t += c.t;
      acc.tc += c.tc;
      acc.e += c.e;
      acc.x += c.x;
      totalSeconds += c.t;
    }
  });

  s.bounces = Math.min(s.bounces, s.sessions);
  s.bounceRate = pct(s.bounces, s.sessions);
  s.pagesPerSession = s.sessions > 0 ? Math.round((s.pageViews / s.sessions) * 10) / 10 : 0;
  s.avgSessionSeconds = s.sessions > 0 ? Math.round(totalSeconds / s.sessions) : 0;
  s.referrerHosts = Object.entries(hosts)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([host, sessions]) => ({ host, sessions }));

  const rows: PageRow[] = Object.entries(pages)
    .filter(([, c]) => c.v > 0)
    .map(([path, c]) => {
      const exits = Math.max(0, Math.min(c.x, c.v));
      return {
        path,
        views: c.v,
        avgSeconds: c.tc > 0 ? Math.round(c.t / c.tc) : 0,
        entries: c.e,
        exits,
        exitRate: pct(exits, c.v),
      };
    });
  s.pages = [...rows].sort((a, b) => b.views - a.views).slice(0, 25);
  s.exitPages = [...rows]
    .filter((r) => r.exits > 0)
    .sort((a, b) => b.exits - a.exits)
    .slice(0, 10);
  return s;
}

export function buildReport(dayKeys: string[], days: DayCounters[]): VisitorAnalyticsReport {
  const n = days.length;
  return {
    generatedAt: new Date().toISOString(),
    timezone: ANALYTICS_TZ,
    daily: dayKeys.map((day, i) => ({
      day,
      visitors: days[i].uv,
      sessions: days[i].ss,
      pageViews: days[i].pv,
      bounces: Math.min(days[i].b, days[i].ss),
    })),
    ranges: {
      today: summarizeRange(days.slice(n - 1)),
      week: summarizeRange(days.slice(Math.max(0, n - 7))),
      month: summarizeRange(days),
    },
  };
}

/** اسم المجموعة: التجارب المحلية ما بتخلط أرقام الموقع الحقيقي */
export function analyticsCollection(): string {
  return process.env.NODE_ENV === 'production' ? 'visitor_stats' : 'visitor_stats_dev';
}
