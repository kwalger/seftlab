'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  FileSpreadsheet,
  MousePointerClick,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface StaticStage {
  stage: 1 | 3;
  tabLabel: string;
  formula: string;
  columns: string[];
  rows: string[][];
}

const STATIC_STAGES_AR: StaticStage[] = [
  {
    stage: 1,
    tabLabel: '1. دليل الحسابات',
    formula: '=CLASSIFY(B2:E4) -> 100% متوافق مع دليل الحسابات',
    columns: ['الحساب', 'المستند المؤيد', 'المجموعة', 'القائمة المالية'],
    rows: [
      ['النقدية لدى البنك (101)', 'كشف البنك ومستند قبض', '1 - الأصول (مدين)', 'قائمة المركز المالي'],
      ['المعدات والآلات (112)', 'فاتورة شراء وشحن', '1 - الأصول (مدين)', 'قائمة المركز المالي'],
      ['إيرادات الخدمات (501)', 'فاتورة مبيعات داخلية', '5 - الإيرادات (دائن)', 'قائمة الدخل'],
    ],
  },
  {
    stage: 3,
    tabLabel: '3. قائمة الدخل والميزانية',
    formula: 'الأصول (35,000 د.أ) = الالتزامات (0 د.أ) + حقوق الملكية (35,000 د.أ)',
    columns: ['البيان المالي الختامي', 'القائمة', 'الرصيد النهائي', 'التحقق الآلي'],
    rows: [
      ['صافي الربح (8,500 - 3,500)', 'قائمة الدخل', '5,000 د.أ', 'مقاس ومضاف للملكية'],
      ['إجمالي الأصول (نقدية + آلات)', 'المركز المالي', '35,000 د.أ', 'متوازن مع الجانب الأيسر'],
      ['رأس المال + صافي ربح الفترة', 'المركز المالي', '35,000 د.أ', 'صافي التوازن = 0 د.أ'],
    ],
  },
];

const STATIC_STAGES_EN: StaticStage[] = [
  {
    stage: 1,
    tabLabel: '1. Chart of Accounts',
    formula: '=CLASSIFY(B2:E4) -> 100% aligned with the chart of accounts',
    columns: ['Account', 'Source Document', 'Category', 'Financial Statement'],
    rows: [
      ['Cash at Bank (101)', 'Bank Statement & Receipt', '1 - Assets (Debit)', 'Financial Position'],
      ['Equipment & Machinery (112)', 'Purchase & Freight Invoice', '1 - Assets (Debit)', 'Financial Position'],
      ['Service Revenue (501)', 'Internal Sales Invoice', '5 - Revenue (Credit)', 'Income Statement'],
    ],
  },
  {
    stage: 3,
    tabLabel: '3. Income & Balance Sheet',
    formula: 'Assets (35,000 JOD) = Liabilities (0 JOD) + Equity (35,000 JOD)',
    columns: ['Closing Line Item', 'Statement', 'Closing Balance', 'Auto-Check'],
    rows: [
      ['Net Profit (8,500 - 3,500)', 'Income Statement', '5,000 JOD', 'Added to equity'],
      ['Total Assets (Cash + Equipment)', 'Balance Sheet', '35,000 JOD', 'Balanced vs L+E'],
      ['Capital + Period Net Profit', 'Balance Sheet', '35,000 JOD', 'Net variance = 0 JOD'],
    ],
  },
];

interface CostItem {
  ar: string;
  en: string;
  amount: number;
  included: boolean;
  whyAr: string;
  whyEn: string;
}

/** Stage 2 exercise: which invoices form the machine's historical cost? */
const COST_ITEMS: CostItem[] = [
  {
    ar: 'ثمن شراء الآلة الأساسي',
    en: 'Base machine purchase price',
    amount: 12000,
    included: true,
    whyAr: 'ثمن الأصل نفسه، يدخل في التكلفة التاريخية.',
    whyEn: 'The price of the asset itself is part of historical cost.',
  },
  {
    ar: 'الشحن البحري والجمارك',
    en: 'Ocean freight & customs',
    amount: 1500,
    included: true,
    whyAr: 'لازم لوصول الآلة، فيدخل في التكلفة.',
    whyEn: 'Needed to bring the machine in, so it is capitalized.',
  },
  {
    ar: 'التركيب والتشغيل التجريبي',
    en: 'Installation & trial run',
    amount: 1000,
    included: true,
    whyAr: 'لازم لتجهيز الآلة للعمل، فيدخل في التكلفة.',
    whyEn: 'Needed to make the machine ready for use, so it is capitalized.',
  },
  {
    ar: 'مسحوبات شخصية للمالك',
    en: "Owner's personal drawings",
    amount: 800,
    included: false,
    whyAr: 'المنشأة وحدة مستقلة عن مالكها، فلا تدخل.',
    whyEn: 'The business is a separate entity from its owner, so it is excluded.',
  },
];

const CORRECT_TOTAL = COST_ITEMS.filter((i) => i.included).reduce((s, i) => s + i.amount, 0);

export function LiveWorkbookLab() {
  const { isEn, pick } = useI18n();
  const [stage, setStage] = useState<1 | 2 | 3>(2);
  const [picked, setPicked] = useState<boolean[]>(() => COST_ITEMS.map(() => false));
  const [checked, setChecked] = useState(false);

  const DirectionArrow = isEn ? ArrowUpRight : ArrowUpLeft;
  const currency = pick('د.أ', 'JOD');
  const fmt = (n: number) => `${n.toLocaleString('en-US')} ${currency}`;

  const staticStages = isEn ? STATIC_STAGES_EN : STATIC_STAGES_AR;
  const tabs: { stage: 1 | 2 | 3; label: string }[] = [
    { stage: 1, label: staticStages[0].tabLabel },
    { stage: 2, label: pick('2. التكلفة التاريخية', '2. Historical Cost') },
    { stage: 3, label: staticStages[1].tabLabel },
  ];

  const total = COST_ITEMS.reduce((s, item, i) => (picked[i] ? s + item.amount : s), 0);
  const allCorrect = COST_ITEMS.every((item, i) => picked[i] === item.included);
  const activeStatic = staticStages.find((s) => s.stage === stage);

  const toggle = (i: number) => {
    setChecked(false);
    setPicked((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
  };

  const reset = () => {
    setChecked(false);
    setPicked(COST_ITEMS.map(() => false));
  };

  return (
    <div className="overflow-hidden rounded-[28px] border border-[#CBD5E1] bg-white shadow-[0_24px_60px_-24px_rgba(10,22,48,0.22)] dark:border-[#1E325C] dark:bg-[#0A1630]">
      {/* Title bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0A1630] px-4 py-3.5 text-white sm:px-6">
        <div className="flex items-center gap-2.5">
          <FileSpreadsheet className="h-4 w-4 text-[#4C88FF]" />
          <span className="text-xs font-bold sm:text-sm">
            {pick(
              'مختبر المحاسبة · شركة النور للتجهيزات',
              'Accounting Lab · Al-Noor Equipment Co.'
            )}
          </span>
        </div>
        <Link
          href="/lab/accounting"
          className="inline-flex items-center gap-1 rounded-full bg-[#2F6BFF] px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#1D4ED8]"
        >
          <span>{pick('افتح المختبر الكامل', 'Open the full lab')}</span>
          <DirectionArrow className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Stage tabs */}
      <div
        role="tablist"
        className="grid grid-cols-3 gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-[#1E325C] dark:bg-[#070D1F]"
      >
        {tabs.map((t) => {
          const active = t.stage === stage;
          return (
            <button
              key={t.stage}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setStage(t.stage)}
              className={cn(
                'flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border px-2 py-2 text-center text-[11px] font-bold transition-colors sm:justify-between sm:px-3.5 sm:text-start sm:text-xs',
                active
                  ? 'border-[#2F6BFF] bg-white text-[#2F6BFF] dark:bg-[#0F1E3E]'
                  : 'border-[#E2E8F0] bg-white/60 text-[#475569] hover:bg-white dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#CBD5E1]'
              )}
            >
              <span className="line-clamp-2">{t.label}</span>
              {t.stage === 2 && (
                <span className="hidden shrink-0 items-center gap-1 rounded-full bg-[#2F6BFF] px-2 py-0.5 text-[10px] text-white sm:inline-flex">
                  <MousePointerClick className="h-3 w-3" />
                  {pick('جرّب', 'Try')}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {stage === 2 ? (
        <div className="p-4 sm:p-6">
          <p className="text-sm font-semibold text-[#0A1630] dark:text-white">
            {pick(
              'اشترت الشركة آلة جديدة. اضغط على البنود التي تدخل في تكلفتها التاريخية:',
              'The company bought a new machine. Tap the items that belong in its historical cost:'
            )}
          </p>

          <div className="mt-4 flex items-center gap-2 rounded-[12px] border border-[#E2E8F0] px-3 py-2 dark:border-[#1E325C]">
            <span className="rounded bg-[#0A1630] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-[#2F6BFF]">
              fx
            </span>
            <span dir="ltr" className="truncate font-mono text-xs text-[#334155] dark:text-[#CBD5E1]">
              =SUM(selected) → {total.toLocaleString('en-US')} {currency}
            </span>
          </div>

          <ul className="mt-4 space-y-2.5">
            {COST_ITEMS.map((item, i) => {
              const on = picked[i];
              const wrong = checked && on !== item.included;
              const right = checked && on === item.included;
              return (
                <li key={item.en}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(i)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-[16px] border p-3.5 text-start transition-colors sm:p-4',
                      wrong
                        ? 'border-[#EF4444]/60 bg-[#FEF2F2] dark:bg-[#2A1215]'
                        : on
                        ? 'border-[#2F6BFF] bg-[#EEF4FF] dark:bg-[#0F1E3E]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#2F6BFF]/50 dark:border-[#1E325C] dark:bg-[#0A1630]'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border-2 transition-colors',
                        on
                          ? 'border-[#2F6BFF] bg-[#2F6BFF] text-white'
                          : 'border-[#CBD5E1] dark:border-[#334155]'
                      )}
                    >
                      {on && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-[#0A1630] dark:text-white">
                        {isEn ? item.en : item.ar}
                      </span>
                      {checked && (
                        <span
                          className={cn(
                            'mt-1 flex items-start gap-1 text-xs leading-[1.6]',
                            right ? 'text-[#047857] dark:text-[#34D399]' : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                          )}
                        >
                          {right ? (
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          )}
                          {isEn ? item.whyEn : item.whyAr}
                        </span>
                      )}
                    </span>
                    <span className="font-tabular shrink-0 text-sm font-bold text-[#475569] dark:text-[#CBD5E1]">
                      {fmt(item.amount)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setChecked(true)}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#2F6BFF] px-6 text-sm font-bold text-white transition-colors hover:bg-[#1D4ED8]"
              >
                <CheckCircle2 className="h-4 w-4" />
                {pick('صحّح إجابتي', 'Check my answer')}
              </button>
              <button
                type="button"
                onClick={reset}
                aria-label={pick('إعادة التمرين', 'Reset exercise')}
                className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-[#E2E8F0] px-4 text-sm font-semibold text-[#475569] transition-colors hover:bg-[#F1F5F9] dark:border-[#1E325C] dark:text-[#CBD5E1] dark:hover:bg-[#0F1E3E]"
              >
                <RotateCcw className="h-4 w-4" />
                {pick('إعادة', 'Reset')}
              </button>
            </div>
            <p className="font-tabular text-sm font-bold text-[#0A1630] dark:text-white">
              {pick('مجموع اختيارك', 'Your total')}: {fmt(total)}
            </p>
          </div>

          {checked && (
            <div
              role="status"
              className={cn(
                'mt-4 rounded-[16px] px-4 py-3 text-sm font-semibold leading-[1.7]',
                allCorrect
                  ? 'bg-[#10B981]/12 text-[#047857] dark:text-[#34D399]'
                  : 'bg-[#F59E0B]/15 text-[#B45309] dark:text-[#FBBF24]'
              )}
            >
              {allCorrect
                ? pick(
                    `إجابة صحيحة. التكلفة التاريخية للآلة = ${fmt(CORRECT_TOTAL)}. هكذا يصحّح المختبر كل خطوة فوراً.`,
                    `Correct. The machine's historical cost = ${fmt(CORRECT_TOTAL)}. The lab checks every step like this, instantly.`
                  )
                : pick(
                    'فيه بند أو أكثر غلط (معلّم بالأحمر). اسأل نفسك: هل البند لازم لوصول الآلة وتجهيزها للعمل؟',
                    'One or more items are off (marked in red). Ask: is this needed to bring the machine in and make it ready for use?'
                  )}
            </div>
          )}
        </div>
      ) : (
        activeStatic && (
          <>
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-white px-4 py-2 dark:border-[#1E325C] dark:bg-[#0A1630]">
              <span className="rounded bg-[#0A1630] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-[#2F6BFF]">
                fx
              </span>
              <span dir="ltr" className="truncate font-mono text-xs text-[#334155] dark:text-[#CBD5E1]">
                {activeStatic.formula}
              </span>
            </div>
            <div className="overflow-x-auto p-3 sm:p-5">
              <table className="w-full min-w-[540px] border-collapse text-start text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F1F5F9] text-[#475569] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#94A3B8]">
                    {activeStatic.columns.map((col) => (
                      <th key={col} className="px-3 py-2 text-start font-bold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2F6] dark:divide-[#1E325C]">
                  {activeStatic.rows.map((row, idx) => (
                    <tr key={idx}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={cn(
                            'px-3 py-2.5',
                            cIdx === 0
                              ? 'font-bold text-[#0A1630] dark:text-white'
                              : cIdx === row.length - 1
                              ? 'font-tabular font-bold text-[#047857] dark:text-[#34D399]'
                              : 'font-tabular text-[#475569] dark:text-[#CBD5E1]'
                          )}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="px-4 pb-4 text-xs text-[#64748B] sm:px-6 dark:text-[#94A3B8]">
              {pick(
                'هذه المرحلة للعرض هنا. جرّب المرحلة 2 تفاعلياً، أو افتح المختبر الكامل لحل المراحل الثلاث.',
                'This stage is view-only here. Try stage 2 interactively, or open the full lab to solve all three.'
              )}
            </p>
          </>
        )
      )}
    </div>
  );
}
