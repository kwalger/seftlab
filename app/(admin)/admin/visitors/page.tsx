'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Clock, Eye, LogOut, MousePointerClick, RefreshCw, Users } from 'lucide-react';
import {
  ChartCard,
  DashboardSkeleton,
  DashboardStatCard,
  EmptyState,
  PageHeader,
} from '@/components/dashboard/ui-kit';
import { Button } from '@/components/ui/button';
import type {
  PageRow,
  RangeSummary,
  ReferrerKind,
  VisitorAnalyticsReport,
} from '@/lib/analytics/visitor-stats';

type RangeKey = 'today' | 'week' | 'month';

const RANGE_LABELS: Record<RangeKey, string> = {
  today: 'اليوم',
  week: 'آخر 7 أيام',
  month: 'آخر 30 يوم',
};

const REFERRER_LABELS: Record<ReferrerKind, string> = {
  direct: 'مباشر (رابط محفوظ أو مكتوب)',
  google: 'Google',
  search: 'محركات بحث ثانية',
  social: 'سوشال ميديا وواتساب',
  other: 'مواقع ثانية',
};

const TOOLTIP_STYLE = {
  backgroundColor: '#0A1630',
  border: '1px solid #1E325C',
  borderRadius: '10px',
  color: '#FAFBFC',
  fontSize: '12px',
};

const nf = new Intl.NumberFormat('en-US');

function fmtDuration(totalSeconds: number): string {
  if (!totalSeconds) return '—';
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  if (m === 0) return `${s} ث`;
  return s ? `${m} د ${s} ث` : `${m} د`;
}

function shortDay(day: string): string {
  const [, m, d] = day.split('-');
  return `${Number(d)}/${Number(m)}`;
}

function ShareBars({ items }: { items: Array<{ label: string; value: number; color?: string }> }) {
  const total = items.reduce((a, b) => a + b.value, 0);
  if (total === 0) {
    return <p className="text-xs text-[#526077] dark:text-[#94A3B8]">لسا ما في بيانات بهالفترة.</p>;
  }
  return (
    <ul className="space-y-3">
      {items.map((it) => {
        const pct = Math.round((it.value / total) * 100);
        return (
          <li key={it.label}>
            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
              <span className="text-[#0A1630] dark:text-[#FAFBFC]">{it.label}</span>
              <span className="font-tabular text-[#526077] dark:text-[#94A3B8]">
                {nf.format(it.value)} · {pct}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F4F9] dark:bg-[#132447]">
              <div
                className="h-full rounded-full"
                style={{ width: `${pct}%`, backgroundColor: it.color || '#2F6BFF' }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function PagesTable({ rows, mode }: { rows: PageRow[]; mode: 'pages' | 'exits' }) {
  if (rows.length === 0) {
    return <p className="text-xs text-[#526077] dark:text-[#94A3B8]">لسا ما في بيانات بهالفترة.</p>;
  }
  const th = 'px-3 py-2 text-start font-medium text-[#526077] dark:text-[#94A3B8]';
  const td = 'px-3 py-2 font-tabular text-[#0A1630] dark:text-[#FAFBFC]';
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] text-xs">
        <thead className="border-b border-[#E3E8F0] dark:border-[#1E325C]">
          <tr>
            <th className={th}>الصفحة</th>
            {mode === 'pages' ? (
              <>
                <th className={th}>مشاهدات</th>
                <th className={th}>متوسط البقاء</th>
                <th className={th}>بدأت منها</th>
                <th className={th}>نسبة الخروج</th>
              </>
            ) : (
              <>
                <th className={th}>زيارات انتهت عندها</th>
                <th className={th}>نسبة الخروج</th>
                <th className={th}>متوسط البقاء</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.path} className="border-b border-[#F1F4F9] last:border-0 dark:border-[#132447]">
              <td className={`${td} max-w-[260px] truncate`} dir="ltr" title={r.path}>
                {decodeURIComponentSafe(r.path)}
              </td>
              {mode === 'pages' ? (
                <>
                  <td className={td}>{nf.format(r.views)}</td>
                  <td className={td}>{fmtDuration(r.avgSeconds)}</td>
                  <td className={td}>{nf.format(r.entries)}</td>
                  <td className={td}>{r.exitRate}%</td>
                </>
              ) : (
                <>
                  <td className={td}>{nf.format(r.exits)}</td>
                  <td className={td}>{r.exitRate}%</td>
                  <td className={td}>{fmtDuration(r.avgSeconds)}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function decodeURIComponentSafe(p: string): string {
  try {
    return decodeURIComponent(p);
  } catch {
    return p;
  }
}

export default function AdminVisitorsPage() {
  const [report, setReport] = useState<VisitorAnalyticsReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<RangeKey>('week');
  const [devMemory, setDevMemory] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/visit', { cache: 'no-store' });
      const data = (await res.json()) as {
        ok: boolean;
        error?: string;
        storage?: string;
        report?: VisitorAnalyticsReport;
      };
      if (!data.ok || !data.report) throw new Error(data.error || 'تعذّر تحميل الإحصائيات.');
      setReport(data.report);
      setDevMemory(data.storage === 'memory-dev');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر تحميل الإحصائيات.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- أول تحميل للتقرير
    void load();
  }, [load]);

  const s: RangeSummary | null = report ? report.ranges[range] : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="زوار الموقع"
        description="مين زار seftlab.com، شو تصفّحوا، قديش قعدوا، من وين إجوا ووين طلعوا. أرقام مجمّعة بدون IP أو بيانات شخصية، وزيارات لوحة الإدارة ما بتنحسب."
        actions={
          <>
            <div className="flex rounded-[14px] border border-[#E3E8F0] p-1 dark:border-[#1E325C]">
              {(Object.keys(RANGE_LABELS) as RangeKey[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setRange(k)}
                  className={`rounded-[10px] px-3 py-1.5 text-xs font-medium transition-colors ${
                    range === k
                      ? 'bg-[#0A1630] text-white dark:bg-[#2F6BFF]'
                      : 'text-[#526077] hover:text-[#0A1630] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  {RANGE_LABELS[k]}
                </button>
              ))}
            </div>
            <Button variant="secondary" size="sm" onClick={() => void load()} className="gap-1.5">
              <RefreshCw className={`h-3.5 w-3.5 stroke-[1.5] ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث</span>
            </Button>
          </>
        }
      />

      {loading && !report ? (
        <DashboardSkeleton rows={5} />
      ) : error && !report ? (
        <EmptyState title="ما قدرنا نجيب الإحصائيات" description={error} actionLabel="جرّب مرة ثانية" onAction={() => void load()} />
      ) : report && s ? (
        <>
          {devMemory && (
            <p className="rounded-[14px] border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
              وضع التطوير: فايرستور مش شغّال محلياً، فالأرقام محفوظة بالذاكرة مؤقتاً وبتنمسح لما يرجع يشتغل السيرفر.
            </p>
          )}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <DashboardStatCard
              label="زوار فريدين"
              value={nf.format(s.visitors)}
              changeText={`${nf.format(s.newVisitors)} جديد`}
              subtitle={RANGE_LABELS[range]}
              icon={Users}
            />
            <DashboardStatCard
              label="زيارات (جلسات)"
              value={nf.format(s.sessions)}
              changeText={`${s.pagesPerSession} صفحة/زيارة`}
              changeTone="neutral"
              icon={MousePointerClick}
            />
            <DashboardStatCard
              label="مشاهدات الصفحات"
              value={nf.format(s.pageViews)}
              changeText={fmtDuration(s.avgSessionSeconds)}
              changeTone="neutral"
              subtitle="متوسط مدة الزيارة"
              icon={Eye}
            />
            <DashboardStatCard
              label="نسبة الارتداد"
              value={`${s.bounceRate}%`}
              changeText={`${nf.format(s.bounces)} زيارة`}
              changeTone="neutral"
              subtitle="زيارات طلعت بعد صفحة وحدة"
              icon={LogOut}
            />
          </div>

          <ChartCard title="الزيارات يوم بيوم" subtitle="آخر 30 يوم بتوقيت عمّان">
            <div className="h-[240px] w-full sm:h-72" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={report.daily.map((d) => ({ ...d, label: shortDay(d.day) }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#526077' }} axisLine={{ stroke: '#E3E8F0' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#526077' }} axisLine={{ stroke: '#E3E8F0' }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="pageViews" name="مشاهدات" stroke="#94A3B8" fill="#94A3B8" fillOpacity={0.15} />
                  <Area type="monotone" dataKey="sessions" name="زيارات" stroke="#0A1630" fill="#0A1630" fillOpacity={0.12} />
                  <Area type="monotone" dataKey="visitors" name="زوار" stroke="#2F6BFF" fill="#2F6BFF" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <div className="grid gap-4 lg:grid-cols-3">
            <ChartCard title="من وين إجوا" subtitle={RANGE_LABELS[range]}>
              <ShareBars
                items={(Object.keys(REFERRER_LABELS) as ReferrerKind[]).map((k) => ({
                  label: REFERRER_LABELS[k],
                  value: s.referrers[k],
                  color: k === 'google' ? '#2F6BFF' : k === 'direct' ? '#0A1630' : '#94A3B8',
                }))}
              />
              {s.referrerHosts.length > 0 && (
                <div className="mt-4 border-t border-[#E3E8F0] pt-3 dark:border-[#1E325C]">
                  <p className="mb-2 text-xs font-medium text-[#526077] dark:text-[#94A3B8]">أكثر المواقع إحالة</p>
                  <ul className="space-y-1 text-xs">
                    {s.referrerHosts.map((h) => (
                      <li key={h.host} className="flex justify-between gap-2">
                        <span dir="ltr" className="truncate text-[#0A1630] dark:text-[#FAFBFC]">{h.host}</span>
                        <span className="font-tabular text-[#526077] dark:text-[#94A3B8]">{nf.format(h.sessions)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </ChartCard>
            <ChartCard title="نوع الجهاز" subtitle="حسب الزيارات">
              <ShareBars
                items={[
                  { label: 'موبايل', value: s.devices.mobile, color: '#2F6BFF' },
                  { label: 'كمبيوتر', value: s.devices.desktop, color: '#0A1630' },
                ]}
              />
            </ChartCard>
            <ChartCard title="مسجّلين ولا زوار" subtitle="حسب الزيارات">
              <ShareBars
                items={[
                  { label: 'مسجّلين دخول', value: s.auth.loggedIn, color: '#2F6BFF' },
                  { label: 'زوار بدون حساب', value: s.auth.anonymous, color: '#94A3B8' },
                ]}
              />
            </ChartCard>
          </div>

          <ChartCard title="الصفحات اللي تصفّحوها" subtitle="المشاهدات، ووقت البقاء والصفحة ظاهرة على الشاشة">
            <PagesTable rows={s.pages} mode="pages" />
          </ChartCard>

          <ChartCard
            title="ليش طلعوا؟ صفحات الخروج"
            subtitle="الصفحات اللي انتهت عندها أكثر الزيارات. نسبة خروج عالية مع وقت بقاء قصير معناها الصفحة ما عجبتهم أو ما لقوا اللي بدهم إياه."
          >
            <PagesTable rows={s.exitPages} mode="exits" />
          </ChartCard>

          <p className="flex items-center gap-1.5 text-[11px] text-[#526077] dark:text-[#94A3B8]">
            <Clock className="h-3 w-3" />
            آخر تحديث: {new Date(report.generatedAt).toLocaleTimeString('ar-JO')} · اللي مفعّلين «عدم التتبع» بمتصفحهم ما بينحسبوا.
          </p>
        </>
      ) : null}
    </div>
  );
}
