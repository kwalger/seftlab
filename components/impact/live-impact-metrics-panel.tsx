'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowUpLeft,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  HeartHandshake,
  Info,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useLiveImpactMetrics } from '@/lib/hooks/use-live-impact-metrics';
import { useI18n } from '@/lib/i18n';
import {
  getLocalizedImpactData,
  localizePublicMetrics,
  PublicImpactMetrics,
} from '@/lib/voluntary-impact-data';

interface LiveImpactMetricsPanelProps {
  initialMetrics: PublicImpactMetrics;
  variant?: 'full' | 'compact';
}

export function LiveImpactMetricsPanel({
  initialMetrics,
  variant = 'full',
}: LiveImpactMetricsPanelProps) {
  const { locale, isEn, pick } = useI18n();
  const rawMetrics = useLiveImpactMetrics(initialMetrics);
  const metrics = localizePublicMetrics(rawMetrics, locale);
  const { transparencyDistinctions } = getLocalizedImpactData(locale);
  const isLive = metrics.sourceStatus === 'live';

  const displayedActiveOrRegistered =
    metrics.activeUsersCount ?? metrics.registeredUsersCount;

  const formattedDate = metrics.snapshotIso
    ? metrics.snapshotIso.split('T')[0]
    : '';

  const DirectionArrow = isEn ? ArrowUpRight : ArrowUpLeft;

  if (variant === 'compact') {
    return (
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Verified Real Metrics Card */}
        <div className="shadow-soft rounded-[28px] border border-[#10B981]/35 bg-white p-6 sm:p-7 lg:col-span-7 dark:border-[#10B981]/30 dark:bg-[#0A1630]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/12 px-3 py-1 text-xs font-bold text-[#047857] dark:text-[#34D399]">
              <Users className="h-3.5 w-3.5" />
              <span>
                {pick('بيانات فعلية موثقة', 'Verified Live Data')} · {metrics.stageLabel}
              </span>
            </span>
            <span className="text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              {isLive
                ? pick('متزامن مباشرة مع Firestore', 'Synced directly with Firestore')
                : pick('بيانات الجاهزية والسجلات الأساسية', 'Core readiness & baseline records')}
            </span>
          </div>

          <h3 className="mt-4 text-xl font-bold text-[#0A1630] dark:text-white">
            {pick(
              'مؤشرات المبادرة الحقيقية في مرحلة التشغيل الأولي',
              'Real Initiative Metrics in Initial Operation Stage'
            )}
          </h3>
          <p className="mt-1.5 text-xs leading-[1.8] text-[#475569] dark:text-[#CBD5E1]">
            {pick(
              'تعرض هذه البطاقة المعطيات الفعلية المتطابقة مع سجلات الإدارة والمنصة حالياً دون أي تضخيم أو خلط مع أمثلة المحاكاة.',
              'This panel presents actual operational figures matching Admin records with zero inflation or mixing with simulation examples.'
            )}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {displayedActiveOrRegistered !== null ? (
              <div className="rounded-[18px] border border-[#10B981]/25 bg-[#F0FDF4]/60 p-3.5 text-center dark:bg-[#071F18]">
                <p className="font-tabular text-2xl font-bold text-[#0A1630] dark:text-white">
                  {displayedActiveOrRegistered.toLocaleString('en-US')}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1]">
                  {pick('مستخدمون نشطون فعلياً', 'Real Active Users')}
                </p>
              </div>
            ) : (
              <div className="rounded-[18px] border border-[#10B981]/25 bg-[#F0FDF4]/60 p-3.5 text-center dark:bg-[#071F18]">
                <p className="text-lg font-bold text-[#0A1630] sm:text-xl dark:text-white">
                  {pick('التشغيل الأولي', 'Initial Stage')}
                </p>
                <p className="mt-1 text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1]">
                  {pick('المرحلة الموثقة حالياً', 'Current Verified Stage')}
                </p>
              </div>
            )}

            <div className="rounded-[18px] border border-[#10B981]/25 bg-[#F0FDF4]/60 p-3.5 text-center dark:bg-[#071F18]">
              <p className="font-tabular text-2xl font-bold text-[#0A1630] dark:text-white">
                {metrics.publishedPracticalAssignmentsCount.toLocaleString('en-US')}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1]">
                {pick('واجبات عملية منشورة حالياً', 'Published Tasks')}
              </p>
            </div>

            <div className="rounded-[18px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-center dark:border-[#1E325C] dark:bg-[#070D1F]">
              <p className="font-tabular text-2xl font-bold text-[#2F6BFF]">
                {metrics.builtInLabsCount} / {metrics.accountingCurriculumModulesCount}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1]">
                {pick('مختبرات / وحدة تطبيقية', 'Labs / Modules')}
              </p>
            </div>

            <div className="rounded-[18px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-center dark:border-[#1E325C] dark:bg-[#070D1F]">
              <p className="font-tabular text-2xl font-bold text-[#0A1630] dark:text-white">
                {pick('0 د.أ', '0 JOD')}
              </p>
              <p className="mt-1 text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1]">
                {pick('تمويل ذاتي تطوعي (مجاناً)', 'Self-Funded Free Access')}
              </p>
            </div>
          </div>

          {!isLive && (
            <p className="mt-3 text-[11px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              {pick(
                `ملاحظة شفافة: يتطابق عدد الواجبات المنشورة (${metrics.publishedPracticalAssignmentsCount}) والمختبرات (4) مع النظام الفعلي؛ وتظهر عدّادات المستخدمين النشطين مباشرة عند مصادقة الخادم أو تسجيل الدخول.`,
                `Transparency note: Published tasks (${metrics.publishedPracticalAssignmentsCount}) and 4 built-in labs match actual records; live active user counts sync directly upon authenticated session or server key.`
              )}
            </p>
          )}
        </div>

        {/* Explicit Simulation vs Real Distinction Card */}
        <div className="shadow-soft flex flex-col justify-between rounded-[28px] border border-[#F59E0B]/35 bg-white p-6 sm:p-7 lg:col-span-5 dark:border-[#F59E0B]/30 dark:bg-[#0A1630]">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B]/15 px-3 py-1 text-xs font-bold text-[#B45309] dark:text-[#FBBF24]">
              <Info className="h-3.5 w-3.5" />
              <span>
                {pick(
                  'نماذج محاكاة توضيحية · ليست بيانات تشغيلية أو مستفيدين فعليين',
                  'Illustrative Demo Models · Not Live Beneficiary Data'
                )}
              </span>
            </span>
            <h3 className="mt-4 text-lg font-bold text-[#0A1630] dark:text-white">
              {pick(
                'فصل صارم بين الواقع التطوعي وأمثلة المحاكاة',
                'Strict Separation Between Live Data and Demo Models'
              )}
            </h3>
            <ul className="mt-3 space-y-2 text-xs leading-[1.75] text-[#475569] dark:text-[#CBD5E1]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                <span>
                  {pick(
                    'قائمة المتصدرين النموذجية وبروفايلات العرض أمثلة توضيحية لشرح توثيق المهارات وليست مستفيدين فعليين.',
                    'The sample leaderboard and showcase profiles demonstrate skill verification visually and do not represent live beneficiaries.'
                  )}
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                <span>
                  {pick(
                    'الشركات النموذجية في بوابة أصحاب العمل وأرصدة الشركة الافتراضية (50,000 د.أ) نماذج محاكاة تدريبية فقط.',
                    'Sample employers on the company portal and virtual sandbox balances (50,000 JOD) are instructional simulation fixtures only.'
                  )}
                </span>
              </li>
            </ul>
          </div>

          <Link
            href="/impact#transparency"
            className="mt-5 inline-flex min-h-[44px] items-center justify-between rounded-full bg-[#F8FAFC] ps-4 pe-1.5 text-xs font-bold text-[#0A1630] transition-colors hover:bg-[#F1F5F9] dark:bg-[#070D1F] dark:text-white"
          >
            <span>
              {pick('جدول الشفافية والمطابقة الميدانية', 'Transparency & Verification Ledger')}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2F6BFF] text-white">
              <DirectionArrow className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[32px] border border-[#CBD5E1] bg-white p-6 shadow-soft sm:p-10 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-6 dark:border-[#1E325C]">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#10B981]/12 px-3.5 py-1 text-xs font-bold text-[#047857] dark:text-[#34D399]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {pick('المرحلة الحالية', 'Current Stage')}: {metrics.stageLabel}
            </span>
          </span>
          <h2 className="mt-3 text-[24px] leading-[1.25] font-bold text-[#0A1630] sm:text-[34px] dark:text-white">
            {pick(
              'الشفافية والمصداقية: مطابقة المؤشرات مع السجلات الحقيقية',
              'Transparency & Credibility: Matching Metrics to Live Records'
            )}
          </h2>
          <p className="mt-2 text-sm leading-[1.85] text-[#475569] dark:text-[#CBD5E1]">
            {pick(
              'لضمان دقة التقييم المكتبي والميداني لجائزة العمل التطوعي، ترتبط الأرقام التالية بالمعطيات الفعلية للمنصة دون مبالغة، وتُوسَم جميع الأمثلة التجريبية بوضوح بأنها ',
              'To support accurate desk and field evaluation for volunteering awards, all metrics below reflect real platform figures with zero inflation, while sample demos are labeled explicitly as '
            )}
            <strong>
              {pick(
                'نماذج محاكاة توضيحية وليست بيانات تشغيلية أو مستفيدين فعليين',
                'illustrative simulation models, not live operational beneficiary data'
              )}
            </strong>
            .
          </p>
        </div>

        <div className="rounded-[18px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs dark:border-[#1E325C] dark:bg-[#070D1F]">
          <p className="font-bold text-[#0A1630] dark:text-white">
            {pick('حالة السجلات', 'Record Status')}:{' '}
            {isLive
              ? pick('قراءة حية متطابقة مع Firestore', 'Live Firestore Sync')
              : pick('مؤشرات الجاهزية والواجبات الفعلية', 'Verified Baseline & Tasks')}
          </p>
          {formattedDate && (
            <p className="font-tabular mt-1 text-[#64748B] dark:text-[#94A3B8]">
              {pick('آخر مزامنة', 'Last synced')}: {formattedDate}
            </p>
          )}
        </div>
      </div>

      {/* Part A: Real Verified Platform Indicators */}
      <div className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#0A1630] sm:text-lg dark:text-white">
            <Users className="h-5 w-5 text-[#2F6BFF]" />
            <span>
              {pick(
                'أولاً: المعطيات الفعلية الموثقة للمنصة (مرحلة التشغيل الأولي)',
                '1. Verified Real Platform Records (Initial Operation Stage)'
              )}
            </span>
          </h3>
          <span className="rounded-full bg-[#10B981]/12 px-3 py-1 text-[11px] font-bold text-[#047857] dark:text-[#34D399]">
            {pick('بيانات حقيقية مطابقة للوحة الإدارة', 'Matches Admin Console Live Data')}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {displayedActiveOrRegistered !== null ? (
            <div className="rounded-[22px] border border-[#10B981]/30 bg-[#F0FDF4]/60 p-5 dark:border-[#10B981]/30 dark:bg-[#071F18]">
              <p className="text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                {pick('المستخدمون النشطون فعلياً', 'Real Active Users')}
              </p>
              <p className="font-tabular mt-2 text-3xl font-bold text-[#0A1630] dark:text-white">
                {displayedActiveOrRegistered.toLocaleString('en-US')}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                {metrics.registeredUsersCount !== null
                  ? pick(
                      `من أصل ${metrics.registeredUsersCount.toLocaleString('en-US')} حساباً مسجلاً فعلياً في Firestore حالياً.`,
                      `Out of ${metrics.registeredUsersCount.toLocaleString('en-US')} registered accounts stored in Firestore.`
                    )
                  : pick(
                      'حسابات فعلية نشطة مسجلة في قاعدة البيانات دون ملفات افتراضية.',
                      'Real active accounts stored in Firestore with zero mock profiles.'
                    )}
              </p>
            </div>
          ) : (
            <div className="rounded-[22px] border border-[#10B981]/30 bg-[#F0FDF4]/60 p-5 dark:border-[#10B981]/30 dark:bg-[#071F18]">
              <p className="text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                {pick('حالة التشغيل الميداني الفعلية', 'Operational Rollout Status')}
              </p>
              <p className="mt-2 text-2xl font-bold text-[#0A1630] sm:text-3xl dark:text-white">
                {pick('التشغيل الأولي', 'Initial Launch')}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                {pick(
                  'مبادرة في مرحلة الإطلاق الفعلي؛ يتزامن عدّاد المستخدمين النشطين مباشرة مع Firestore فور المصادقة أو تسجيل الدخول في الموقع.',
                  'Active launch stage; active user counters sync directly with Firestore when authenticated.'
                )}
              </p>
            </div>
          )}

          <div className="rounded-[22px] border border-[#10B981]/30 bg-[#F0FDF4]/60 p-5 dark:border-[#10B981]/30 dark:bg-[#071F18]">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
              <ClipboardCheck className="h-3.5 w-3.5" />
              <span>{pick('الواجبات العملية المنشورة حالياً', 'Published Practical Tasks')}</span>
            </p>
            <p className="font-tabular mt-2 text-3xl font-bold text-[#0A1630] dark:text-white">
              {metrics.publishedPracticalAssignmentsCount.toLocaleString('en-US')}
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
              {metrics.labSubmissionsCount !== null
                ? pick(
                    `واجبات تطبيقية منشورة بالتصحيح الآلي · التسليمات المسجلة بـ Firestore: ${metrics.labSubmissionsCount.toLocaleString('en-US')}.`,
                    `Auto-graded assignments · Logged Firestore submissions: ${metrics.labSubmissionsCount.toLocaleString('en-US')}.`
                  )
                : pick(
                    'واجبات تطبيقية فعلية منشورة ومجهزة بالتصحيح الآلي الفوري في المختبر.',
                    'Published practical assignments ready with instant in-lab auto-grading.'
                  )}
            </p>
          </div>

          <div className="rounded-[22px] border border-[#2F6BFF]/25 bg-[#F8FAFC] p-5 dark:border-[#1E325C] dark:bg-[#070D1F]">
            <p className="text-xs font-semibold text-[#2F6BFF]">
              {pick('البنية التطبيقية الجاهزة مجاناً', 'Built-in Free Lab Infrastructure')}
            </p>
            <p className="font-tabular mt-2 text-3xl font-bold text-[#0A1630] dark:text-white">
              {metrics.builtInLabsCount} {pick('مختبرات', 'Labs')} · {metrics.accountingCurriculumModulesCount}{' '}
              {pick('وحدة', 'Modules')}
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
              {pick(
                'المحاسبة، التسويق الرقمي، إدارة الأعمال، والبرمجة ببايثون مع تصحيح آلي وبروفايل مخرجات.',
                'Accounting, Digital Marketing, Business Management & Python with auto-grading & work portfolios.'
              )}
            </p>
          </div>

          <div className="rounded-[22px] border border-[#2F6BFF]/25 bg-[#F8FAFC] p-5 dark:border-[#1E325C] dark:bg-[#070D1F]">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#2F6BFF]">
              <HeartHandshake className="h-3.5 w-3.5" />
              <span>{pick('التمويل والرسوم على الطالب', 'Funding & Student Tuition')}</span>
            </p>
            <p className="font-tabular mt-2 text-2xl font-bold text-[#0A1630] sm:text-3xl dark:text-white">
              {pick('0 د.أ', '0 JOD')}
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
              {pick(
                'تمويل ذاتي تطوعي بالكامل (غير ربحي) لتوفير تكافؤ الفرص للطلبة والخريجين دون أي عوائق.',
                '100% self-funded voluntary non-profit access guaranteeing equal opportunity for every learner.'
              )}
            </p>
          </div>
        </div>

        {!isLive && (
          <p className="mt-4 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs leading-relaxed text-[#475569] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#CBD5E1]">
            {pick(
              `ملاحظة التطابق الميداني: لا تعتمد المنصة أي أرقام تقديرية؛ يظهر أعلاه العدد الفعلي للواجبات العملية المنشورة (${metrics.publishedPracticalAssignmentsCount}) والمختبرات (4)، ويظهر العدد الفعلي للمستخدمين النشطين والتسليمات في لوحة الإدارة (/admin) ومباشرة هنا فور ربط مفتاح خادم نشط أو تسجيل الدخول بحساب مفوّض.`,
              `Verification note: No estimated metrics are shown. Above reflects the exact count of published practical tasks (${metrics.publishedPracticalAssignmentsCount}) and 4 labs; real user and submission totals sync directly when authenticated.`
            )}
          </p>
        )}
      </div>

      {/* Part B: Explicit Distinction Table */}
      <div className="mt-10 border-t border-[#E2E8F0] pt-8 dark:border-[#1E325C]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-bold text-[#0A1630] sm:text-lg dark:text-white">
            <Info className="h-5 w-5 text-[#F59E0B]" />
            <span>
              {pick(
                'ثانياً: دليل الشفافية للتمييز بين السجلات الحقيقية ونماذج المحاكاة',
                '2. Transparency Guide: Separating Real Records from Demo Models'
              )}
            </span>
          </h3>
          <span className="rounded-full bg-[#F59E0B]/15 px-3 py-1 text-[11px] font-bold text-[#B45309] dark:text-[#FBBF24]">
            {pick('متوافق مع مراجعة التقييم المكتبي والميداني', 'Audit-Ready Field & Desk Verification')}
          </span>
        </div>

        <div className="space-y-3">
          {transparencyDistinctions.map((row) => (
            <div
              key={row.item}
              className="flex flex-col justify-between gap-3 rounded-[20px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-center dark:border-[#1E325C] dark:bg-[#070D1F]"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={
                      row.category === 'real'
                        ? 'rounded-full bg-[#10B981]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#047857] dark:text-[#34D399]'
                        : 'rounded-full bg-[#F59E0B]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#B45309] dark:text-[#FBBF24]'
                    }
                  >
                    {row.badge}
                  </span>
                  <h4 className="text-sm font-bold text-[#0A1630] dark:text-white">
                    {row.item}
                  </h4>
                </div>
                <p className="text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                  <strong>{pick('الطبيعة', 'Source')}:</strong> {row.nature}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-[#64748B] sm:max-w-xs dark:text-[#94A3B8]">
                {row.scope}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
