'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowUpLeft,
  ArrowUpRight,
  Award,
  BookOpenCheck,
  Building2,
  CheckCircle2,
  FileCheck2,
  Landmark,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { LegalArticle, LegalShell } from '@/components/legal/legal-shell';
import {
  FOUNDER_ENGLISH_TITLE,
  FOUNDER_NAME,
  FOUNDER_NAME_EN,
  FOUNDER_TITLE,
  FounderPortrait,
} from '@/components/legal/founder-portrait';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';
import { FOUNDER_BIO_AR, FOUNDER_BIO_EN } from '@/lib/founder-profile';

const SEFT_PILLARS = [
  {
    letter: 'S',
    english: 'Skills',
    arabic: 'مهارات',
    enSubtitle: 'Applied Skills',
    summary:
      'تحويل المعرفة الجامعية النظرية إلى مهارات تطبيقية مجانية قابلة للقياس داخل جداول العمل المحاسبية والمختبرات التفاعلية.',
    enSummary:
      'Transforming university classroom theory into measurable hands-on proficiency across accounting workbooks and interactive simulations.',
    impact: 'للطلاب والخريجين: إتقان فعلي للأرقام والأدوات بدل الحفظ المجرد دون أي رسوم.',
    enImpact: 'For Students & Graduates: Real command of tools and figures at zero tuition.',
  },
  {
    letter: 'E',
    english: 'Experience',
    arabic: 'خبرة',
    enSubtitle: 'Verified Experience',
    summary:
      'منح الطالب تجربة عملية موثقة قبل التخرج عبر تنفيذ عمليات مالية وأكواد بايثون وتحليلات إدارية وتسويقية في بروفايل أعمال حقيقي.',
    enSummary:
      'Providing documented pre-graduation experience across financial ledgers, Python scripts, management models, and digital growth KPIs.',
    impact: 'للمجتمع وأصحاب العمل: كفاءات جاهزة بمخرج عملي قابل للتحقق.',
    enImpact: 'For Employers & Society: Job-ready talent backed by verifiable work.',
  },
  {
    letter: 'F',
    english: 'Future',
    arabic: 'مستقبل وأثر',
    enSubtitle: 'Future & Impact',
    summary:
      'مبادرة تطوعية فردية غير ربحية تعزز تكافؤ الفرص التعليمية وتدعم الجامعات والمبادرات الشبابية وأصحاب العمل للتحقق من الجاهزية.',
    enSummary:
      'An individual non-profit voluntary initiative expanding equal opportunity and empowering universities, youth teams, and employers.',
    impact: 'للمجتمع والجامعات: بنية تقنية ذاتية التمويل قابلة للتوسع عبر المحافظات.',
    enImpact: 'For Communities & Universities: Self-funded digital infrastructure built to scale.',
  },
  {
    letter: 'T',
    english: 'Training',
    arabic: 'تدريب',
    enSubtitle: 'Structured Training',
    summary:
      'منهجية تدريب متدرجة تجمع الشرح الواضح، التطبيق العملي المباشر باليد، إدارة الشعب، والتصحيح الآلي الفوري.',
    enSummary:
      'A progressive methodology pairing guided lessons, hands-on workspace tasks, cohort management, and real-time auto-grading.',
    impact: 'لأعضاء هيئة التدريس والمشرفين: تصحيح آلي فوري وتقارير أداء موثقة مجاناً.',
    enImpact: 'For Instructors & Mentors: Instant grading and performance analytics free of charge.',
  },
];

export function AboutPageClient() {
  const { isEn, pick } = useI18n();
  const DirectionArrow = isEn ? ArrowUpRight : ArrowUpLeft;

  const strategicPillars = isEn
    ? [
        {
          icon: BookOpenCheck,
          heading: 'Structured Practical Foundation',
          body: 'Simplifying applied disciplines from core foundations through complete entries, worksheets, and operational analytics.',
        },
        {
          icon: CheckCircle2,
          heading: 'Output-Verified Portfolios',
          body: 'Documenting real performance scores and deliverables objectively without inflated or unverified claims.',
        },
        {
          icon: Landmark,
          heading: 'Standards & Legal Compliance',
          body: 'Respecting personal data protection, intellectual property rights, and transparent educational standards.',
        },
        {
          icon: Building2,
          heading: 'Empowering Universities & Employers',
          body: 'Giving faculty free section dashboards while letting employers verify candidate competence with explicit consent.',
        },
      ]
    : [
        {
          icon: BookOpenCheck,
          heading: 'تأسيس تطبيقي متدرج',
          body: 'تبسيط العلوم التطبيقية بدءاً من المفاهيم التأسيسية وصولاً إلى إعداد الجداول والقيود والعمليات التشغيلية الكاملة.',
        },
        {
          icon: CheckCircle2,
          heading: 'ملف مهني موثق بالأداء',
          body: 'توثيق الدرجات والمؤشرات المهارية الفعلية للمتدرب دون تضخيم أو بيانات إنشائية غير قابلة للتحقق.',
        },
        {
          icon: Landmark,
          heading: 'الالتزام بالمعايير والتشريعات',
          body: 'احترام قوانين حماية البيانات الشخصية وحقوق الملكية الفكرية والمعاملات الإلكترونية.',
        },
        {
          icon: Building2,
          heading: 'تمكين الجامعات وجهات التوظيف',
          body: 'توفير واجهة عرض شفافة تتيح للجامعات متابعة الطلبة وللشركات استكشاف الكفاءات بموافقة الطالب الصريحة.',
        },
      ];

  return (
    <LegalShell
      activePath="/about"
      title={pick(
        'عن مبادرة SEFT Lab التطوعية الفردية ومؤسسها',
        'About SEFT Lab Voluntary Initiative & Founder'
      )}
      subtitle={pick(
        'مبادرة تطوعية فردية مجانية غير ربحية وممولة ذاتياً لتمكين طلبة الجامعات والخريجين من التطبيق العملي وتكافؤ الفرص قبل دخول سوق العمل (Skills, Experience, Future, Training).',
        'A self-funded, non-profit individual voluntary initiative empowering university students and graduates through hands-on labs and equal opportunity (Skills, Experience, Future, Training).'
      )}
      documentCode="SEFT-GOV-2026-01"
      effectiveDate="2026/01/01"
    >
      {/* Founder Card */}
      <section
        aria-label={pick('مؤسس مبادرة SEFT Lab التطوعية', 'Founder of SEFT Lab Voluntary Initiative')}
        className="overflow-hidden rounded-[28px] border border-[#E3E8F0] bg-white p-5 sm:p-8 dark:border-[#1E325C] dark:bg-[#0A1630]"
      >
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5 lg:col-span-4">
            <div className="mx-auto max-w-[280px] rounded-[24px] border border-[#E3E8F0] bg-[#FAFBFC] p-2.5 dark:border-[#1E325C] dark:bg-[#070D1F]">
              <FounderPortrait
                className="aspect-square w-full rounded-[18px]"
                sizes="(max-width: 768px) 260px, 300px"
                priority
              />
              <div className="mt-3 px-1 pb-1 text-center">
                <p className="text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                  {pick(FOUNDER_NAME, FOUNDER_NAME_EN)}
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#2F6BFF]">
                  {pick(FOUNDER_TITLE, 'Founder & Initiative Lead — SEFT Lab')}
                </p>
                <p className="font-tabular mt-0.5 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {FOUNDER_ENGLISH_TITLE}
                </p>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 lg:col-span-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-xs font-semibold text-[#2F6BFF]">
              <Award className="h-3.5 w-3.5 stroke-[1.75]" />
              <span>
                {pick(
                  'التأسيس والقيادة التطوعية الفردية',
                  'Individual Voluntary Founding & Leadership'
                )}
              </span>
            </span>

            <h2 className="mt-3 text-xl font-semibold text-[#0A1630] sm:text-2xl dark:text-[#FAFBFC]">
              {pick('كلمة مؤسس المبادرة:', 'Founder’s Message:')}{' '}
              {pick(FOUNDER_NAME, FOUNDER_NAME_EN)}
            </h2>

            <blockquote className="mt-4 rounded-[20px] border-s-4 border-[#2F6BFF] bg-[#FAFBFC] p-4 text-sm leading-[1.9] text-[#334155] sm:p-5 sm:text-base dark:bg-[#070D1F] dark:text-[#CBD5E1]">
              {pick(
                'أُطلقت مبادرة SEFT Lab التطوعية (seftlab.com) بجهد فردي وتمويل ذاتي انطلاقاً من قناعة واضحة بأن الفجوة بين قاعة الدراسة وسوق العمل لا تُحلّ بالمزيد من التلقين النظري أو بالدورات المدفوعة المكلفة، بل ببيئة تطبيقية مجانية يمارس فيها الطالب والخريج العمل بيده في جداول ودفاتر وأكواد وأنظمة تحاكي الواقع. يجمع اسم SEFT أركان هذه الرؤية: Skills (مهارات)، Experience (خبرة)، Future (مستقبل)، وTraining (تدريب) — ليخرج المتدرب ببروفايل أعمال عملي موثق يعكس كفاءته الفعلية أمام الجامعات وأصحاب العمل.',
                'SEFT Lab (seftlab.com) was founded through individual voluntary effort and self-funding out of a clear conviction: the gap between university classrooms and workplaces cannot be closed by passive memorization or costly bootcamps, but through a free practical workspace where learners build real spreadsheets, double-entry journals, code, and strategy analyses. SEFT stands for Skills, Experience, Future, and Training—producing a verified work portfolio trusted by educators and employers.'
              )}
            </blockquote>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[18px] border border-[#E3E8F0] bg-[#FAFBFC] p-3.5 dark:border-[#1E325C] dark:bg-[#070D1F]">
                <p className="text-xs font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                  {pick('الهوية التطوعية والنطاق', 'Voluntary Identity & Domain')}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  {pick(
                    'مبادرة تعليمية تطوعية فردية غير ربحية تعمل عبر النطاق الرسمي seftlab.com لخدمة الطلبة والخريجين مجاناً دون أي رسوم تدريبية.',
                    'A non-profit individual educational volunteering initiative operating on seftlab.com to serve learners completely free of tuition fees.'
                  )}
                </p>
              </div>
              <div className="rounded-[18px] border border-[#E3E8F0] bg-[#FAFBFC] p-3.5 dark:border-[#1E325C] dark:bg-[#070D1F]">
                <p className="text-xs font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                  {pick('نطاق التشغيل التطبيقي', 'Applied Operational Scope')}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  {pick(
                    'تشمل المبادرة أربعة مختبرات وتصحيحاً آلياً وبروفايل أعمال في المحاسبة المالية والتسويق الرقمي وإدارة الأعمال والبرمجة ببايثون.',
                    'Includes four auto-graded labs and portfolio tools covering Financial Accounting, Digital Marketing, Business Management, and Python.'
                  )}
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-[18px] border border-[#E3E8F0] p-4 dark:border-[#1E325C]">
              <h3 className="text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                {pick('نبذة عن المؤسس', 'About the founder')}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#475569] sm:text-sm dark:text-[#CBD5E1]">
                {pick(FOUNDER_BIO_AR, FOUNDER_BIO_EN)}
              </p>
              <Link
                href="/press"
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F6BFF] hover:underline"
              >
                <span>{pick('المركز الإعلامي: الصور والشعارات والحقائق الموثقة', 'Press kit: photos, logos and verified facts')}</span>
                <DirectionArrow className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Story & Vision */}
      <LegalArticle
        number={pick('قصة المبادرة والرؤية', 'Story & Vision')}
        title={pick(
          'لماذا SEFT Lab؟ (Skills · Experience · Future · Training)',
          'Why SEFT Lab? (Skills · Experience · Future · Training)'
        )}
      >
        <p>
          {pick(
            'يمثّل اختصار SEFT الإطار التطوعي التطبيقي الذي تقوم عليه مبادرة seftlab.com لخدمة الطلبة والجامعات والمجتمع: تحويل كل ساعة دراسة جامعية إلى مخرج عملي موثق في بروفايل الأعمال دون عوائق مالية.',
            'The SEFT acronym embodies the practical volunteering framework powering seftlab.com—transforming academic study hours into documented real outputs without financial barriers.'
          )}
        </p>

        <div className="mt-3 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {SEFT_PILLARS.map((pillar) => (
            <div
              key={pillar.letter}
              className="rounded-[22px] border border-[#E3E8F0] bg-[#FAFBFC] p-5 dark:border-[#1E325C] dark:bg-[#070D1F]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="font-tabular flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[#2F6BFF] text-lg font-bold text-white">
                    {pillar.letter}
                  </span>
                  <div>
                    <p
                      dir="ltr"
                      className="text-sm font-bold tracking-wide text-[#0A1630] dark:text-white"
                    >
                      {pillar.english}
                    </p>
                    <p className="text-xs font-semibold text-[#2F6BFF]">
                      {isEn ? pillar.enSubtitle : pillar.arabic}
                    </p>
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
                {isEn ? pillar.enSummary : pillar.summary}
              </p>
              <p className="mt-2 border-t border-[#E3E8F0] pt-2 text-[11px] font-semibold text-[#0A1630] dark:border-[#1E325C] dark:text-[#93C5FD]">
                {isEn ? pillar.enImpact : pillar.impact}
              </p>
            </div>
          ))}
        </div>
      </LegalArticle>

      {/* Pillar 1 */}
      <LegalArticle
        number={pick('الركن الأول', 'Pillar 01')}
        title={pick(
          'الطبيعة التطوعية والتنظيمية لمبادرة SEFT Lab',
          'Voluntary & Non-Profit Nature of SEFT Lab'
        )}
      >
        <p>
          {pick(
            `تُعرَّف منصة SEFT Lab (seftlab.com) بأنها مبادرة تطوعية فردية مجانية في التعليم والتدريب العملي والابتكار أسسها ويمولها ذاتياً ${FOUNDER_NAME} لتوفير بيئة محاكاة وجداول عملية رقمية دون رسوم تدريبية لتحقيق تكافؤ الفرص للطلبة والخريجين.`,
            `SEFT Lab (seftlab.com) operates as an individual, non-profit, self-funded voluntary initiative led by ${FOUNDER_NAME_EN} to deliver free digital simulation labs and promote equal learning opportunities.`
          )}
        </p>
        <p>
          {pick(
            'لا تمارس المبادرة أي نشاط تجاري أو ربحي، ولا تُعد مؤسسة مصرفية أو مكتب تدقيق قانوني مرخصاً، بل تقتصر أنشطتها وبيانات محاكاتها على التعليم التطبيقي والتأهيل التطوعي الخاضع لضوابط الشفافية والنزاهة الأكاديمية.',
            'The platform conducts zero commercial or profit-making activities and does not act as a licensed bank or statutory audit firm; all labs serve applied learning under strict transparency and integrity standards.'
          )}
        </p>
      </LegalArticle>

      {/* Pillar 2 */}
      <LegalArticle
        number={pick('الركن الثاني', 'Pillar 02')}
        title={pick(
          'الأهداف الاستراتيجية ومنهجية التحقق المهني',
          'Strategic Objectives & Practical Verification'
        )}
      >
        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
          {strategicPillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.heading}
                className="rounded-[20px] border border-[#E3E8F0] bg-[#FAFBFC] p-4 dark:border-[#1E325C] dark:bg-[#070D1F]"
              >
                <div className="flex items-center gap-2 text-[#0A1630] dark:text-[#FAFBFC]">
                  <Icon className="h-4 w-4 text-[#2F6BFF]" />
                  <h3 className="text-sm font-semibold">{item.heading}</h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </LegalArticle>

      {/* Pillar 3 */}
      <LegalArticle
        number={pick('الركن الثالث', 'Pillar 03')}
        title={pick(
          'الوثائق القانونية والضوابط المعتمدة',
          'Binding Governance Policies & Compliance'
        )}
      >
        <p>
          {pick(
            'تخضع كافة التعاملات داخل منصة SEFT Lab (seftlab.com) لمجموعة متكاملة من الوثائق القانونية الملزمة التي تحدد حقوق والتزامات المتدربين والمشرفين والشركات وإدارة المنصة:',
            'All platform interactions across seftlab.com are governed by transparent binding policies outlining user, faculty, employer, and administrative rights:'
          )}
        </p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href="/privacy"
            className="group rounded-[20px] border border-[#E3E8F0] bg-[#FAFBFC] p-4 transition-colors hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F]"
          >
            <div className="flex items-center justify-between">
              <ShieldCheck className="h-5 w-5 text-[#2F6BFF]" />
              <DirectionArrow className="h-4 w-4 text-[#94A3B8] transition-colors group-hover:text-[#2F6BFF]" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
              {pick('سياسة الخصوصية', 'Privacy Policy')}
            </p>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              {pick(
                'ضوابط جمع ومعالجة وحماية البيانات الشخصية وسجلات الأداء.',
                'Data collection, privacy safeguards, and performance record protection.'
              )}
            </p>
          </Link>

          <Link
            href="/terms"
            className="group rounded-[20px] border border-[#E3E8F0] bg-[#FAFBFC] p-4 transition-colors hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F]"
          >
            <div className="flex items-center justify-between">
              <Scale className="h-5 w-5 text-[#2F6BFF]" />
              <DirectionArrow className="h-4 w-4 text-[#94A3B8] transition-colors group-hover:text-[#2F6BFF]" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
              {pick('الشروط والأحكام', 'Terms & Conditions')}
            </p>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              {pick(
                'الأهلية القانونية، الملكية الفكرية، وضوابط الاستخدام والاختصاص القضائي.',
                'Legal eligibility, intellectual property, acceptable use, and jurisdiction.'
              )}
            </p>
          </Link>

          <Link
            href="/disclaimer"
            className="group rounded-[20px] border border-[#E3E8F0] bg-[#FAFBFC] p-4 transition-colors hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F]"
          >
            <div className="flex items-center justify-between">
              <FileCheck2 className="h-5 w-5 text-[#2F6BFF]" />
              <DirectionArrow className="h-4 w-4 text-[#94A3B8] transition-colors group-hover:text-[#2F6BFF]" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
              {pick('إخلاء المسؤولية وميثاق النزاهة', 'Disclaimer & Integrity')}
            </p>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              {pick(
                'حدود المسؤولية عن المحاكاة، ميثاق النزاهة، وسياسة التخزين المحلي.',
                'Simulation disclaimers, honor charter, and local storage notice.'
              )}
            </p>
          </Link>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 pt-2">
          <Link href="/impact">
            <Button size="lg">
              <span>
                {pick(
                  'ملف الأثر التطوعي والمجتمعي والشفافية',
                  'Community Impact & Transparency Report'
                )}
              </span>
              <DirectionArrow className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/labs/accounting">
            <Button variant="outline" size="lg">
              <span>{pick('دخول مختبر المحاسبة المالية', 'Open Accounting Lab')}</span>
            </Button>
          </Link>
          <Link href="/register">
            <Button variant="outline" size="lg">
              <span>{pick('إنشاء حساب متدرب مجاناً', 'Create Free Account')}</span>
            </Button>
          </Link>
        </div>
      </LegalArticle>
    </LegalShell>
  );
}
