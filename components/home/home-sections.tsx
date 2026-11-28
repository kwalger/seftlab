'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpLeft,
  ArrowUpRight,
  Briefcase,
  Calculator,
  Check,
  CheckCircle2,
  Code2,
  FileText,
  Globe2,
  GraduationCap,
  HeartHandshake,
  Info,
  Megaphone,
  Plus,
  Scale,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { COMPANY_PARTNERS } from '@/data/mock-data';
import { HOME_FAQS, HOME_FAQS_EN } from '@/lib/seo/json-ld';
import { LiveWorkbookLab } from '@/components/home/live-workbook-lab';
import { Reveal } from '@/components/home/reveal';
import { useLiveImpactMetrics } from '@/lib/hooks/use-live-impact-metrics';
import {
  DEFAULT_PUBLIC_IMPACT_METRICS,
  getLocalizedImpactData,
  localizePublicMetrics,
  PublicImpactMetrics,
} from '@/lib/voluntary-impact-data';
import { RadarChart } from '@/components/shared/radar-chart';
import {
  FOUNDER_ENGLISH_TITLE,
  FOUNDER_NAME,
  FOUNDER_TITLE,
  FounderPortrait,
} from '@/components/legal/founder-portrait';
import { Button } from '@/components/ui/button';
import {
  AccountingScalePreview,
  MarketingGrowthPreview,
  ManagementBreakEvenPreview,
  PythonCodePreview,
  TeacherAutoGradingIllustration,
} from '@/components/home/home-illustrations';
import { HeroStudentScene } from '@/components/home/hero-student-scene';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';

const DEMO_RADAR = [
  { axis: 'المحاسبة', value: 92 },
  { axis: 'التسويق', value: 78 },
  { axis: 'الإدارة', value: 84 },
  { axis: 'بايثون', value: 96 },
  { axis: 'التحليل', value: 94 },
  { axis: 'القرار', value: 86 },
];

const DEMO_RADAR_EN = [
  { axis: 'Accounting', value: 92 },
  { axis: 'Marketing', value: 78 },
  { axis: 'Management', value: 84 },
  { axis: 'Python', value: 96 },
  { axis: 'Analytics', value: 94 },
  { axis: 'Strategy', value: 86 },
];

const SEFT_FRAMEWORK = [
  {
    letter: 'S',
    en: 'Skills',
    ar: 'مهارات عملية',
    enTitle: 'Practical Skills',
    desc: 'جداول محاسبية وتحليلية مجانية تطبق فيها المفاهيم بيدك بدلاً من الحفظ النظري.',
    enDesc: 'Free accounting workbooks and analytical simulators where you practice concepts hands-on instead of passive memorization.',
    audience: 'سد فجوة التطبيق العملي',
    enAudience: 'Bridging the Practical Gap',
  },
  {
    letter: 'E',
    en: 'Experience',
    ar: 'خبرة موثقة',
    enTitle: 'Documented Experience',
    desc: 'محاكاة تطبيقية للشركات والمبادرات تمنحك سجل إنجازات وأرقام قبل التخرج.',
    enDesc: 'Applied business and civic simulations that build an output-backed record of achievements before graduation.',
    audience: 'تمكين الطالب والخريج',
    enAudience: 'Empowering Students & Graduates',
  },
  {
    letter: 'F',
    en: 'Future',
    ar: 'مستقبل وأثر',
    enTitle: 'Future & Impact',
    desc: 'أثر مجتمعي وتنموي يخدم الجمعيات وسوق العمل، مع ربط بالجامعات وجهات التوظيف كقيمة مضافة.',
    enDesc: 'Sustainable civic and career value serving youth initiatives and connecting graduates directly with employers.',
    audience: 'أثر مجتمعي ومهني',
    enAudience: 'Social & Career Value',
  },
  {
    letter: 'T',
    en: 'Training',
    ar: 'تدريب متدرج',
    enTitle: 'Structured Training',
    desc: 'مشاريع مقسمة على مراحل واضحة مع تصحيح آلي فوري وإدارة شعب وإشراف الأساتذة.',
    enDesc: 'Multi-stage practical assignments featuring instant auto-grading, course sections, and instructor supervision.',
    audience: 'نتائج سريعة وموثقة',
    enAudience: 'Fast Verified Outcomes',
  },
];

const ROADMAP_STATUS = [
  {
    ar: 'أنجزنا',
    en: 'Done',
    dot: 'bg-[#10B981] text-white',
    badge: 'bg-[#10B981]/12 text-[#047857] dark:text-[#34D399]',
  },
  {
    ar: 'نبني الآن',
    en: 'Building now',
    dot: 'bg-[#2F6BFF] text-white',
    badge: 'bg-[#2F6BFF]/10 text-[#2F6BFF] dark:text-[#93C5FD]',
  },
  {
    ar: 'التالي',
    en: 'Next',
    dot: 'bg-[#E2E8F0] text-[#475569] dark:bg-[#1E325C] dark:text-[#CBD5E1]',
    badge: 'bg-[#F1F5F9] text-[#475569] dark:bg-[#070D1F] dark:text-[#CBD5E1]',
  },
];

const SDG_GOALS = [
  { n: 4, color: '#C5192D', ar: 'التعليم الجيد', en: 'Quality Education' },
  { n: 8, color: '#A21942', ar: 'العمل اللائق ونمو الاقتصاد', en: 'Decent Work & Economic Growth' },
];

/** Real platform numbers only, no estimates. */
function HomeStatsBar({ initialMetrics }: { initialMetrics: PublicImpactMetrics }) {
  const { locale, pick } = useI18n();
  const metrics = localizePublicMetrics(useLiveImpactMetrics(initialMetrics), locale);
  const activeUsers = metrics.activeUsersCount;
  const users = activeUsers ?? metrics.registeredUsersCount;

  const items = [
    users !== null
      ? {
          value: users.toLocaleString('en-US'),
          label:
            activeUsers !== null
              ? pick('مستخدم نشط', 'active users')
              : pick('مستخدم مسجّل', 'registered users'),
        }
      : {
          value: pick('قيد الإطلاق', 'Launching'),
          label: pick('المرحلة الحالية', 'current stage'),
        },
    { value: String(metrics.builtInLabsCount), label: pick('مختبرات تفاعلية', 'interactive labs') },
    {
      value: String(metrics.accountingCurriculumModulesCount),
      label: pick('وحدة تعليمية', 'learning modules'),
    },
    { value: pick('0 د.أ', '0 JOD'), label: pick('رسوم على الطالب', 'student fees') },
  ];

  return (
    <div className="animate-fade-up mt-14 md:mt-20" style={{ animationDelay: '300ms' }}>
      <div className="grid grid-cols-2 overflow-hidden rounded-[24px] border border-[#E2E8F0] bg-white lg:grid-cols-4 dark:border-[#1E325C] dark:bg-[#0A1630]">
        {items.map((item, idx) => (
          <div
            key={item.label}
            className={cn(
              'px-4 py-5 text-center sm:px-6 sm:py-6',
              idx % 2 === 1 && 'border-s border-[#E2E8F0] dark:border-[#1E325C]',
              idx >= 2 && 'border-t border-[#E2E8F0] lg:border-t-0 dark:border-[#1E325C]',
              idx === 2 && 'lg:border-s'
            )}
          >
            <p className="font-tabular text-2xl font-bold text-[#0A1630] sm:text-3xl dark:text-white">
              {item.value}
            </p>
            <p className="mt-1 text-xs font-medium text-[#64748B] sm:text-sm dark:text-[#94A3B8]">
              {item.label}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
        {pick('أرقام حقيقية من المنصة', 'Real numbers from the platform')} · {metrics.stageLabel} ·{' '}
        <Link href="/impact#transparency" className="font-semibold text-[#2F6BFF] hover:underline">
          {pick('كيف نحسبها', 'How we count')}
        </Link>
      </p>
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  text,
  dark = false,
  center = false,
}: {
  eyebrow: string;
  title: string;
  text?: string;
  dark?: boolean;
  center?: boolean;
}) {
  return (
    <div className={cn('max-w-2xl', center && 'mx-auto text-center')}>
      <span
        className={cn(
          'inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold',
          dark
            ? 'bg-white/10 text-[#93C5FD]'
            : 'bg-[#2F6BFF]/10 text-[#2F6BFF] dark:bg-[#2F6BFF]/20 dark:text-[#93C5FD]'
        )}
      >
        {eyebrow}
      </span>
      <h2
        className={cn(
          'mt-4 text-[26px] leading-[1.2] font-bold tracking-tight sm:text-[38px]',
          dark ? 'text-white' : 'text-[#0A1630] dark:text-white'
        )}
      >
        {title}
      </h2>
      {text && (
        <p
          className={cn(
            'mt-3 text-base leading-[1.8]',
            dark ? 'text-[#CBD5E1]' : 'text-[#475569] dark:text-[#CBD5E1]'
          )}
        >
          {text}
        </p>
      )}
    </div>
  );
}

const LAB_CARDS = [
  {
    id: 'accounting',
    icon: Calculator,
    label: 'المحاسبة المالية',
    enLabel: 'Financial Accounting',
    title: 'جداول العمل والقيود والميزانية',
    enTitle: 'Workbooks, Journals & Statements',
    text: '12 درساً مشروحاً مع مشروع جداول عملي من 3 مراحل يبني فهمك بالأرقام.',
    enText: '12 guided lessons paired with a 3-stage interactive spreadsheet workbook to master double-entry accounting.',
    preview: <AccountingScalePreview />,
    span: 'lg:col-span-7',
    featured: true,
  },
  {
    id: 'marketing',
    icon: Megaphone,
    label: 'التسويق الرقمي',
    enLabel: 'Digital Marketing',
    title: 'النمو واقتصاديات الحملات',
    enTitle: 'Growth & Campaign Economics',
    text: 'اضبط السعر والميزانية وقِس العائد وتكلفة الاستحواذ عملياً.',
    enText: 'Allocate budgets, set pricing, and measure CAC and ROI% in realistic interactive scenarios.',
    preview: <MarketingGrowthPreview />,
    span: 'lg:col-span-5',
    featured: false,
  },
  {
    id: 'management',
    icon: Target,
    label: 'إدارة الأعمال',
    enLabel: 'Business Management',
    title: 'نقطة التعادل واتخاذ القرار',
    enTitle: 'Break-Even & Executive Decisions',
    text: 'حلّل التكاليف الثابتة والمتغيرة وقس أثر القرارات التشغيلية.',
    enText: 'Analyze fixed and variable costs, simulate operational decisions, and chart break-even thresholds.',
    preview: <ManagementBreakEvenPreview />,
    span: 'lg:col-span-5',
    featured: false,
  },
  {
    id: 'python',
    icon: Code2,
    label: 'البرمجة والبيانات',
    enLabel: 'Python & Data',
    title: 'بايثون لتحليل الأعمال',
    enTitle: 'Python for Business Analytics',
    text: 'اكتب كودك داخل المتصفح لاختبار دوال تحليل الإيرادات والأرباح.',
    enText: 'Write and execute Python directly in-browser to automate revenue, profit, and social dataset calculations.',
    preview: <PythonCodePreview />,
    span: 'lg:col-span-7',
    featured: false,
  },
];

export function HomeSections({
  liveMetrics = DEFAULT_PUBLIC_IMPACT_METRICS,
}: {
  liveMetrics?: PublicImpactMetrics;
}) {
  const { allStudents } = useAppStore();
  const { locale, isEn, pick } = useI18n();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const DirectionArrow = isEn ? ArrowUpRight : ArrowUpLeft;

  const {
    awardImpactFramework,
    sustainabilityRoadmap,
    portfolioOutputShowcase,
  } = getLocalizedImpactData(locale);

  const featuredStudents = [...allStudents]
    .filter((s) => s.isPublicToCompanies)
    .sort((a, b) => b.totalXp - a.totalXp)
    .slice(0, 4);

  const problemPillar = awardImpactFramework[0];
  const impactPillars = awardImpactFramework.slice(1);

  const faqs = isEn ? HOME_FAQS_EN : HOME_FAQS;
  const radarData = isEn ? DEMO_RADAR_EN : DEMO_RADAR;

  return (
    <div className="bg-[#F8FAFC] dark:bg-[#070D1F]">
      {/* =====================================================
          1. HERO — SEFT LAB 2027 SPLIT LAYOUT
          ===================================================== */}
      <section
        className="relative -mt-[76px] overflow-hidden pt-[76px]"
        aria-label={pick(
          'منصة SEFT Lab — المختبرات التطبيقية العالمية',
          'SEFT Lab — Global Practical Interactive Labs'
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(47,107,255,0.14) 0%, transparent 70%), linear-gradient(180deg,#EEF4FF 0%,#F8FAFC 55%,#F8FAFC 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="bg-grid-faint pointer-events-none absolute inset-x-0 top-0 h-full opacity-60 dark:[display:none]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden dark:block"
          style={{
            background:
              'radial-gradient(ellipse 80% 50% at 50% 0%, rgba(47,107,255,0.18) 0%, transparent 70%)',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 pb-16 sm:px-6 md:pb-24 lg:px-8">
          <div
            dir="ltr"
            className="animate-fade-up flex items-center justify-center pt-12 md:pt-16"
          >
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#CBD5E1]/60 bg-white/80 px-4 py-1.5 text-[11px] font-bold tracking-widest shadow-sm backdrop-blur-sm dark:border-[#1E325C] dark:bg-[#0A1630]/80">
              <Globe2 className="h-3.5 w-3.5 text-[#2F6BFF]" />
              <span className="text-[#0A1630] dark:text-[#E2E8F0]">SEFTLAB.COM</span>
              <span className="text-[#CBD5E1]">|</span>
              <span className="text-[#2F6BFF] uppercase tracking-widest">
                SKILLS · EXPERIENCE · FUTURE · TRAINING
              </span>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 items-center gap-8 lg:mt-10 lg:grid-cols-2 lg:gap-12">
            <div className="order-1 text-center lg:text-start">
              <h1
                className="animate-fade-up font-bold tracking-tight text-[#0A1630] dark:text-white"
                style={{
                  fontSize: 'clamp(28px, 3.6vw, 48px)',
                  lineHeight: 1.2,
                  animationDelay: '60ms',
                }}
              >
                <span>{pick('تدرّب على شغل حقيقي.', 'Train on real work.')}</span>
                <span className="text-gradient-brand mt-1 block pb-1">
                  {pick('ابنِ سجلاً يثبت مهارتك.', 'Build a record that proves your skills.')}
                </span>
              </h1>

              <p
                className="animate-fade-up mx-auto mt-4 max-w-md text-lg leading-[1.75] text-[#475569] lg:mx-0 dark:text-[#CBD5E1]"
                style={{ animationDelay: '120ms' }}
              >
                {pick(
                  'مبادرة تطوعية مجانية للطلاب والخريجين في الأردن.',
                  'A free volunteer initiative for students and graduates in Jordan.'
                )}
              </p>

              <div
                className="animate-fade-up mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start"
                style={{ animationDelay: '180ms' }}
              >
                <Link href="/register" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="min-h-[56px] w-full px-10 text-lg font-bold shadow-md sm:w-auto"
                  >
                    <span>{pick('ابدأ التدريب مجاناً', 'Start Training Free')}</span>
                    <DirectionArrow className="h-4 w-4 stroke-[2.5]" />
                  </Button>
                </Link>
                <Link
                  href="#live-lab"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2F6BFF] underline-offset-4 hover:underline"
                >
                  <span>{pick('أو جرّب المختبر بدون تسجيل', 'or try the lab without signing up')}</span>
                  <DirectionArrow className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div
                className="animate-fade-up mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-medium text-[#64748B] lg:justify-start dark:text-[#94A3B8]"
                style={{ animationDelay: '240ms' }}
              >
                {(isEn
                  ? ['100% Free Forever', '4 Auto-Graded Labs', 'Mobile & Desktop']
                  : ['مجاني 100%', '4 مختبرات وتصحيح آلي', 'الهاتف والكمبيوتر']
                ).map((t) => (
                  <span key={t} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                    <span>{t}</span>
                  </span>
                ))}
              </div>
            </div>

            <div
              className="animate-fade-up order-2"
              style={{ animationDelay: '80ms' }}
            >
              <HeroStudentScene />
            </div>
          </div>

          <HomeStatsBar initialMetrics={liveMetrics} />
        </div>
      </section>

      {/* 2. THE PROBLEM (merged with the SEFT pillars) */}
      <section
        aria-label={pick('المشكلة وكيف نعالجها', 'The problem and how we address it')}
        className="px-3 py-12 sm:px-5 md:py-20"
      >
        <Reveal className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[36px] bg-[#0A1630] px-5 py-14 sm:px-10 md:py-20">
          <div
            aria-hidden="true"
            className="absolute -top-28 end-0 h-72 w-72 rounded-full bg-[#2F6BFF]/25 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-6xl grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <SectionHeading
                dark
                eyebrow={pick('01 · المشكلة', '01 · The problem')}
                title={pick(
                  'الطالب يتخرّج بشهادة، لكن بدون شغل يقدر يثبته.',
                  'Graduates leave with a degree, but no work they can prove.'
                )}
                text={problemPillar?.description}
              />
              <figure className="mt-8 rounded-[24px] border border-white/10 bg-white/[0.05] p-6">
                <p className="font-tabular text-5xl font-bold text-white sm:text-6xl">21.2%</p>
                <figcaption className="mt-2 text-sm leading-[1.8] text-[#CBD5E1]">
                  {pick(
                    'معدل البطالة بين الأردنيين (15 سنة فأكثر).',
                    'Unemployment rate among Jordanians (aged 15+).'
                  )}
                  <span className="mt-2 block text-xs font-semibold text-[#93C5FD]">
                    {pick(
                      'المصدر: دائرة الإحصاءات العامة، مسح قوة العمل، الربع الرابع 2025',
                      'Source: Department of Statistics, Labour Force Survey, Q4 2025'
                    )}
                  </span>
                </figcaption>
              </figure>
            </div>

            <div className="lg:col-span-6">
              <p className="text-sm font-bold text-[#93C5FD]">
                {pick('كيف تعالجها SEFT Lab', 'How SEFT Lab addresses it')}
              </p>
              <ul className="mt-4 space-y-3">
                {SEFT_FRAMEWORK.map((item) => (
                  <li
                    key={item.letter}
                    className="flex items-start gap-4 rounded-[20px] border border-white/10 bg-white/[0.04] p-4"
                  >
                    <span className="font-tabular flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#2F6BFF] text-xl font-bold text-white">
                      {item.letter}
                    </span>
                    <div>
                      <h3 className="text-base font-bold text-white">
                        {isEn ? item.enTitle : item.ar}
                      </h3>
                      <p className="mt-1 text-sm leading-[1.75] text-[#CBD5E1]">
                        {isEn ? item.enDesc : item.desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
              <Link
                href="/about"
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#93C5FD] hover:text-white"
              >
                <span>{pick('قصة المبادرة والمؤسس', 'Initiative & founder story')}</span>
                <DirectionArrow className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 3. THE SOLUTION — LIVE LAB, NO SIGN-UP */}
      <section id="live-lab" className="scroll-mt-24 py-12 md:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal>
            <SectionHeading
              center
              eyebrow={pick('02 · الحل: منتج حي', '02 · The solution: a live product')}
              title={pick('جرّبه بنفسك الآن، بدون تسجيل.', 'Try it yourself now, no sign-up.')}
              text={pick(
                'تمرين حقيقي من مختبر المحاسبة. اختر البنود الصحيحة، والمختبر يصحّح لك فوراً.',
                'A real exercise from the accounting lab. Pick the right items and the lab grades you instantly.'
              )}
            />
          </Reveal>
          <Reveal className="mt-10">
            <LiveWorkbookLab />
          </Reveal>
        </div>
      </section>

      {/* 3. INTERACTIVE LABS BENTO */}
      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow={pick('بيئة المحاكاة المجانية', 'Free Simulation Environment')}
              title={pick(
                'أربعة مختبرات تطبيقية لتمكين الطلبة والمبادرات.',
                'Four Interactive Labs Empowering Learners & Initiatives.'
              )}
              text={pick(
                'مختبرات مجانية بالكامل تخدم التطبيق العملي للشركات وللمبادرات المجتمعية والعمل التطوعي، وتبني سجلك الموثق في seftlab.com.',
                '100% free interactive labs supporting business, civic initiatives, and voluntary work while building your verified output record.'
              )}
            />
            <Link href="/labs" className="w-full sm:w-auto">
              <Button variant="outline" className="w-full sm:w-auto">
                <span>{pick('دخول المختبرات الأربعة', 'Explore All 4 Labs')}</span>
                <DirectionArrow className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12 lg:gap-5">
            {LAB_CARDS.map((lab) => {
              const Icon = lab.icon;
              return (
                <Link
                  key={lab.id}
                  href={`/labs#${lab.id}`}
                  className={cn(
                    'group shadow-soft relative flex flex-col justify-between overflow-hidden rounded-[28px] border bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lift sm:p-7 dark:bg-[#0A1630]',
                    lab.featured
                      ? 'border-[#2F6BFF]/35 dark:border-[#2F6BFF]/45'
                      : 'border-[#E2E8F0] dark:border-[#1E325C]',
                    lab.span
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 rounded-full bg-[#F1F5F9] py-1 ps-1 pe-3 text-xs font-semibold text-[#0A1630] dark:bg-[#070D1F] dark:text-white">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2F6BFF] text-white">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        {isEn ? lab.enLabel : lab.label}
                      </span>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E2E8F0] text-[#0A1630] transition-all duration-300 group-hover:border-[#2F6BFF] group-hover:bg-[#2F6BFF] group-hover:text-white dark:border-[#1E325C] dark:text-white">
                        <DirectionArrow className="h-4 w-4" />
                      </span>
                    </div>
                    <h3 className="mt-5 text-xl font-bold text-[#0A1630] sm:text-2xl dark:text-white">
                      {isEn ? lab.enTitle : lab.title}
                    </h3>
                    <p className="mt-2 text-[15px] leading-[1.8] text-[#475569] dark:text-[#CBD5E1]">
                      {isEn ? lab.enText : lab.text}
                    </p>
                  </div>
                  <div className="pointer-events-none" aria-hidden="true">
                    {lab.preview}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. IMPACT & SUSTAINABILITY */}
      <section
        id="community-impact"
        aria-label={pick('الأثر والاستدامة', 'Impact & sustainability')}
        className="py-12 md:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Reveal className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow={pick('03 · الأثر والاستدامة', '03 · Impact & sustainability')}
              title={pick(
                'أثر قابل للقياس، ومبادرة تستمر بدون تمويل.',
                'Measurable impact, built to last without funding.'
              )}
            />
            <Link href="/impact" className="w-full shrink-0 sm:w-auto">
              <Button variant="outline" className="w-full sm:w-auto">
                <span>{pick('ملف الأثر الكامل', 'Full impact report')}</span>
                <DirectionArrow className="h-4 w-4" />
              </Button>
            </Link>
          </Reveal>

          <Reveal className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {impactPillars.map((pillar) => (
              <div
                key={pillar.code}
                className="shadow-soft flex flex-col justify-between rounded-[24px] border border-[#E2E8F0] bg-white p-6 dark:border-[#1E325C] dark:bg-[#0A1630]"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-xs font-semibold text-[#2F6BFF]">
                    <HeartHandshake className="h-3.5 w-3.5" />
                    <span>{pillar.criterionLabel}</span>
                  </span>
                  <h3 className="mt-4 text-base font-bold leading-[1.6] text-[#0A1630] dark:text-white">
                    {pillar.title}
                  </h3>
                </div>
                <p className="mt-4 border-t border-[#E2E8F0] pt-3 text-xs font-semibold leading-[1.7] text-[#2F6BFF] dark:border-[#1E325C] dark:text-[#93C5FD]">
                  {pillar.measurableEvidence}
                </p>
              </div>
            ))}
          </Reveal>

          <Reveal className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="shadow-soft rounded-[28px] border border-[#E2E8F0] bg-white p-6 sm:p-7 lg:col-span-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
              <h3 className="text-lg font-bold text-[#0A1630] dark:text-white">
                {pick('أهداف التنمية المستدامة', 'Sustainable Development Goals')}
              </h3>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {SDG_GOALS.map((g) => (
                  <div key={g.n} className="flex items-center gap-3 rounded-[16px] bg-[#F8FAFC] p-3 dark:bg-[#070D1F]">
                    <span
                      className="font-tabular flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] text-xl font-bold text-white"
                      style={{ backgroundColor: g.color }}
                      aria-hidden="true"
                    >
                      {g.n}
                    </span>
                    <span className="text-xs font-bold leading-[1.5] text-[#0A1630] dark:text-white">
                      <span className="sr-only">{pick(`الهدف ${g.n}: `, `Goal ${g.n}: `)}</span>
                      {isEn ? g.en : g.ar}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex items-start gap-3 rounded-[16px] border border-[#2F6BFF]/25 bg-[#EEF4FF] p-4 dark:bg-[#0F1E3E]">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#2F6BFF]" />
                <p className="text-sm font-semibold leading-[1.8] text-[#0A1630] dark:text-white">
                  {pick(
                    'المختبرات تعمل داخل متصفح المستخدم، فتكلفة التشغيل شبه صفرية. لا رسوم على الطالب ولا إعلانات.',
                    'The labs run inside the user’s browser, so running costs are near zero. No student fees, no ads.'
                  )}
                </p>
              </div>
            </div>

            <div className="shadow-soft rounded-[28px] border border-[#E2E8F0] bg-white p-6 sm:p-7 lg:col-span-7 dark:border-[#1E325C] dark:bg-[#0A1630]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-[#0A1630] dark:text-white">
                  {pick('خارطة الطريق', 'Roadmap')}
                </h3>
                <Link href="/impact#sustainability" className="text-xs font-semibold text-[#2F6BFF] hover:underline">
                  {pick('تفاصيل الخطة', 'View details')}
                </Link>
              </div>
              <ol className="mt-5 space-y-4">
                {sustainabilityRoadmap.map((stage, idx) => {
                  const status = ROADMAP_STATUS[Math.min(idx, ROADMAP_STATUS.length - 1)];
                  return (
                    <li key={stage.phase} className="flex gap-4">
                      <span
                        className={cn(
                          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                          status.dot
                        )}
                      >
                        {idx === 0 ? <Check className="h-4 w-4 stroke-[3]" /> : idx + 1}
                      </span>
                      <div className="min-w-0">
                        <span className={cn('inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold', status.badge)}>
                          {isEn ? status.en : status.ar}
                        </span>
                        <h4 className="mt-1.5 text-sm font-bold text-[#0A1630] dark:text-white">{stage.title}</h4>
                        <p className="mt-1 text-xs leading-[1.75] text-[#475569] dark:text-[#CBD5E1]">{stage.details}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </Reveal>
        </div>
      </section>

      {/* 4. UNIVERSITIES, PROFESSORS & TECHNICAL SUSTAINABILITY */}
      <section
        aria-label={pick('جاهزية البنية التقنية والجامعات', 'Technical Infrastructure & Universities')}
        className="px-3 sm:px-5"
      >
        <div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[36px] bg-gradient-to-br from-[#0A1630] to-[#13254D] px-5 py-14 sm:px-10 md:py-20">
          <div
            aria-hidden="true"
            className="absolute -top-24 start-1/3 h-72 w-72 rounded-full bg-[#2F6BFF]/20 blur-3xl"
          />
          <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-[#93C5FD]">
                <GraduationCap className="h-3.5 w-3.5" />
                {pick(
                  'جاهزية البنية التقنية لاستدامة الأثر والجامعات',
                  'Technical Readiness for Sustainability & Universities'
                )}
              </span>
              <h2 className="mt-4 text-[26px] leading-[1.2] font-bold tracking-tight text-white sm:text-[38px]">
                {pick(
                  'إدارة الشعب والتصحيح الآلي وتقارير التوثيق جاهزة للتوسع.',
                  'Sections, Auto-Grading & Official Reports Built to Scale.'
                )}
              </h2>
              <p className="mt-4 text-base leading-[1.8] text-[#CBD5E1]">
                {pick(
                  'بدلاً من الواجبات الورقية، تدعم البنية التقنية إدارة الشعب بكود انضمام فوري، المختبرات الأربعة بمعمارية خفيفة (Zero Server Load)، وتوثيق العلامات والتقارير الرسمية لضمان استدامة الأثر المجتمعي وتوسعه مع الجامعات والمبادرات التدريبية.',
                  'Replacing paper workflows with instant section join codes, four lightweight Zero Server Load browser labs, and verifiable PDF/XLSX deliverables ready for universities and community programs.'
                )}
              </p>

              <ul className="mt-6 space-y-3">
                {(isEn
                  ? [
                      'Sections & Practical Tasks: launch a course cohort and assign multi-stage workbooks in under a minute.',
                      'Instant Auto-Grading across charts of accounts, balance equations, marketing CAC/ROI, and Python code.',
                      'Official PDF/XLSX Verification Exports highlighting each learner’s mastery and next focus areas.',
                    ]
                  : [
                      'إدارة الشعب والواجبات التطبيقية: إنشاء شعبة وتوزيع مشاريع متعددة المراحل خلال دقيقة.',
                      'تصحيح آلي فوري لدليل الحسابات ومعادلة الميزانية ومؤشرات المختبرات الأربعة.',
                      'توثيق وتقارير رسمية (PDF / XLSX) وسجل أداء يوضح نقاط القوة والتعثر لكل طالب.',
                    ]
                ).map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-2xl bg-white/[0.04] px-4 py-3 text-[15px] text-[#E2E8F0]"
                  >
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#34D399]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/teacher" className="inline-block w-full sm:w-auto">
                  <Button size="lg" className="w-full px-7 sm:w-auto">
                    <span>{pick('استكشف لوحة المعلم والشعب', 'Explore Instructor Portal')}</span>
                    <DirectionArrow className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/impact" className="inline-block w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full border-white/25 bg-white/5 px-6 text-white hover:border-white hover:bg-white/15 hover:text-white sm:w-auto dark:bg-white/5"
                  >
                    <span>{pick('البنية التقنية للأثر', 'Technical Architecture')}</span>
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <TeacherAutoGradingIllustration />
            </div>
          </div>
        </div>
      </section>

      {/* 5. REAL PORTFOLIO OUTPUTS & EMPLOYER VERIFICATION */}
      <section className="py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow={pick(
                'التطبيق العملي وبروفايل الأعمال الحقيقي',
                'Applied Work & Real Portfolio Outputs'
              )}
              title={pick(
                'كيف يطبّق الطالب عملياً ويعرض مخرجاته أمام أصحاب العمل؟',
                'How Learners Build & Showcase Verifiable Work to Employers'
              )}
              text={pick(
                'بدلاً من الاكتفاء بالسيرة الذاتية النظرية، تتحول إنجازات الطالب في المختبرات الأربعة إلى بروفايل أعمال يضم عمليات وقوائم محاسبية، وأكواد ومشاريع بايثون، وتحليلات إدارية وتسويقية.',
                'Beyond theoretical CVs, achievements across the four labs compile into an output portfolio showcasing financial statements, Python projects, and strategy/marketing models.'
              )}
            />
            <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-[#F59E0B]/15 px-3.5 py-1.5 text-xs font-bold text-[#B45309] dark:text-[#FBBF24]">
              <Info className="h-3.5 w-3.5" />
              <span>
                {pick(
                  'أدناه نماذج محاكاة توضيحية للعرض فقط',
                  'Below are illustrative showcase samples only'
                )}
              </span>
            </span>
          </div>

          <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {portfolioOutputShowcase.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-[22px] border border-[#E2E8F0] bg-white p-5 shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]"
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
                  <p className="mt-1.5 text-xs leading-[1.75] text-[#475569] dark:text-[#CBD5E1]">
                    {item.outputDetails}
                  </p>
                </div>
                <p className="mt-3 border-t border-[#E2E8F0] pt-2.5 text-[11px] font-semibold text-[#047857] dark:border-[#1E325C] dark:text-[#34D399]">
                  {item.evidenceExample}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
            <article className="shadow-soft flex flex-col justify-between rounded-[28px] border border-[#E2E8F0] bg-white p-6 sm:p-7 lg:col-span-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2F6BFF] to-[#1E55E4] text-base font-bold text-white">
                      {isEn ? 'YN' : 'يز'}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#0A1630] dark:text-white">
                        {pick('يزن النابلسي', 'Yazan Al-Nabulsi')}
                      </h3>
                      <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                        {pick(
                          'الجامعة الأردنية · 1,680 نقطة (عينة عرض)',
                          'University of Jordan · 1,680 pts (Demo)'
                        )}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#F59E0B]/15 px-3 py-1 text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24]">
                    {pick(
                      'نموذج محاكاة توضيحي (ليس مستفيداً فعلياً)',
                      'Illustrative Model (Not a Live User)'
                    )}
                  </span>
                </div>
                <div className="mt-4 flex justify-center">
                  <RadarChart data={radarData} size={265} />
                </div>
              </div>

              <Link
                href="/students/yazan-nabulsi"
                className="mt-4 flex min-h-[48px] items-center justify-between rounded-full bg-[#F1F5F9] ps-5 pe-1.5 text-sm font-semibold text-[#0A1630] transition-colors hover:bg-[#E2E8F0] dark:bg-[#070D1F] dark:text-white"
              >
                <span>
                  {pick('عرض نموذج البروفايل التوضيحي', 'Inspect Sample Portfolio')}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2F6BFF] text-white">
                  <DirectionArrow className="h-4 w-4" />
                </span>
              </Link>
            </article>

            <article className="shadow-soft flex flex-col justify-between rounded-[28px] border border-[#E2E8F0] bg-white p-6 sm:p-7 lg:col-span-7 dark:border-[#1E325C] dark:bg-[#0A1630]">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2F6BFF]/10 text-[#2F6BFF]">
                      <Briefcase className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-[#0A1630] dark:text-white">
                        {pick(
                          'نموذج توضيحي لبروفايلات الطلبة أمام أصحاب العمل',
                          'Sample Candidate Screening View for Employers'
                        )}
                      </h3>
                      <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                        {pick(
                          'نماذج محاكاة توضيحية لشرح طريقة الفرز وليست بيانات تشغيلية أو مستفيدين فعليين',
                          'Illustrative sorting profiles demonstrating verification workflows—not live data'
                        )}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-[#F59E0B]/15 px-3 py-1 text-[11px] font-bold text-[#B45309] dark:text-[#FBBF24]">
                    {pick('نماذج محاكاة توضيحية', 'Illustrative Demo')}
                  </span>
                </div>

                <div className="mt-5 space-y-2.5">
                  {featuredStudents.map((student, idx) => (
                    <div
                      key={student.id}
                      className="flex flex-col justify-between gap-3 rounded-[20px] bg-[#F8FAFC] p-3.5 transition-colors hover:bg-[#F1F5F9] sm:flex-row sm:items-center dark:bg-[#070D1F] dark:hover:bg-[#0F1E3E]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-tabular flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-[#2F6BFF] shadow-xs dark:bg-[#0A1630]">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={`/students/${student.username}`}
                            className="block truncate text-[15px] font-bold text-[#0A1630] hover:text-[#2F6BFF] dark:text-white"
                          >
                            {student.fullName}
                          </Link>
                          <p className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">
                            {student.major} · {student.university}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <span className="font-tabular text-sm font-bold text-[#2F6BFF]">
                          {student.totalXp.toLocaleString('en-US')} {pick('نقطة', 'pts')}
                        </span>
                        <Link
                          href="/for-companies"
                          className="inline-flex min-h-[36px] items-center rounded-full bg-[#0A1630] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2F6BFF] dark:bg-[#2F6BFF]"
                        >
                          {pick('دعوة لمقابلة', 'Invite')}
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/leaderboard"
                  className="text-sm font-semibold text-[#64748B] hover:text-[#2F6BFF] dark:text-[#94A3B8]"
                >
                  {pick(
                    `عرض جميع المتصدرين (${allStudents.length})`,
                    `View Full Leaderboard (${allStudents.length})`
                  )}
                </Link>
                <Link href="/for-companies">
                  <Button>
                    <span>{pick('استكشف بوابة أصحاب العمل', 'Explore Employer Portal')}</span>
                    <DirectionArrow className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </article>
          </div>

          <div className="mt-14">
            <div className="flex flex-wrap items-center justify-center gap-2 text-center">
              <p className="text-sm font-semibold text-[#64748B] dark:text-[#94A3B8]">
                {pick(
                  'شركات نموذجية توضيحية لبيان التكامل المستقبلي مع أصحاب العمل (ليست بيانات تشغيلية)',
                  'Sample employer profiles demonstrating future hiring workflows (illustrative only)'
                )}
              </p>
              <span className="rounded-full bg-[#F59E0B]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#B45309] dark:text-[#FBBF24]">
                {pick('نماذج محاكاة توضيحية', 'Illustrative Fixtures')}
              </span>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {COMPANY_PARTNERS.map((company) => (
                <div
                  key={company.id}
                  className="inline-flex items-center gap-2.5 rounded-full border border-[#E2E8F0] bg-white py-1.5 ps-1.5 pe-4 dark:border-[#1E325C] dark:bg-[#0A1630]"
                  title={`${company.industry} · ${company.city}`}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] text-xs font-bold text-[#0A1630] dark:bg-[#070D1F] dark:text-white">
                    {company.initials}
                  </span>
                  <span className="text-sm font-semibold text-[#0A1630] dark:text-white">
                    {company.name}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. FAQ */}
      <section className="pb-16 md:pb-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <SectionHeading
            center
            eyebrow={pick('الأسئلة الشائعة', 'Frequently Asked Questions')}
            title={pick(
              'إجابات واضحة حول SEFT Lab (seftlab.com).',
              'Clear Answers About SEFT Lab (seftlab.com).'
            )}
          />

          <div className="mt-10 space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.question}
                  className={cn(
                    'rounded-[22px] border bg-white px-5 transition-all duration-300 sm:px-6 dark:bg-[#0A1630]',
                    isOpen
                      ? 'shadow-soft border-[#2F6BFF]/30'
                      : 'border-[#E2E8F0] dark:border-[#1E325C]'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex min-h-[60px] w-full items-center justify-between gap-4 text-start text-base font-bold text-[#0A1630] dark:text-white"
                  >
                    <span>{item.question}</span>
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300',
                        isOpen
                          ? 'rotate-45 bg-[#2F6BFF] text-white'
                          : 'bg-[#F1F5F9] text-[#0A1630] dark:bg-[#070D1F] dark:text-white'
                      )}
                    >
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>
                  <div
                    className={cn(
                      'grid transition-all duration-300',
                      isOpen
                        ? 'grid-rows-[1fr] pb-5 opacity-100'
                        : 'grid-rows-[0fr] opacity-0'
                    )}
                  >
                    <p className="overflow-hidden text-[15px] leading-[1.8] text-[#475569] dark:text-[#CBD5E1]">
                      {item.answer}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. FOUNDER & GOVERNANCE */}
      <section className="pb-16 md:pb-24">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="rounded-[28px] border border-[#E2E8F0] bg-white p-6 sm:p-10 dark:border-[#1E325C] dark:bg-[#0A1630]">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="mx-auto max-w-[300px] rounded-[24px] border border-[#E2E8F0] bg-[#FAFBFC] p-3 dark:border-[#1E325C] dark:bg-[#070D1F]">
                  <FounderPortrait
                    className="aspect-square w-full rounded-[20px]"
                    sizes="(max-width: 1024px) 260px, 300px"
                  />
                  <div className="mt-3.5 px-2 pb-1 text-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-[11px] font-semibold text-[#2F6BFF]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {pick('مبادرة تطوعية فردية', 'Individual Voluntary Initiative')}
                      </span>
                    </span>
                    <h3 className="mt-2 text-base font-bold text-[#0A1630] dark:text-white">
                      {pick(FOUNDER_NAME, 'Hassan Abdulrahman Al-Arjan')}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-[#2F6BFF]">
                      {pick(FOUNDER_TITLE, 'Founder & Initiative Lead — SEFT Lab')}
                    </p>
                    <p className="font-tabular mt-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                      {FOUNDER_ENGLISH_TITLE}
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <SectionHeading
                  eyebrow={pick(
                    'الحوكمة والمبادرة التطوعية الفردية',
                    'Governance & Individual Volunteering'
                  )}
                  title={pick(
                    'مبادرة SEFT Lab: تطوع تعليمي وتدريبي مجاني بضوابط واضحة.',
                    'SEFT Lab: Free Educational Volunteering With Clear Standards.'
                  )}
                  text={pick(
                    'أطلق المؤسس حسن عبدالرحمن العرجان مبادرة SEFT Lab (seftlab.com) بجهد وتمويل ذاتي تطوعي لترجمة رؤية Skills, Experience, Future, Training إلى منصة مجانية غير ربحية تسد فجوة التدريب العملي وتحقق تكافؤ الفرص للطلبة والخريجين.',
                    'Founded and self-funded voluntarily by Hassan Abdulrahman Al-Arjan, SEFT Lab translates the Skills, Experience, Future, and Training vision into a free non-profit platform bridging practical experience gaps with equal opportunity.'
                  )}
                />

                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Link
                    href="/about"
                    className="group flex items-start gap-3 rounded-[18px] border border-[#E2E8F0] bg-[#FAFBFC] p-4 transition-all hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#2F6BFF]/10 text-[#2F6BFF]">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#0A1630] group-hover:text-[#2F6BFF] dark:text-white">
                        {pick('عن مبادرة SEFT Lab والمؤسس', 'About SEFT Lab & Founder')}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {pick(
                          'رؤية المبادرة التطوعية الفردية وأركانها',
                          'Vision & pillars of the voluntary initiative'
                        )}
                      </p>
                    </div>
                  </Link>

                  <Link
                    href="/privacy"
                    className="group flex items-start gap-3 rounded-[18px] border border-[#E2E8F0] bg-[#FAFBFC] p-4 transition-all hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#2F6BFF]/10 text-[#2F6BFF]">
                      <ShieldCheck className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#0A1630] group-hover:text-[#2F6BFF] dark:text-white">
                        {pick('سياسة الخصوصية', 'Privacy Policy')}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {pick('حماية البيانات الشخصية والأداء', 'Personal data & performance protection')}
                      </p>
                    </div>
                  </Link>

                  <Link
                    href="/terms"
                    className="group flex items-start gap-3 rounded-[18px] border border-[#E2E8F0] bg-[#FAFBFC] p-4 transition-all hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#2F6BFF]/10 text-[#2F6BFF]">
                      <Scale className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#0A1630] group-hover:text-[#2F6BFF] dark:text-white">
                        {pick('الشروط والأحكام القانونية', 'Terms & Conditions')}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {pick('الملكية الفكرية وضوابط الاستخدام', 'Intellectual property & usage guidelines')}
                      </p>
                    </div>
                  </Link>

                  <Link
                    href="/disclaimer"
                    className="group flex items-start gap-3 rounded-[18px] border border-[#E2E8F0] bg-[#FAFBFC] p-4 transition-all hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F]"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#2F6BFF]/10 text-[#2F6BFF]">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-[#0A1630] group-hover:text-[#2F6BFF] dark:text-white">
                        {pick('إخلاء المسؤولية والنزاهة', 'Disclaimer & Integrity')}
                      </p>
                      <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                        {pick('ضوابط المحاكاة وميثاق النزاهة', 'Simulation standards & honor charter')}
                      </p>
                    </div>
                  </Link>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Link
                    href="/impact"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#10B981]/12 px-4 py-2 text-xs font-semibold text-[#047857] transition-colors hover:bg-[#10B981] hover:text-white dark:text-[#34D399] dark:hover:text-[#0A1630]"
                  >
                    <HeartHandshake className="h-3.5 w-3.5" />
                    <span>{pick('ملف الأثر التطوعي والمجتمعي', 'Community Impact Report')}</span>
                    <DirectionArrow className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/seo"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#2F6BFF]/10 px-4 py-2 text-xs font-semibold text-[#2F6BFF] transition-colors hover:bg-[#2F6BFF] hover:text-white"
                  >
                    <span>{pick('مركز الأرشفة وتصدر البحث (SEO)', 'SEO & Indexing Center')}</span>
                    <DirectionArrow className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. CLOSING CTA */}
      <section className="px-3 pb-16 sm:px-5 md:pb-24">
        <div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[36px] bg-gradient-to-br from-[#1E55E4] via-[#2F6BFF] to-[#0B1A44] px-6 py-14 text-center text-white sm:px-12 md:py-20">
          <div aria-hidden="true" className="bg-grid-faint absolute inset-0 opacity-30" />
          <div className="relative mx-auto max-w-2xl">
            <p
              dir="ltr"
              className="font-tabular text-xs font-bold tracking-widest text-[#C3D6FF] uppercase"
            >
              SEFTLAB.COM · SKILLS · EXPERIENCE · FUTURE · TRAINING
            </p>
            <h2 className="mt-4 text-[26px] leading-[1.2] font-bold tracking-tight sm:text-[42px]">
              {pick(
                'ابدأ بناء خبرتك العملية وأثرك المجتمعي مجاناً اليوم.',
                'Start Building Practical Experience & Social Impact Free Today.'
              )}
            </h2>
            <p className="mt-4 text-base leading-[1.8] text-white/85">
              {pick(
                'المختبرات التفاعلية الأربعة وجداول التطبيق العملي مجانية ومتاحة مباشرة من المتصفح على الهاتف والكمبيوتر لتمكين الطلبة والخريجين.',
                'All four interactive labs and workbooks are 100% free right in your mobile or desktop browser—empowering students and graduates.'
              )}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/register" className="w-full sm:w-auto">
                <Button
                  size="lg"
                  className="min-h-[52px] w-full bg-white px-8 text-base font-bold text-[#0B1A44] shadow-none hover:bg-[#F1F5F9] sm:w-auto"
                >
                  <span>{pick('أنشئ حساباً مجانياً', 'Create Free Account')}</span>
                  <DirectionArrow className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/impact" className="w-full sm:w-auto">
                <Button
                  variant="outline"
                  size="lg"
                  className="min-h-[52px] w-full border-white/30 bg-white/10 px-8 text-base text-white hover:border-white hover:bg-white/15 hover:text-white sm:w-auto dark:bg-white/10"
                >
                  {pick('ملف الأثر التطوعي والمجتمعي', 'Voluntary Impact Report')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
