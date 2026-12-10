'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

/**
 * نبضة زوار خفيفة (بدون مكتبات ولا تتبّع خارجي).
 * بتبعت: المسار، موقع الإحالة (الدومين بس)، نوع الجهاز، رقم الصفحة بالزيارة،
 * ووقت البقاء والصفحة ظاهرة. هوية الزيارة محفوظة بـ sessionStorage وما بتطلع
 * من المتصفح. Do Not Track بيوقفها كلها.
 */

const URL_ = '/api/visit';
const SS_KEY = 'sl_vs'; // الزيارة الحالية
const LS_KEY = 'sl_vl'; // آخر نشاط (لحساب الزوار الفريدين)

interface Visit {
  id: string;
  n: number; // عدد الصفحات بالزيارة
  st: number; // بداية الزيارة
  lp?: string; // آخر صفحة
  lt?: number; // وقت فتح آخر صفحة
}

interface Current {
  p: string;
  t0: number;
  acc: number; // ثواني ظاهرة ما انبعتت
  vis: number | null;
  sent: boolean;
}

let cur: Current | null = null;
let bound = false;

const secs = (ms: number) => Math.max(0, Math.round(ms / 1000));

function send(data: Record<string, unknown>) {
  try {
    const body = JSON.stringify(data);
    if (!navigator.sendBeacon?.(URL_, body)) {
      fetch(URL_, { method: 'POST', body, keepalive: true }).catch(() => {});
    }
  } catch {
    // ما بنكسر الصفحة عشان إحصائية
  }
}

function blocked(): boolean {
  const n = navigator as Navigator & { globalPrivacyControl?: boolean };
  const w = window as Window & { doNotTrack?: string };
  return n.doNotTrack === '1' || w.doNotTrack === '1' || n.globalPrivacyControl === true;
}

function visibleSeconds(c: Current, now: number): number {
  return secs(c.acc + (c.vis !== null ? now - c.vis : 0));
}

/** الصفحة اختفت (تبديل تاب، سكّر، طلع): ابعت الوقت الظاهر لهلأ */
function flush() {
  if (!cur) return;
  const now = Date.now();
  const u = visibleSeconds(cur, now);
  cur.acc = 0;
  cur.vis = null;
  if (u === 0 && cur.sent) return;
  send({ t: 'l', p: cur.p, a: secs(now - cur.t0), u, f: cur.sent ? 0 : 1 });
  cur.sent = true;
}

function track(path: string) {
  if (cur && cur.p === path) return; // StrictMode / نفس الصفحة
  const now = Date.now();
  let v: Visit | null = null;
  try {
    v = JSON.parse(sessionStorage.getItem(SS_KEY) || 'null') as Visit | null;
  } catch {
    v = null;
  }
  const first = !v;
  if (!v) {
    v = { id: Math.random().toString(36).slice(2, 10), n: 0, st: now };
  }
  v.n += 1;

  const msg: Record<string, unknown> = { t: 'v', p: path, n: v.n };
  if (first) {
    let ref = '';
    try {
      const r = document.referrer ? new URL(document.referrer) : null;
      if (r && r.host !== location.host) ref = r.hostname;
    } catch {
      ref = '';
    }
    let last = -1;
    try {
      const l = Number(localStorage.getItem(LS_KEY));
      if (l > 0) last = secs(now - l);
    } catch {
      last = -1;
    }
    msg.r = ref;
    msg.ls = last;
    msg.d =
      matchMedia('(max-width: 767px)').matches || /Mobi|Android|iPhone/i.test(navigator.userAgent)
        ? 'm'
        : 'd';
  } else {
    msg.sa = secs(now - v.st);
    if (v.lp) {
      msg.pp = v.lp;
      msg.pa = secs(now - (v.lt || now));
      // نفس التاب (تنقّل داخل التطبيق): الوقت اللي ما انبعت للصفحة السابقة
      if (cur && cur.p === v.lp) {
        msg.pd = visibleSeconds(cur, now);
        msg.pf = cur.sent ? 0 : 1;
      }
    }
  }
  send(msg);

  v.lp = path;
  v.lt = now;
  try {
    sessionStorage.setItem(SS_KEY, JSON.stringify(v));
    localStorage.setItem(LS_KEY, String(now));
  } catch {
    // تخزين ممنوع: بنكمّل بدونه
  }
  cur = {
    p: path,
    t0: now,
    acc: 0,
    vis: document.visibilityState === 'visible' ? now : null,
    sent: false,
  };
}

export function VisitorBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || blocked()) return;
    if (pathname.startsWith('/admin')) {
      // لوحة الإدارة ما بتنحسب: سكّر وقت الصفحة السابقة
      flush();
      cur = null;
      return;
    }
    track(pathname);
    if (bound) return;
    bound = true;
    document.addEventListener('visibilitychange', () => {
      if (!cur) return;
      if (document.visibilityState === 'hidden') flush();
      else cur.vis = Date.now();
    });
    window.addEventListener('pagehide', flush);
  }, [pathname]);

  return null;
}
