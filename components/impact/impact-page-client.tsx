'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowUpLeft,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Calculator,
  Code2,
  FileCheck2,
  GraduationCap,
  HeartHandshake,
  Layers,
  Megaphone,
  Scale,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { LiveImpactMetricsPanel } from '@/components/impact/live-impact-metrics-panel';
import {
  getLocalizedImpactData,
  PublicImpactMetrics,
} from '@/lib/voluntary-impact-data';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';

const SCENARIO_ICONS = {
  accounting: Calculator,
  marketing: Megaphone,
  management: Target,
  python: Code2,
};

export function ImpactPageClient({
  liveMetrics,
}: {
  liveMetrics: PublicImpactMetrics;
}) {
  const { locale, isEn, pick } = useI18n();
  const DirectionArrow = isEn ? ArrowUpRight : ArrowUpLeft;

  const {
    awardImpactFramework,
    sustainabilityRoadmap,
    portfolioOutputShowcase,
    voluntaryLabScenarios,
    technicalSustainabilityPillars,
  } = getLocalizedImpactData(locale);

  return (
    <div className="bg-mesh-light relative -mt-[76px] overflow-hidden pt-[76px] dark:bg-[#070D1F]">
      <div
        aria-hidden="true"
        className="bg-grid-faint pointer-events-none absolute inset-x-0 top-0 h-[560px] dark:opacity-20"
      />

      {/* 1. HERO */}
      <section className="relative mx-auto max-w-6xl px-4 pt-10 pb-12 sm:px-6 md:pt-16 md:pb-16">
        <div className="text-center">
          <span className="glass-surface inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold text-[#2F6BFF]">
            <HeartHandshake className="h-3.5 w-3.5" />
            <span>
              {pick(
                'مبادرة تطوعية فردية مجانية · التعليم والتدريب العملي والابتكار',
                'Free Individual Voluntary Initiative · Education, Practical Training & Innovation'
              )}
            </span>
          </span>

          <h1
            className="mx-auto mt-5 max-w-4xl font-bold tracking-tight text-[#0A1630] dark:text-white"
            style={{ fontSize: 'clamp(28px, 4.4vw, 54px)', lineHeight: 1.15 }}
          >
            {pick('الأثر التطوعي والاستدامة:', 'Voluntary Impact & Sustainability:')}
            <span className="text-gradient-brand mt-1 block pb-1">
              {pick(
                'تمكين عملي مجاني وتكافؤ الفرص قبل سوق العمل.',
                'Free Hands-On Empowerment & Equal Opportunity Before Graduation.'
              )}
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-3xl text-base leading-[1.85] text-[#475569] sm:text-lg dark:text-[#CBD5E1]">
            <strong className="text-[#0A1630] dark:text-white">SEFT Lab</strong>{' '}
            {pick(
              'مبادرة تطوعية فردية مجانية غير ربحية ممولة ذاتياً، أُنشئت لسد فجوة التدريب العملي لدى طلبة الجامعات والخريجين عبر أربعة مختبرات وتصحيح آلي وبروفايل أعمال حقيقي، دون أي رسوم تدريبية أو حواجز جغرافية.',
              'is a self-funded, non-profit voluntary initiative created to bridge the hands-on training gap for university students and graduates through four interactive labs, instant auto-grading, and a verifiable output portfolio—free of tuition or geographic barriers.'
            )}
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/register" className="w-full sm:w-auto">
              <Button size="lg" className="min-h-[50px] w-full px-7 text-base font-bold sm:w-auto">
                <span>
                  {pick('ابدأ التدريب مجاناً (0 د.أ)', 'Start Free Training (0 JOD)')}
                </span>
                <DirectionArrow className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/labs" className="w-full sm:w-auto">
              <Button variant="outline" size="lg" className="min-h-[50px] w-full px-7 text-base sm:w-auto">
                <span>{pick('استكشف المختبرات الأربعة', 'Explore All 4 Labs')}</span>
              </Button>
            </Link>
            <Link href="/about" className="w-full sm:w-auto">
              <Button variant="ghost" size="lg" className="min-h-[50px] w-full px-6 text-base sm:w-auto">
                <span>{pick('عن المبادرة والمؤسس', 'About & Founder')}</span>
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 2. VOLUNTARY IMPACT & AWARD ALIGNMENT */}
      <section className="relative mx-auto max-w-6xl px-4 pb-14 sm:px-6 md:pb-20">
        <div className="mb-8 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#2F6BFF]/10 px-3.5 py-1 text-xs font-semibold text-[#2F6BFF]">
            <HeartHandshake className="h-3.5 w-3.5" />
            <span>
              {pick(
                'مرتكزات الأثر التطوعي والاستدامة (فئة الأفراد)',
                'Voluntary Impact & Sustainability Pillars (Individual Category)'
              )}
            </span>
          </span>
          <h2 className="mt-3 text-[24px] leading-[1.25] font-bold tracking-tight text-[#0A1630] sm:text-[36px] dark:text-white">
            {pick(
              'من الحاجة المجتمعية الفعلية إلى الابتكار والاستدامة ذاتية التمويل.',
              'From Verified Community Need to Self-Funded Innovation.'
            )}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
          {awardImpactFramework.map((pillar) => (
            <article
              key={pillar.code}
              className="shadow-soft flex flex-col justify-between rounded-[28px] border border-[#E2E8F0] bg-white p-6 sm:p-7 dark:border-[#1E325C] dark:bg-[#0A1630]"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-xs font-semibold text-[#2F6BFF]">
                  <span className="font-tabular">{pillar.code}</span>
                  <span>·</span>
                  <span>{pillar.criterionLabel}</span>
                </span>
                <h3 className="mt-4 text-lg font-bold text-[#0A1630] sm:text-xl dark:text-white">
                  {pillar.title}
                </h3>
                <p className="mt-2.5 text-sm leading-[1.85] text-[#475569] dark:text-[#CBD5E1]">
                  {pillar.description}
                </p>
              </div>
              <p className="mt-5 border-t border-[#E2E8F0] pt-3.5 text-xs font-semibold text-[#047857] dark:border-[#1E325C] dark:text-[#34D399]">
                {pillar.measurableEvidence}
              </p>
            </article>
          ))}
        </div>

        {/* Sustainability & Geographic Expansion Plan */}
        <div
          id="sustainability"
          className="mt-6 scroll-mt-28 rounded-[28px] border border-[#E2E8F0] bg-white p-6 shadow-soft sm:p-8 dark:border-[#1E325C] dark:bg-[#0A1630]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xl font-bold text-[#0A1630] dark:text-white">
                {pick(
                  'خطة الاستدامة والتوسع المستقبلي والنطاق الجغرافي',
                  'Sustainability Plan, Expansion & Geographic Reach'
                )}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#475569] sm:text-sm dark:text-[#CBD5E1]">
                {pick(
                  'انطلاق من المملكة الأردنية الهاشمية لتغطية المحافظات كافة عبر الويب والهاتف، بتمويل ذاتي تطوعي وبنية سحابية منخفضة الكلفة.',
                  'Launching across all governorates of Jordan via web and mobile with zero tuition and low-overhead cloud sustainability.'
                )}
              </p>
            </div>
            <span className="rounded-full bg-[#10B981]/12 px-3 py-1 text-xs font-bold text-[#047857] dark:text-[#34D399]">
              {pick('غير ربحي · 0 د.أ على المستفيد', 'Non-Profit · 0 JOD for Learners')}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {sustainabilityRoadmap.map((stage) => (
              <div
                key={stage.phase}
                className="rounded-[20px] border border-[#E2E8F0] bg-[#F8FAFC] p-5 dark:border-[#1E325C] dark:bg-[#070D1F]"
              >
                <p className="font-tabular text-xs font-bold text-[#2F6BFF]">{stage.phase}</p>
                <p className="mt-0.5 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  {stage.timeframe}
                </p>
                <h4 className="mt-2.5 text-base font-bold text-[#0A1630] dark:text-white">
                  {stage.title}
                </h4>
                <p className="mt-2 text-xs leading-[1.8] text-[#475569] dark:text-[#CBD5E1]">
                  {stage.details}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. PRACTICAL APPLICATION TO REAL WORK PORTFOLIO */}
      <section className="relative mx-auto max-w-6xl px-4 pb-16 sm:px-6 md:pb-20">
        <div className="mb-8 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#2F6BFF]/10 px-3.5 py-1 text-xs font-semibold text-[#2F6BFF]">
            <Briefcase className="h-3.5 w-3.5" />
            <span>
              {pick(
                'من المختبر التفاعلي إلى بروفايل الأعمال الحقيقي',
                'From Interactive Labs to a Verifiable Output Portfolio'
              )}
            </span>
          </span>
          <h2 className="mt-3 text-[24px] leading-[1.25] font-bold tracking-tight text-[#0A1630] sm:text-[36px] dark:text-white">
            {pick(
              'مخرجات عملية ملموسة في بروفايل الطالب أمام أصحاب العمل.',
              'Tangible Work Outputs in Every Student Portfolio.'
            )}
          </h2>
          <p className="mt-2.5 text-sm leading-[1.85] text-[#475569] sm:text-base dark:text-[#CBD5E1]">
            {pick(
              'كل مهمة ينجزها الطالب داخل المختبرات تضيف دليلاً عملياً ملموساً في ملفه العام يمكن مراجعته ومشاركته بدلاً من الاكتفاء بشهادات الحضور النظرية.',
              'Every completed assignment contributes verifiable evidence to the learner’s public profile instead of passive attendance certificates.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {portfolioOutputShowcase.map((item) => (
            <div
              key={item.id}
              className="shadow-soft flex flex-col justify-between rounded-[24px] border border-[#E2E8F0] bg-white p-5 dark:border-[#1E325C] dark:bg-[#0A1630]"
            >
              <div>
                <Link
                  href={item.labHref}
                  className="inline-block rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-[11px] font-bold text-[#2F6BFF] hover:bg-[#2F6BFF] hover:text-white"
                >
                  {item.labTitle}
                </Link>
                <h3 className="mt-3 text-base font-bold text-[#0A1630] dark:text-white">
                  {item.outputTitle}
                </h3>
                <p className="mt-2 text-xs leading-[1.8] text-[#475569] dark:text-[#CBD5E1]">
                  {item.outputDetails}
                </p>
              </div>
              <p className="mt-4 border-t border-[#E2E8F0] pt-3 text-[11px] font-semibold text-[#047857] dark:border-[#1E325C] dark:text-[#34D399]">
                {item.evidenceExample}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. VOLUNTARY & COMMUNITY LAB SCENARIOS */}
      <section className="relative mx-auto max-w-6xl px-4 pb-16 sm:px-6 md:pb-24">
        <div className="mb-8 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#2F6BFF]/10 px-3.5 py-1 text-xs font-semibold text-[#2F6BFF]">
            <Layers className="h-3.5 w-3.5" />
            <span>
              {pick(
                'سيناريوهات تطبيقية تخدم العمل التطوعي وسوق العمل معاً',
                'Applied Scenarios Serving Volunteering & Careers Together'
              )}
            </span>
          </span>
          <h2 className="mt-3 text-[24px] leading-[1.25] font-bold tracking-tight text-[#0A1630] sm:text-[36px] dark:text-white">
            {pick(
              'كيف توظَّف مهارات المختبرات الأربعة في المبادرات المجتمعية؟',
              'How Are the 4 Lab Skills Applied to Social Initiatives?'
            )}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {voluntaryLabScenarios.map((scenario) => {
            const Icon = SCENARIO_ICONS[scenario.id];
            return (
              <article
                key={scenario.id}
                className="shadow-soft flex flex-col justify-between rounded-[28px] border border-[#E2E8F0] bg-white p-6 sm:p-7 dark:border-[#1E325C] dark:bg-[#0A1630]"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#F1F5F9] py-1 ps-1.5 pe-3.5 text-xs font-semibold text-[#0A1630] dark:bg-[#070D1F] dark:text-white">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2F6BFF] text-white">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span>{scenario.labTitle}</span>
                    </span>
                    <Link
                      href={scenario.labHref}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F6BFF] hover:underline"
                    >
                      <span>{pick('تفاصيل المختبر', 'Lab Overview')}</span>
                      <DirectionArrow className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  <h3 className="mt-4 text-lg font-bold text-[#0A1630] sm:text-xl dark:text-white">
                    {pick('تطبيق مجتمعي:', 'Civic Case:')} {scenario.voluntaryTitle}
                  </h3>
                  <p className="mt-2 text-sm leading-[1.85] text-[#475569] dark:text-[#CBD5E1]">
                    {scenario.voluntaryDesc}
                  </p>

                  <div className="mt-4 rounded-[18px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-[#1E325C] dark:bg-[#070D1F]">
                    <p className="text-[11px] font-bold text-[#2F6BFF]">
                      {pick(
                        'التطبيق المهني المقابل داخل نفس المختبر',
                        'Parallel Market Exercise Inside the Same Lab'
                      )}
                    </p>
                    <p className="mt-1 text-xs leading-[1.7] text-[#475569] dark:text-[#CBD5E1]">
                      {scenario.commercialCounterpart}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4 text-xs dark:border-[#1E325C]">
                  <span className="font-semibold text-[#047857] dark:text-[#34D399]">
                    {pick('المخرج التطبيقي:', 'Deliverable:')} {scenario.deliverable}
                  </span>
                  {scenario.directInteractiveHref && (
                    <Link
                      href={scenario.directInteractiveHref}
                      className="font-semibold text-[#2F6BFF] hover:underline"
                    >
                      {pick('فتح المختبر الذكي', 'Open Smart Lab')}
                    </Link>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 5. TRANSPARENCY & VERIFIED LIVE METRICS */}
      <section
        id="transparency"
        className="relative mx-auto max-w-6xl scroll-mt-28 px-4 pb-16 sm:px-6 md:pb-24"
      >
        <LiveImpactMetricsPanel initialMetrics={liveMetrics} variant="full" />
      </section>

      {/* 6. TECHNICAL READINESS FOR SUSTAINABILITY */}
      <section className="px-3 pb-16 sm:px-5 md:pb-24">
        <div className="mx-auto max-w-[1240px] rounded-[36px] bg-[#0A1630] px-6 py-12 text-white sm:px-10 md:py-16">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#93C5FD]">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>
                {pick(
                  'جاهزية البنية التقنية لاستدامة الأثر التطوعي وتوسّعه',
                  'Technical Infrastructure for Sustainable Impact & Scaling'
                )}
              </span>
            </span>
            <h2 className="mt-4 text-[24px] leading-[1.2] font-bold sm:text-[36px]">
              {pick(
                'بنية رقمية خفيفة تضمن استمرار المجانية والتمويل الذاتي دون أعباء تشغيلية.',
                'Lightweight Digital Architecture Keeping Free Voluntary Access Sustainable.'
              )}
            </h2>
            <p className="mt-3 text-sm leading-[1.85] text-[#CBD5E1] sm:text-base">
              {pick(
                'صُممت المبادرة لتعمل بثبات وكفاءة على الهواتف والحواسيب مع نظام تصحيح آلي وتوثيق رسمي يتيح التوسع المجاني للطلبة والجامعات.',
                'Engineered for mobile and desktop resilience with client-side execution, instant grading, and verifiable reports that scale sustainably.'
              )}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
            {technicalSustainabilityPillars.map((item) => (
              <div
                key={item.code}
                className="rounded-[24px] border border-white/10 bg-white/[0.04] p-6"
              >
                <span className="font-tabular text-xs font-bold tracking-widest text-[#93C5FD]">
                  {item.code} · {pick('البنية التقنية', 'Technical Pillar')}
                </span>
                <h3 className="mt-2.5 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-[1.8] text-[#CBD5E1]">
                  {item.description}
                </p>
                <p className="mt-4 border-t border-white/10 pt-3 text-xs font-semibold text-[#34D399]">
                  {pick('أثر الاستدامة:', 'Sustainability Impact:')} {item.benefitForImpact}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/teacher">
              <Button size="lg" className="min-h-[48px]">
                <span>
                  {pick(
                    'استكشف نظام الشعب والتصحيح الآلي',
                    'Explore Sections & Auto-Grading'
                  )}
                </span>
                <DirectionArrow className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/lab/accounting">
              <Button
                variant="outline"
                size="lg"
                className="min-h-[48px] border-white/25 bg-white/5 text-white hover:border-white hover:bg-white/15 hover:text-white dark:bg-white/5"
              >
                <span>
                  {pick('معاينة مختبر المحاسبة الذكي', 'Open Smart Accounting Lab')}
                </span>
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 7. GOVERNANCE LINKS FOOTER BLOCK */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 md:pb-24">
        <div className="rounded-[28px] border border-[#E2E8F0] bg-white p-6 sm:p-8 dark:border-[#1E325C] dark:bg-[#0A1630]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-[#0A1630] sm:text-xl dark:text-white">
                {pick(
                  'الحوكمة والوثائق المرجعية للمبادرة',
                  'Initiative Governance & Reference Documentation'
                )}
              </h2>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#CBD5E1]">
                {pick(
                  'كافة السياسات القانونية، ضوابط المحاكاة، وبيانات الشفافية متاحة للمراجعة المكتبية والميدانية.',
                  'All governance policies, simulation guardrails, and transparency records are publicly accessible for review.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/about">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-[#2F6BFF]" />
                  <span>{pick('عن المبادرة والمؤسس', 'About & Founder')}</span>
                </Button>
              </Link>
              <Link href="/privacy">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#2F6BFF]" />
                  <span>{pick('سياسة الخصوصية', 'Privacy Policy')}</span>
                </Button>
              </Link>
              <Link href="/terms">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Scale className="h-3.5 w-3.5 text-[#2F6BFF]" />
                  <span>{pick('الشروط والأحكام', 'Terms & Conditions')}</span>
                </Button>
              </Link>
              <Link href="/disclaimer">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <FileCheck2 className="h-3.5 w-3.5 text-[#2F6BFF]" />
                  <span>{pick('إخلاء المسؤولية والنزاهة', 'Disclaimer & Integrity')}</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
