'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';
import {
  ArrowUpLeft,
  Eye,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { VisitorAnalyticsReport } from '@/lib/analytics/visitor-stats';
import { useAdminStore } from '@/store/use-admin-store';
import { useFirestoreUsers } from '@/lib/hooks/use-firestore-users';
import {
  ChartCard,
  DashboardStatCard,
  PageHeader,
} from '@/components/dashboard/ui-kit';
import { Button } from '@/components/ui/button';

export default function AdminOverviewPage() {
  const {
    users: realUsers,
    totalCount,
    loading: usersLoading,
    studentCount,
    teacherCount,
    companyCount,
    adminCount,
    userGrowthData,
    newUsersLast30Days,
    accountCounts,
    accountCountsError,
  } = useFirestoreUsers();
  const missingProfiles = accountCounts
    ? Math.max(0, accountCounts.authUsersCount - accountCounts.firestoreCount)
    : 0;

  const { approvalRequests, auditLogs } = useAdminStore();

  // أرقام الزوار الحقيقية (نفس مصدر صفحة «زوار الموقع»)
  const [visitors, setVisitors] = useState<VisitorAnalyticsReport | null>(null);
  const [visitorsState, setVisitorsState] = useState<'loading' | 'ok' | 'error'>('loading');
  useEffect(() => {
    let alive = true;
    fetch('/api/visit', { cache: 'no-store' })
      .then((r) => r.json() as Promise<{ ok: boolean; report?: VisitorAnalyticsReport }>)
      .then((d) => {
        if (!alive) return;
        if (d.ok && d.report) {
          setVisitors(d.report);
          setVisitorsState('ok');
        } else setVisitorsState('error');
      })
      .catch(() => alive && setVisitorsState('error'));
    return () => {
      alive = false;
    };
  }, []);
  const visitorValue = (n: number | undefined) =>
    visitorsState === 'ok' && n !== undefined
      ? n.toLocaleString('en-US')
      : visitorsState === 'loading'
        ? '…'
        : '—';

  const realPendingList = realUsers.filter((u) => u.status === 'بانتظار الموافقة');
  const totalPendingCount = realPendingList.length > 0 ? realPendingList.length : approvalRequests.filter((a) => a.status === 'قيد المراجعة').length;

  const roleBreakdown = [
    { role: 'الطلاب الجامعيون', count: studentCount },
    { role: 'أعضاء هيئة التدريس', count: teacherCount },
    { role: 'الشركات الموظِّفة', count: companyCount },
    { role: 'إدارة المنصة (أدمن)', count: adminCount },
  ];


  return (
    <div>
      <PageHeader
        title="النظرة العامة لإدارة المنصة"
        description="مراقبة شاملة ومباشرة لحسابات المستخدمين من Firestore، طلبات التوثيق الأكاديمي والشركات، ونشاط المختبرات الحقيقي."
        actions={
          <>
            <Link href="/admin/approvals">
              <Button variant="secondary" size="sm" className="gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>طلبات الموافقة ({totalPendingCount})</span>
              </Button>
            </Link>
            <Link href="/admin/users">
              <Button size="sm" className="gap-1.5">
                <Users className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>إدارة المستخدمين ({totalCount})</span>
              </Button>
            </Link>
          </>
        }
      />

      {((!usersLoading && missingProfiles > 0) || accountCountsError) && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
          <span>
            {accountCountsError
              ? `ما قدرنا نقرأ حسابات الدخول من Firebase Auth (${accountCountsError})، فالأرقام تحت من ملفات Firestore بس وممكن تكون أقل من الحقيقي.`
              : `في ${missingProfiles} حساب دخول بـ Firebase Auth ما إلهم ملف بـ Firestore (حسابات دخول ${accountCounts?.authUsersCount} · ملفات ${accountCounts?.firestoreCount}).`}
          </span>
          <Link href="/admin/users" className="font-semibold underline">
            مزامنة من Firebase Auth
          </Link>
        </div>
      )}

      <section aria-label="مؤشرات المنصة الكلية" className="mb-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
            مؤشرات الأداء والنمو الفعلية (مباشر من قاعدة البيانات)
          </h2>
          <span className="font-tabular text-xs text-[#526077] dark:text-[#94A3B8]">
            {usersLoading ? 'جارٍ مزامنة Firestore...' : 'أرقام حقيقية بدون بيانات تجريبية'}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashboardStatCard
            label="إجمالي المستخدمين المسجلين"
            value={totalCount.toLocaleString('en-US')}
            changeText={
              accountCounts
                ? `${accountCounts.authUsersCount} حساب دخول · ${accountCounts.firestoreCount} ملف`
                : 'من ملفات Firestore'
            }
            subtitle={`${studentCount} طلاب، ${teacherCount} معلمين، ${companyCount} شركات، ${adminCount} إدارة`}
            icon={Users}
          />
          <DashboardStatCard
            label="تسجيلات جديدة"
            value={usersLoading ? '…' : newUsersLast30Days.toLocaleString('en-US')}
            changeText="آخر 30 يوم"
            changeTone="neutral"
            subtitle="حسب تاريخ إنشاء الحساب"
            icon={UserPlus}
          />
          <Link href="/admin/visitors" className="block">
            <DashboardStatCard
              label="زوار الموقع اليوم"
              value={visitorValue(visitors?.ranges.today.visitors)}
              changeText={`${visitorValue(visitors?.ranges.week.visitors)} آخر 7 أيام`}
              subtitle={
                visitorsState === 'error'
                  ? 'تعذّر تحميل إحصائيات الزوار'
                  : 'زوار فريدين، بتوقيت عمّان'
              }
              icon={Users}
            />
          </Link>
          <Link href="/admin/visitors" className="block">
            <DashboardStatCard
              label="مشاهدات الصفحات"
              value={visitorValue(visitors?.ranges.week.pageViews)}
              changeText={`ارتداد ${visitorsState === 'ok' && visitors ? visitors.ranges.week.bounceRate : '—'}%`}
              changeTone="neutral"
              subtitle="آخر 7 أيام"
              icon={Eye}
            />
          </Link>
        </div>
      </section>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          title="نمو المستخدمين حسب الدور"
          subtitle="عدد الحسابات التراكمي بنهاية كل شهر حسب تاريخ التسجيل"
          className="lg:col-span-7"
        >
          <div className="h-[220px] sm:h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={userGrowthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E8F0" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: '#526077' }}
                  axisLine={{ stroke: '#E3E8F0' }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#526077' }}
                  axisLine={{ stroke: '#E3E8F0' }}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1630',
                    border: '1px solid #1E325C',
                    borderRadius: '10px',
                    color: '#FAFBFC',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="students"
                  name="الطلاب"
                  stroke="#2F6BFF"
                  strokeWidth={2.25}
                />
                <Line
                  type="monotone"
                  dataKey="teachers"
                  name="المعلمون"
                  stroke="#0A1630"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="companies"
                  name="الشركات"
                  stroke="#64748B"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="زوار الموقع آخر 30 يوم"
          subtitle="زوار فريدين ومشاهدات كل يوم"
          className="lg:col-span-5"
          action={
            <Link href="/admin/visitors" className="text-xs font-semibold text-[#2F6BFF] hover:underline">
              التفاصيل
            </Link>
          }
        >
          <div className="h-[220px] sm:h-64 w-full" dir="ltr">
            {visitorsState === 'ok' && visitors ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={visitors.daily.map((d) => ({
                    ...d,
                    label: `${Number(d.day.slice(8))}/${Number(d.day.slice(5, 7))}`,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3E8F0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#526077' }} axisLine={{ stroke: '#E3E8F0' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#526077' }} axisLine={{ stroke: '#E3E8F0' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A1630',
                      border: '1px solid #1E325C',
                      borderRadius: '10px',
                      color: '#FAFBFC',
                      fontSize: '12px',
                    }}
                  />
                  <Area type="monotone" dataKey="pageViews" name="مشاهدات" stroke="#94A3B8" fill="#94A3B8" fillOpacity={0.15} />
                  <Area type="monotone" dataKey="visitors" name="زوار" stroke="#2F6BFF" fill="#2F6BFF" fillOpacity={0.2} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#526077] dark:text-[#94A3B8]" dir="rtl">
                {visitorsState === 'loading' ? 'جارٍ تحميل الزوار...' : 'تعذّر تحميل إحصائيات الزوار.'}
              </div>
            )}
          </div>
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <ChartCard
          title="توزيع الأدوار على المنصة"
          subtitle="الأعداد الفعلية لكل شريحة من إجمالي الحسابات المسجلة"
          className="lg:col-span-4"
        >
          <div className="space-y-4">
            {roleBreakdown.map((item, idx) => (
              <div
                key={idx}
                className="rounded-[12px] border border-[#E3E8F0] bg-[#FAFBFC] p-4 dark:border-[#1E325C] dark:bg-[#0A1630]"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                    {item.role}
                  </span>
                  <span className="font-tabular font-bold text-[#2F6BFF]">
                    {item.count.toLocaleString('en-US')} حساب مسجل
                  </span>
                </div>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard
          title="طلبات التوثيق المعلقة"
          subtitle="معلمون وشركات بانتظار المراجعة والاعتماد"
          className="lg:col-span-4"
          action={
            <Link
              href="/admin/approvals"
              className="text-xs font-semibold text-[#2F6BFF] hover:underline"
            >
              مراجعة الكل
            </Link>
          }
        >
          <div className="space-y-3">
            {realPendingList.length > 0 ? (
              realPendingList.slice(0, 3).map((req) => (
                <div
                  key={req.id}
                  className="rounded-[12px] border border-[#E3E8F0] p-3.5 dark:border-[#1E325C]"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                      {req.name}
                    </span>
                    <span className="rounded-[6px] bg-[#2F6BFF]/10 px-2 py-0.5 text-[10px] font-semibold text-[#2F6BFF]">
                      {req.role === 'teacher' ? 'أكاديمي / معلم' : 'شركة موظِّفة'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#526077] dark:text-[#94A3B8]">
                    {req.organizationOrUniversity}
                  </p>
                  <div className="mt-2 flex justify-end">
                    <Link
                      href="/admin/approvals"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2F6BFF] hover:underline"
                    >
                      <span>فحص الطلب</span>
                      <ArrowUpLeft className="h-3 w-3 stroke-[1.5]" />
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-[12px] border border-dashed border-[#E3E8F0] p-6 text-center text-xs text-[#526077] dark:border-[#1E325C] dark:text-[#94A3B8]">
                لا توجد طلبات توثيق معلقة حالياً. كافة الحسابات معتمدة ونشطة.
              </div>
            )}
          </div>
        </ChartCard>

        <ChartCard
          title="آخر العمليات في سجل التدقيق"
          subtitle="أحدث الإجراءات الإدارية الموثقة"
          className="lg:col-span-4"
          action={
            <Link
              href="/admin/audit-log"
              className="text-xs font-semibold text-[#2F6BFF] hover:underline"
            >
              السجل الكامل
            </Link>
          }
        >
          <div className="space-y-3">
            {auditLogs.length > 0 ? (
              auditLogs.slice(0, 3).map((log) => (
                <div
                  key={log.id}
                  className="rounded-[12px] border border-[#E3E8F0] bg-[#FAFBFC] p-3.5 dark:border-[#1E325C] dark:bg-[#0A1630]"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                      {log.actionType}
                    </span>
                    <span className="font-tabular text-[10px] text-[#526077] dark:text-[#94A3B8]">
                      {log.timestamp}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#526077] dark:text-[#94A3B8]">
                    {log.targetLabel}
                  </p>
                </div>
              ))
            ) : (
              <div className="rounded-[12px] border border-dashed border-[#E3E8F0] p-6 text-center text-xs text-[#526077] dark:border-[#1E325C] dark:text-[#94A3B8]">
                لا توجد عمليات إدارية مسجلة حديثاً في سجل التدقيق.
              </div>
            )}
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
