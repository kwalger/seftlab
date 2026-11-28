'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpLeft, ArrowUpRight, Info } from 'lucide-react';
import { COMPANY_PARTNERS, STUDENTS_DATA } from '@/data/mock-data';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';

export default function ForCompaniesPage() {
  const { isEn, pick } = useI18n();
  const topPreviewStudents = STUDENTS_DATA.slice(0, 6);
  const DirectionArrow = isEn ? ArrowUpRight : ArrowUpLeft;

  const pillars = isEn
    ? [
        {
          num: '01',
          title: 'Inspect Verified Practical Outputs',
          desc: 'Review learners’ real work across financial ledgers and statements, Python code, break-even analyses, and digital campaign KPIs.',
        },
        {
          num: '02',
          title: 'Free Access & Equal Opportunity',
          desc: 'Elevates graduates across all regions to reach employers based strictly on demonstrated skill—with zero fees or brokerage.',
        },
        {
          num: '03',
          title: 'Direct Internship & Job Invites',
          desc: 'Send internship or interview invitations directly to consenting candidates after verifying their lab portfolio.',
        },
      ]
    : [
        {
          num: '01',
          title: 'التحقق من مخرجات تطبيقية حقيقية',
          desc: 'اطّلع على مخرجات المتدرب العملية في القيود والقوائم المالية، أكواد Python، تحليلات نقطة التعادل، ومؤشرات الحملات الرقمية.',
        },
        {
          num: '02',
          title: 'إتاحة مجانية وتكافؤ فرص',
          desc: 'ترفع المبادرة فرص الطلبة في المحافظات كافة بالوصول إلى أصحاب العمل استناداً إلى الإتقان العملي دون أي رسوم أو وساطة مالية.',
        },
        {
          num: '03',
          title: 'دعوات تدريب وتوظيف مباشرة',
          desc: 'يتيح النظام إرسال دعوات مقابلات وتدريب ميداني مباشرة للطالب بعد استعراض ملف أعماله وموافقته على الظهور.',
        },
      ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-12 lg:px-8">
      {/* Employers Non-Profit Access Hero */}
      <section className="rounded-[16px] border border-[#1E325C] bg-[#0A1630] p-5 text-[#FAFBFC] sm:p-12 lg:p-16">
        <span className="font-tabular text-xs font-medium tracking-widest text-[#2F6BFF] uppercase">
          {pick(
            'جسر مجاني لأصحاب العمل · ضمن مبادرة SEFT Lab التطوعية',
            'Free Employer Portal · Powered by SEFT Lab Voluntary Initiative'
          )}
        </span>
        <h1
          className="mt-3 max-w-4xl font-semibold tracking-tight"
          style={{ fontSize: 'clamp(28px, 4.4vw, 58px)', lineHeight: 1.15 }}
        >
          {pick(
            'تعرّف على كفاءة الطلبة من مخرجاتهم العملية، لا من السير الذاتية النظرية.',
            'Evaluate Graduate Competence by Verified Outputs, Not Theoretical CVs.'
          )}
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#94A3B8] sm:text-base">
          {pick(
            'في إطار مبادرة SEFT Lab التطوعية غير الربحية لسد فجوة التدريب العملي، تتيح هذه البوابة مجاناً لأصحاب العمل والجامعات معاينة بروفايل الأعمال العملي للطلبة (أكواد بايثون، عمليات وقوائم محاسبية، وتحليلات إدارية وتسويقية مصححة آلياً).',
            'Under SEFT Lab’s non-profit voluntary mission, this portal lets employers and universities review learners’ verified practical work—auto-graded Python projects, financial ledgers, and strategic models—at zero cost.'
          )}
        </p>

        <div className="mt-7 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Link href="/company/dashboard" className="w-full sm:w-auto">
            <Button size="lg" className="w-full sm:w-auto">
              <span>
                {pick(
                  'معاينة جدول الكفاءات التوضيحي',
                  'Preview Candidate Screening Table'
                )}
              </span>
              <DirectionArrow className="h-4 w-4 stroke-[1.5]" />
            </Button>
          </Link>
          <Link href="/leaderboard" className="w-full sm:w-auto">
            <Button
              variant="outline"
              size="lg"
              className="w-full border-[#1E325C] bg-transparent text-[#FAFBFC] hover:border-[#2F6BFF] hover:text-[#2F6BFF] sm:w-auto"
            >
              {pick('استعراض نماذج التقييم', 'Browse Skill Index')}
            </Button>
          </Link>
        </div>
      </section>

      {/* Transparency Notice */}
      <div
        role="note"
        aria-label={pick(
          'إشعار الشفافية للنماذج التوضيحية',
          'Transparency Notice for Sample Models'
        )}
        className="mt-8 flex flex-col justify-between gap-3 rounded-[16px] border border-[#F59E0B]/35 bg-[#FFFBEB]/80 p-4 sm:flex-row sm:items-center dark:border-[#F59E0B]/30 dark:bg-[#1E1607]"
      >
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#B45309] dark:text-[#FBBF24]" />
          <div className="text-xs leading-relaxed text-[#475569] sm:text-sm dark:text-[#E2E8F0]">
            <strong className="text-[#0A1630] dark:text-white">
              {pick(
                'نماذج محاكاة توضيحية — ليست بيانات تشغيلية أو مستفيدين فعليين:',
                'Illustrative Simulation Models — Not Live Operational Beneficiary Data:'
              )}
            </strong>{' '}
            {pick(
              'عينة المرشحين والجهات المدرجة في هذه الصفحة بيانات عرض توضيحية لشرح طريقة تقييم مخرجات الطلبة في مرحلة التوسع، ولا تمثل مستفيدين فعليين أو شراكات رسمية ملزمة.',
              'Sample candidates and partner cards displayed below illustrate hiring and evaluation flows and do not represent live registered beneficiaries or binding corporate agreements.'
            )}
          </div>
        </div>
        <Link
          href="/impact#transparency"
          className="inline-flex shrink-0 items-center gap-1 self-start rounded-full bg-[#0A1630] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2F6BFF] sm:self-center"
        >
          <span>{pick('مؤشرات المبادرة الحقيقية', 'View Live Metrics')}</span>
          <DirectionArrow className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* 3 Practical Output Pillars for Employers */}
      <section className="mt-10 grid grid-cols-1 gap-4 sm:mt-14 sm:gap-6 md:grid-cols-3">
        {pillars.map((item) => (
          <div
            key={item.num}
            className="rounded-[16px] border border-[#E3E8F0] bg-white p-5 sm:p-7 dark:border-[#1E325C] dark:bg-[#0A1630]"
          >
            <span className="font-tabular text-xs font-medium text-[#2F6BFF]">
              {item.num} / {pick('المخرجات العملية', 'Practical Outputs')}
            </span>
            <h2 className="mt-2.5 text-lg font-semibold text-[#0A1630] sm:text-xl dark:text-[#FAFBFC]">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#526077] dark:text-[#94A3B8]">
              {item.desc}
            </p>
          </div>
        ))}
      </section>

      {/* Sample Talent Table */}
      <section className="mt-20">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-tabular text-xs font-medium tracking-widest text-[#2F6BFF] uppercase">
              {pick(
                'PORTFOLIO SIMULATION · نماذج محاكاة توضيحية',
                'PORTFOLIO SIMULATION · ILLUSTRATIVE MODELS'
              )}
            </span>
            <h2 className="mt-2 text-2xl font-medium text-[#0A1630] sm:text-3xl dark:text-[#FAFBFC]">
              {pick(
                'نماذج توضيحية لبروفايلات المتدربين (ليست بيانات مستفيدين فعليين).',
                'Sample Trainee Output Portfolios (Illustrative Only).'
              )}
            </h2>
          </div>
          <Link href="/company/dashboard" className="w-full sm:w-auto">
            <Button variant="outline" className="w-full sm:w-auto">
              <span>
                {pick(
                  `الانتقال لجدول الفرز الكامل (${STUDENTS_DATA.length} مرشح)`,
                  `Open Full Screening Grid (${STUDENTS_DATA.length} Profiles)`
                )}
              </span>
              <DirectionArrow className="h-4 w-4 stroke-[1.5]" />
            </Button>
          </Link>
        </div>

        {/* Mobile Candidate Cards (< md) */}
        <div className="space-y-3 md:hidden">
          {topPreviewStudents.map((s) => (
            <Link
              key={s.id}
              href={`/students/${s.username}`}
              className="block rounded-[16px] border border-[#E3E8F0] bg-white p-4 transition-transform active:scale-[0.99] dark:border-[#1E325C] dark:bg-[#0A1630]"
            >
              <div className="flex items-start justify-between gap-2 border-b border-[#E3E8F0] pb-3 dark:border-[#1E325C]">
                <div>
                  <p className="text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                    {s.fullName}
                  </p>
                  <p className="text-xs text-[#0A1630]/70 dark:text-[#94A3B8]">
                    {s.major} · {s.university}
                  </p>
                </div>
                <span className="font-tabular shrink-0 text-sm font-semibold text-[#2F6BFF]">
                  {s.totalXp.toLocaleString('en-US')} XP
                </span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-2 text-center font-tabular text-[11px]">
                <div className="rounded-[8px] bg-[#F1F4F9] py-1.5 dark:bg-[#0A1630]">
                  <span className="block text-[10px] text-[#526077] dark:text-[#94A3B8]">
                    {pick('محاسبة', 'Acctg')}
                  </span>
                  <span className="font-semibold">{s.labXp.accounting}</span>
                </div>
                <div className="rounded-[8px] bg-[#F1F4F9] py-1.5 dark:bg-[#0A1630]">
                  <span className="block text-[10px] text-[#526077] dark:text-[#94A3B8]">
                    {pick('تسويق', 'Mktg')}
                  </span>
                  <span className="font-semibold">{s.labXp.marketing}</span>
                </div>
                <div className="rounded-[8px] bg-[#F1F4F9] py-1.5 dark:bg-[#0A1630]">
                  <span className="block text-[10px] text-[#526077] dark:text-[#94A3B8]">
                    {pick('إدارة', 'Mgmt')}
                  </span>
                  <span className="font-semibold">{s.labXp.management}</span>
                </div>
                <div className="rounded-[8px] bg-[#F1F4F9] py-1.5 dark:bg-[#0A1630]">
                  <span className="block text-[10px] text-[#526077] dark:text-[#94A3B8]">Python</span>
                  <span className="font-semibold">{s.labXp.python}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>

        {/* Tablet & Desktop Candidate Table (>= md) */}
        <div className="hidden overflow-hidden rounded-[16px] border border-[#E3E8F0] bg-white md:block dark:border-[#1E325C] dark:bg-[#0A1630]">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-sm">
              <thead className="border-b border-[#E3E8F0] bg-[#F1F4F9] text-xs font-medium text-[#0A1630]/65 dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#94A3B8]">
                <tr>
                  <th className="px-5 py-3.5">{pick('المرشح', 'Candidate')}</th>
                  <th className="px-5 py-3.5">{pick('الجامعة والتخصص', 'University & Major')}</th>
                  <th className="px-5 py-3.5">{pick('المحاسبة', 'Accounting')}</th>
                  <th className="px-5 py-3.5">{pick('التسويق', 'Marketing')}</th>
                  <th className="px-5 py-3.5">{pick('الإدارة', 'Management')}</th>
                  <th className="px-5 py-3.5">Python</th>
                  <th className="px-5 py-3.5">{pick('الإجمالي', 'Total')}</th>
                  <th className="px-5 py-3.5 text-end">{pick('الملف', 'Profile')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E8F0] dark:divide-[#1E325C]">
                {topPreviewStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-[#F1F4F9]/60 dark:hover:bg-[#0A1630]/60">
                    <td className="px-5 py-4 font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                      {s.fullName}
                    </td>
                    <td className="px-5 py-4 text-xs text-[#0A1630]/70 dark:text-[#94A3B8]">
                      {s.major} · {s.university}
                    </td>
                    <td className="px-5 py-4 font-tabular text-xs">{s.labXp.accounting} XP</td>
                    <td className="px-5 py-4 font-tabular text-xs">{s.labXp.marketing} XP</td>
                    <td className="px-5 py-4 font-tabular text-xs">{s.labXp.management} XP</td>
                    <td className="px-5 py-4 font-tabular text-xs">{s.labXp.python} XP</td>
                    <td className="px-5 py-4 font-tabular text-sm font-semibold text-[#2F6BFF]">
                      {s.totalXp.toLocaleString('en-US')} XP
                    </td>
                    <td className="px-5 py-4 text-end">
                      <Link
                        href={`/students/${s.username}`}
                        className="text-xs font-medium text-[#2F6BFF] hover:underline"
                      >
                        {pick('عرض البروفايل', 'View Portfolio')}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Simulated Sectors Grid */}
      <section className="mt-20">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-medium text-[#0A1630] dark:text-[#FAFBFC]">
            {pick(
              'شركات نموذجية توضيحية لشرح التكامل مع أصحاب العمل',
              'Sample Employer Organizations Demonstrating Portal Integration'
            )}
          </h2>
          <span className="rounded-full bg-[#F59E0B]/15 px-3 py-1 text-xs font-bold text-[#B45309] dark:text-[#FBBF24]">
            {pick(
              'نماذج محاكاة توضيحية · ليست بيانات تشغيلية',
              'Illustrative Fixtures · Not Live Operational Data'
            )}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {COMPANY_PARTNERS.map((comp) => (
            <div
              key={comp.id}
              className="rounded-[16px] border border-[#E3E8F0] bg-white p-5 dark:border-[#1E325C] dark:bg-[#0A1630]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#0A1630] text-xs font-semibold text-[#FAFBFC] dark:bg-[#2F6BFF]">
                  {comp.initials}
                </span>
                <span className="font-tabular text-xs text-[#0A1630]/55 dark:text-[#94A3B8]">
                  {comp.employeesRange}
                </span>
              </div>
              <h3 className="mt-3 text-base font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                {comp.name}
              </h3>
              <p className="mt-1 text-xs text-[#0A1630]/65 dark:text-[#94A3B8]">
                {comp.industry} · {comp.city}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
