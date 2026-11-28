'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Landmark,
  Scale,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { formatMoney } from '@/lib/labs/accounting1/engine';
import type {
  IncomeStatementStandard,
  IntegratedStatementsSummary,
  LedgerBucketView,
} from '@/lib/labs/excel-lab/types';
import { cn } from '@/lib/utils';

interface ResponsiveStatementsViewProps {
  section: 'ledger' | 'trial-balance' | 'statements';
  summary: IntegratedStatementsSummary;
  incomeStandard: IncomeStatementStandard;
  onChangeIncomeStandard: (standard: IncomeStatementStandard) => void;
}

export function ResponsiveStatementsView({
  section,
  summary,
  incomeStandard,
  onChangeIncomeStandard,
}: ResponsiveStatementsViewProps) {
  const [expandedAccount, setExpandedAccount] = useState<string | null>(
    summary.ledgerBuckets[0]?.name ?? null
  );
  const [trialViewType, setTrialViewType] = useState<'cards' | 'sticky-table'>(
    'cards'
  );
  const [statementTab, setStatementTab] = useState<
    'income' | 'balance' | 'equity' | 'cash'
  >('income');

  const { ledgerBuckets, fourStatements } = summary;

  // =========================================================================
  // 1) دفتر الأستاذ العام (بطاقات T-Accounts قابلة للتوسيع)
  // =========================================================================
  if (section === 'ledger') {
    return (
      <div className="space-y-3 pb-24">
        <div className="rounded-[16px] border border-[#bfdbfe] bg-[#eff6ff] p-3.5 dark:border-[#1e3a8a] dark:bg-[#0f1f42]">
          <h2 className="text-sm font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
            دفتر الأستاذ العام — بطاقات T-Accounts ({ledgerBuckets.length} حساباً)
          </h2>
          <p className="mt-0.5 text-xs text-[#475569] dark:text-[#cbd5e1]">
            تُرحّل القيود وتُرصّد هنا لحظياً. اضغط على أي حساب لتوسيع تفاصيل طرفي منه وله.
          </p>
        </div>

        {ledgerBuckets.length === 0 ? (
          <div className="rounded-[16px] border border-dashed border-[#cbd5e1] bg-white p-6 text-center text-sm text-[#64748b] dark:border-[#1e325c] dark:bg-[#0A1630]">
            لا توجد حركات مرحلة في الأستاذ بعد. أضف قيداً متزناً من تبويب «اليومية».
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {ledgerBuckets.map((bucket: LedgerBucketView) => {
              const isOpen = expandedAccount === bucket.name;
              const balText =
                bucket.balanceSide === 'closed'
                  ? 'حساب مقفل (0)'
                  : `${formatMoney(bucket.balanceAmount)} (${
                      bucket.balanceSide === 'debit' ? 'رصيد مدين' : 'رصيد دائن'
                    })`;

              return (
                <article
                  key={bucket.name}
                  className={cn(
                    'overflow-hidden rounded-[16px] border bg-white shadow-xs dark:bg-[#0A1630]',
                    bucket.isAbnormalBalance
                      ? 'border-amber-400 ring-1 ring-amber-200'
                      : 'border-[#cbd5e1] dark:border-[#1e325c]'
                  )}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedAccount(isOpen ? null : bucket.name)
                    }
                    className="flex min-h-[56px] w-full items-center justify-between gap-2 px-4 py-3 text-right hover:bg-[#f8fafc] dark:hover:bg-[#0f1f42]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-tabular rounded bg-[#dbeafe] px-2 py-0.5 text-xs font-bold text-[#1e40af]">
                          {bucket.code}
                        </span>
                        <h3 className="truncate text-sm font-bold text-[#0f172a] dark:text-white">
                          حـ/ {bucket.name}
                        </h3>
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748b]">
                        {bucket.categoryLabelAr}
                        {bucket.isAbnormalBalance ? ' — تنبيه: رصيد عكس الطبيعة' : ''}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          'font-tabular rounded-full px-2.5 py-1 text-xs font-bold',
                          bucket.balanceSide === 'debit'
                            ? 'bg-emerald-50 text-emerald-700'
                            : bucket.balanceSide === 'credit'
                            ? 'bg-blue-50 text-[#1e40af]'
                            : 'bg-slate-100 text-slate-600'
                        )}
                      >
                        {balText}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-[#64748b]" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-[#64748b]" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-[#e2e8f0] p-3 dark:border-[#1e325c]">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {/* جانب منه (مدين) */}
                        <div className="rounded-[12px] border border-emerald-200 bg-emerald-50/40 p-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                          <div className="mb-1.5 flex items-center justify-between border-b border-emerald-200 pb-1 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:text-emerald-300">
                            <span>منه (الطرف المدين)</span>
                            <span className="font-tabular">
                              {formatMoney(bucket.debitTotal)}
                            </span>
                          </div>
                          {bucket.debits.length === 0 ? (
                            <p className="text-xs text-[#64748b]">
                              لا توجد حركات مدينة
                            </p>
                          ) : (
                            <ul className="space-y-1">
                              {bucket.debits.map((m, idx) => (
                                <li
                                  key={`${bucket.name}-d-${idx}`}
                                  className="flex items-center justify-between gap-2 text-xs"
                                >
                                  <span className="truncate text-[#1e293b] dark:text-[#e2e8f0]">
                                    {m.counterLabel} ({m.date})
                                  </span>
                                  <span className="font-tabular shrink-0 font-bold text-emerald-700 dark:text-emerald-300">
                                    {formatMoney(m.amount)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        {/* جانب له (دائن) */}
                        <div className="rounded-[12px] border border-blue-200 bg-blue-50/40 p-2.5 dark:border-blue-900/50 dark:bg-blue-950/20">
                          <div className="mb-1.5 flex items-center justify-between border-b border-blue-200 pb-1 text-xs font-bold text-[#1e40af] dark:border-blue-800 dark:text-blue-300">
                            <span>له (الطرف الدائن)</span>
                            <span className="font-tabular">
                              {formatMoney(bucket.creditTotal)}
                            </span>
                          </div>
                          {bucket.credits.length === 0 ? (
                            <p className="text-xs text-[#64748b]">
                              لا توجد حركات دائنة
                            </p>
                          ) : (
                            <ul className="space-y-1">
                              {bucket.credits.map((m, idx) => (
                                <li
                                  key={`${bucket.name}-c-${idx}`}
                                  className="flex items-center justify-between gap-2 text-xs"
                                >
                                  <span className="truncate text-[#1e293b] dark:text-[#e2e8f0]">
                                    {m.counterLabel} ({m.date})
                                  </span>
                                  <span className="font-tabular shrink-0 font-bold text-[#1e40af] dark:text-blue-300">
                                    {formatMoney(m.amount)}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 2) ميزان المراجعة (بطاقات قابلة للتوسيع + جدول ثابت العمود الأول)
  // =========================================================================
  if (section === 'trial-balance') {
    const isTrialBalanced =
      Math.abs(summary.totalTrialDebitSum - summary.totalTrialCreditSum) < 0.01 &&
      Math.abs(summary.totalTrialDebitBalance - summary.totalTrialCreditBalance) < 0.01;

    return (
      <div className="space-y-3 pb-24">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[#cbd5e1] bg-white p-3.5 dark:border-[#1e325c] dark:bg-[#0A1630]">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-[#1e40af]" />
              <h2 className="text-sm font-bold text-[#0f172a] dark:text-white">
                ميزان المراجعة بالمجاميع والأرصدة
              </h2>
            </div>
            <p className="font-tabular mt-1 text-xs text-[#475569] dark:text-[#cbd5e1]">
              مجموع الأرصدة المدينة: {formatMoney(summary.totalTrialDebitBalance)} —
              الدائنة: {formatMoney(summary.totalTrialCreditBalance)} (
              {isTrialBalanced ? 'متزن' : 'يوجد فرق'})
            </p>
          </div>

          <div className="flex rounded-[11px] bg-[#f1f5f9] p-1 dark:bg-[#070D1F]">
            <button
              type="button"
              onClick={() => setTrialViewType('cards')}
              className={cn(
                'min-h-[40px] rounded-[8px] px-3 text-xs font-bold',
                trialViewType === 'cards'
                  ? 'bg-[#1e40af] text-white'
                  : 'text-[#475569] dark:text-[#cbd5e1]'
              )}
            >
              بطاقات ذكية
            </button>
            <button
              type="button"
              onClick={() => setTrialViewType('sticky-table')}
              className={cn(
                'min-h-[40px] rounded-[8px] px-3 text-xs font-bold',
                trialViewType === 'sticky-table'
                  ? 'bg-[#1e40af] text-white'
                  : 'text-[#475569] dark:text-[#cbd5e1]'
              )}
            >
              جدول ثابت العمود
            </button>
          </div>
        </div>

        {trialViewType === 'cards' ? (
          <div className="space-y-2.5">
            {ledgerBuckets.map((b) => (
              <div
                key={`tb-card-${b.name}`}
                className="rounded-[14px] border border-[#cbd5e1] bg-white p-3.5 dark:border-[#1e325c] dark:bg-[#0A1630]"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-tabular ml-2 text-xs font-bold text-[#1e40af]">
                      {b.code}
                    </span>
                    <span className="text-sm font-bold text-[#0f172a] dark:text-white">
                      حـ/ {b.name}
                    </span>
                  </div>
                  <span
                    className={cn(
                      'font-tabular rounded-full px-2.5 py-1 text-xs font-bold',
                      b.balanceSide === 'debit'
                        ? 'bg-emerald-50 text-emerald-700'
                        : b.balanceSide === 'credit'
                        ? 'bg-blue-50 text-[#1e40af]'
                        : 'bg-slate-100 text-slate-600'
                    )}
                  >
                    {b.balanceSide === 'closed'
                      ? 'مقفل'
                      : `${formatMoney(b.balanceAmount)} ${
                          b.balanceSide === 'debit' ? 'مدين' : 'دائن'
                        }`}
                  </span>
                </div>

                <div className="font-tabular mt-2 grid grid-cols-2 gap-2 rounded-[10px] bg-[#f8fafc] p-2 text-xs dark:bg-[#070D1F]">
                  <div>مجموع المدين: {formatMoney(b.debitTotal)}</div>
                  <div>مجموع الدائن: {formatMoney(b.creditTotal)}</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-[16px] border border-[#cbd5e1] bg-white dark:border-[#1e325c] dark:bg-[#0A1630]">
            <table className="w-full min-w-[540px] border-collapse text-xs">
              <thead>
                <tr className="bg-[#1e40af] text-white">
                  <th className="sticky right-0 z-10 bg-[#0f172a] px-3 py-2.5 text-right font-bold">
                    الحساب
                  </th>
                  <th className="px-3 py-2.5 text-left font-bold">مجموع مدين</th>
                  <th className="px-3 py-2.5 text-left font-bold">مجموع دائن</th>
                  <th className="px-3 py-2.5 text-left font-bold">رصيد مدين</th>
                  <th className="px-3 py-2.5 text-left font-bold">رصيد دائن</th>
                </tr>
              </thead>
              <tbody>
                {ledgerBuckets.map((b) => (
                  <tr
                    key={`tb-row-${b.name}`}
                    className="border-t border-[#e2e8f0] dark:border-[#1e325c]"
                  >
                    <td className="sticky right-0 z-10 bg-white px-3 py-2.5 font-bold text-[#0f172a] dark:bg-[#0A1630] dark:text-white">
                      {b.code} · {b.name}
                    </td>
                    <td className="font-tabular px-3 py-2.5 text-left">
                      {formatMoney(b.debitTotal)}
                    </td>
                    <td className="font-tabular px-3 py-2.5 text-left">
                      {formatMoney(b.creditTotal)}
                    </td>
                    <td className="font-tabular px-3 py-2.5 text-left font-bold text-emerald-700">
                      {b.balanceSide === 'debit'
                        ? formatMoney(b.balanceAmount)
                        : '—'}
                    </td>
                    <td className="font-tabular px-3 py-2.5 text-left font-bold text-[#1e40af]">
                      {b.balanceSide === 'credit'
                        ? formatMoney(b.balanceAmount)
                        : '—'}
                    </td>
                  </tr>
                ))}
                <tr className="border-t-2 border-[#1e40af] bg-[#eff6ff] font-bold dark:bg-[#0f1f42]">
                  <td className="sticky right-0 z-10 bg-[#eff6ff] px-3 py-2.5 text-[#1e3a8a] dark:bg-[#0f1f42] dark:text-[#93c5fd]">
                    الإجمالي الكلي
                  </td>
                  <td className="font-tabular px-3 py-2.5 text-left">
                    {formatMoney(summary.totalTrialDebitSum)}
                  </td>
                  <td className="font-tabular px-3 py-2.5 text-left">
                    {formatMoney(summary.totalTrialCreditSum)}
                  </td>
                  <td className="font-tabular px-3 py-2.5 text-left text-emerald-700">
                    {formatMoney(summary.totalTrialDebitBalance)}
                  </td>
                  <td className="font-tabular px-3 py-2.5 text-left text-[#1e40af]">
                    {formatMoney(summary.totalTrialCreditBalance)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // 3) القوائم المالية الأربع مع مفتاح (IAS 1 الحالي / IFRS 18 الجديد)
  // =========================================================================
  return (
    <div className="space-y-3 pb-24">
      {/* مفتاح تبديل قالب القوائم: IAS 1 الحالي / IFRS 18 الجديد */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[#bfdbfe] bg-[#eff6ff] p-3 dark:border-[#1e3a8a] dark:bg-[#0f1f42]">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="h-4 w-4 shrink-0 text-[#1e40af] dark:text-[#93c5fd]" />
          <span className="text-xs font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
            قالب قائمة الدخل:
          </span>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-[12px] bg-white p-1 shadow-xs dark:bg-[#0A1630]">
          <button
            type="button"
            onClick={() => onChangeIncomeStandard('IAS1')}
            className={cn(
              'min-h-[44px] rounded-[9px] px-3 text-xs font-bold transition-colors',
              incomeStandard === 'IAS1'
                ? 'bg-[#1e40af] text-white'
                : 'text-[#475569] dark:text-[#cbd5e1]'
            )}
          >
            الحالي (IAS 1)
          </button>
          <button
            type="button"
            onClick={() => onChangeIncomeStandard('IFRS18')}
            className={cn(
              'min-h-[44px] rounded-[9px] px-3 text-xs font-bold transition-colors',
              incomeStandard === 'IFRS18'
                ? 'bg-[#1e40af] text-white'
                : 'text-[#475569] dark:text-[#cbd5e1]'
            )}
          >
            الجديد (IFRS 18 · 2027)
          </button>
        </div>
      </div>

      {/* تبويبات القوائم الأربع */}
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {[
          { id: 'income' as const, label: 'قائمة الدخل', icon: TrendingUp },
          { id: 'balance' as const, label: 'المركز المالي', icon: Landmark },
          { id: 'equity' as const, label: 'حقوق الملكية', icon: Scale },
          { id: 'cash' as const, label: 'التدفقات النقدية', icon: Wallet },
        ].map((t) => {
          const Icon = t.icon;
          const active = statementTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatementTab(t.id)}
              className={cn(
                'flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border px-2.5 text-xs font-bold transition-colors',
                active
                  ? 'border-[#1e40af] bg-[#1e40af] text-white'
                  : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#eff6ff] dark:border-[#1e325c] dark:bg-[#0A1630] dark:text-[#cbd5e1]'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. قائمة الدخل */}
      {statementTab === 'income' && (
        <div className="space-y-3 rounded-[18px] border border-[#cbd5e1] bg-white p-4 dark:border-[#1e325c] dark:bg-[#0A1630]">
          <div className="border-b border-[#e2e8f0] pb-2.5 dark:border-[#1e325c]">
            <h3 className="text-sm font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
              {incomeStandard === 'IFRS18'
                ? 'قائمة الأرباح والخسائر وفق IFRS 18 (فئات التشغيل والاستثمار والتمويل)'
                : 'قائمة الدخل وفق IAS 1 الحالي'}
            </h3>
            <p className="mt-0.5 text-xs text-[#64748b]">
              {fourStatements.mpmNoteAr}
            </p>
          </div>

          {incomeStandard === 'IAS1' ? (
            <div className="space-y-3 text-sm">
              <div>
                <h4 className="mb-1.5 text-xs font-bold text-emerald-700">
                  الإيرادات
                </h4>
                <div className="space-y-1">
                  {[...fourStatements.revenues, ...fourStatements.investingItems].map(
                    (r) => (
                      <div
                        key={`rev-${r.name}`}
                        className="flex justify-between rounded-[10px] bg-[#f8fafc] px-3 py-2 dark:bg-[#070D1F]"
                      >
                        <span>حـ/ {r.name}</span>
                        <span className="font-tabular font-bold text-emerald-700">
                          {formatMoney(r.amount)}
                        </span>
                      </div>
                    )
                  )}
                </div>
              </div>

              <div>
                <h4 className="mb-1.5 text-xs font-bold text-rose-700">
                  المشتريات والمصروفات
                </h4>
                <div className="space-y-1">
                  {[...fourStatements.expenses, ...fourStatements.financingItems].map(
                    (e) => (
                      <div
                        key={`exp-${e.name}`}
                        className="flex justify-between rounded-[10px] bg-[#f8fafc] px-3 py-2 dark:bg-[#070D1F]"
                      >
                        <span>حـ/ {e.name}</span>
                        <span className="font-tabular font-bold text-rose-700">
                          ({formatMoney(e.amount)})
                        </span>
                      </div>
                    )
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="rounded-[12px] border border-[#dbeafe] bg-[#f8fafc] p-3 dark:border-[#1e325c] dark:bg-[#070D1F]">
                <h4 className="text-xs font-bold text-[#1e40af]">
                  1. فئة التشغيل (Operating Category)
                </h4>
                <div className="mt-2 space-y-1">
                  {fourStatements.revenues.map((r) => (
                    <div key={`op-r-${r.name}`} className="flex justify-between text-xs">
                      <span>إيراد: حـ/ {r.name}</span>
                      <span className="font-tabular font-bold text-emerald-700">
                        +{formatMoney(r.amount)}
                      </span>
                    </div>
                  ))}
                  {fourStatements.expenses.map((e) => (
                    <div key={`op-e-${e.name}`} className="flex justify-between text-xs">
                      <span>تكلفة/مصروف: حـ/ {e.name}</span>
                      <span className="font-tabular font-bold text-rose-700">
                        -{formatMoney(e.amount)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="font-tabular mt-2 flex justify-between border-t border-[#cbd5e1] pt-2 text-xs font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
                  <span>الربح / (الخسارة) التشغيلي (مجموع فرعي إلزامي):</span>
                  <span>{formatMoney(fourStatements.operatingProfit)}</span>
                </div>
              </div>

              <div className="rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] p-3 dark:border-[#1e325c] dark:bg-[#070D1F]">
                <h4 className="text-xs font-bold text-[#1e40af]">
                  2. فئة الاستثمار (Investing Category)
                </h4>
                <div className="mt-1.5 flex justify-between text-xs font-semibold">
                  <span>عوائد استثمارية وعقارية</span>
                  <span className="font-tabular">
                    {formatMoney(
                      fourStatements.investingItems.reduce((s, i) => s + i.amount, 0)
                    )}
                  </span>
                </div>
                <div className="font-tabular mt-2 flex justify-between border-t border-[#cbd5e1] pt-2 text-xs font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
                  <span>الربح قبل التمويل وضرائب الدخل:</span>
                  <span>{formatMoney(fourStatements.profitBeforeFinancingAndTax)}</span>
                </div>
              </div>

              <div className="rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] p-3 dark:border-[#1e325c] dark:bg-[#070D1F]">
                <h4 className="text-xs font-bold text-[#1e40af]">
                  3. فئة التمويل (Financing Category)
                </h4>
                <div className="mt-1.5 flex justify-between text-xs font-semibold">
                  <span>تكاليف التمويل والفوائد</span>
                  <span className="font-tabular text-rose-700">
                    -{formatMoney(fourStatements.netFinancingCost)}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div
            className={cn(
              'font-tabular flex items-center justify-between rounded-[12px] p-3 text-sm font-bold',
              fourStatements.netIncome >= 0
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-rose-800'
            )}
          >
            <span>صافي الربح / (الخسارة) للفترة</span>
            <span>{formatMoney(fourStatements.netIncome)}</span>
          </div>
        </div>
      )}

      {/* 2. قائمة المركز المالي */}
      {statementTab === 'balance' && (
        <div className="space-y-3 rounded-[18px] border border-[#cbd5e1] bg-white p-4 dark:border-[#1e325c] dark:bg-[#0A1630]">
          <div className="flex items-center justify-between gap-2 border-b border-[#e2e8f0] pb-2.5 dark:border-[#1e325c]">
            <h3 className="text-sm font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
              قائمة المركز المالي (الميزانية العمومية)
            </h3>
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold',
                fourStatements.isBalanceSheetBalanced
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              )}
            >
              {fourStatements.isBalanceSheetBalanced ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              <span>
                {fourStatements.isBalanceSheetBalanced ? 'متزنة 100%' : 'غير متزنة'}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="space-y-1.5 rounded-[14px] border border-emerald-200 bg-emerald-50/30 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <h4 className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                جانب الأصول (الموجودات)
              </h4>
              {fourStatements.assets.map((a) => (
                <div
                  key={`bs-a-${a.name}`}
                  className="flex justify-between text-xs"
                >
                  <span>حـ/ {a.name}</span>
                  <span className="font-tabular font-bold">
                    {formatMoney(a.amount)}
                  </span>
                </div>
              ))}
              <div className="font-tabular flex justify-between border-t border-emerald-200 pt-2 text-sm font-bold text-emerald-800 dark:text-emerald-300">
                <span>إجمالي الأصول</span>
                <span>{formatMoney(fourStatements.totalAssets)}</span>
              </div>
            </div>

            <div className="space-y-1.5 rounded-[14px] border border-blue-200 bg-blue-50/30 p-3 dark:border-blue-900/50 dark:bg-blue-950/20">
              <h4 className="text-xs font-bold text-[#1e40af] dark:text-[#93c5fd]">
                جانب الالتزامات وحقوق الملكية
              </h4>
              {fourStatements.liabilities.map((l) => (
                <div
                  key={`bs-l-${l.name}`}
                  className="flex justify-between text-xs"
                >
                  <span>حـ/ {l.name} (التزام)</span>
                  <span className="font-tabular font-bold">
                    {formatMoney(l.amount)}
                  </span>
                </div>
              ))}
              {fourStatements.equityCapital.map((eq) => (
                <div
                  key={`bs-eq-${eq.name}`}
                  className="flex justify-between text-xs"
                >
                  <span>حـ/ {eq.name}</span>
                  <span className="font-tabular font-bold">
                    {formatMoney(eq.amount)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between text-xs text-[#1e40af]">
                <span>صافي الربح / (الخسارة) المرحّل</span>
                <span className="font-tabular font-bold">
                  {formatMoney(fourStatements.netIncome)}
                </span>
              </div>
              {fourStatements.drawingsAmount !== 0 && (
                <div className="flex justify-between text-xs text-rose-700">
                  <span>يُطرح: المسحوبات الشخصية</span>
                  <span className="font-tabular font-bold">
                    -{formatMoney(fourStatements.drawingsAmount)}
                  </span>
                </div>
              )}
              <div className="font-tabular flex justify-between border-t border-blue-200 pt-2 text-sm font-bold text-[#1e40af] dark:text-[#93c5fd]">
                <span>إجمالي الالتزامات والملكية</span>
                <span>
                  {formatMoney(
                    fourStatements.totalLiabilities + fourStatements.totalEquity
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. قائمة التغيرات في حقوق الملكية */}
      {statementTab === 'equity' && (
        <div className="space-y-2.5 rounded-[18px] border border-[#cbd5e1] bg-white p-4 text-sm dark:border-[#1e325c] dark:bg-[#0A1630]">
          <h3 className="border-b border-[#e2e8f0] pb-2 text-sm font-bold text-[#1e3a8a] dark:border-[#1e325c] dark:text-[#93c5fd]">
            قائمة التغيرات في حقوق الملكية
          </h3>
          <div className="flex justify-between rounded-[10px] bg-[#f8fafc] px-3 py-2 dark:bg-[#070D1F]">
            <span>رأس المال الأساسي</span>
            <span className="font-tabular font-bold">
              {formatMoney(fourStatements.openingCapital)}
            </span>
          </div>
          <div className="flex justify-between rounded-[10px] bg-[#f8fafc] px-3 py-2 dark:bg-[#070D1F]">
            <span>يُضاف: إضافات رأس المال</span>
            <span className="font-tabular font-bold text-emerald-700">
              +{formatMoney(fourStatements.capitalAdditions)}
            </span>
          </div>
          <div className="flex justify-between rounded-[10px] bg-[#f8fafc] px-3 py-2 dark:bg-[#070D1F]">
            <span>يُضاف / يُطرح: صافي الربح أو الخسارة</span>
            <span className="font-tabular font-bold text-[#1e40af]">
              {formatMoney(fourStatements.netIncome)}
            </span>
          </div>
          <div className="flex justify-between rounded-[10px] bg-[#f8fafc] px-3 py-2 dark:bg-[#070D1F]">
            <span>يُطرح: المسحوبات الشخصية</span>
            <span className="font-tabular font-bold text-rose-700">
              -{formatMoney(fourStatements.drawingsAmount)}
            </span>
          </div>
          <div className="font-tabular flex justify-between rounded-[12px] bg-[#eff6ff] p-3 font-bold text-[#1e3a8a] dark:bg-[#0f1f42] dark:text-[#93c5fd]">
            <span>صافي حقوق الملكية آخر الفترة</span>
            <span>{formatMoney(fourStatements.closingEquity)}</span>
          </div>
        </div>
      )}

      {/* 4. قائمة التدفقات النقدية */}
      {statementTab === 'cash' && (
        <div className="space-y-2.5 rounded-[18px] border border-[#cbd5e1] bg-white p-4 text-sm dark:border-[#1e325c] dark:bg-[#0A1630]">
          <h3 className="border-b border-[#e2e8f0] pb-2 text-sm font-bold text-[#1e3a8a] dark:border-[#1e325c] dark:text-[#93c5fd]">
            قائمة التدفقات النقدية (الصندوق + البنك)
          </h3>
          <div className="flex justify-between rounded-[10px] bg-[#f8fafc] px-3 py-2.5 dark:bg-[#070D1F]">
            <span>التدفقات النقدية من الأنشطة التشغيلية</span>
            <span className="font-tabular font-bold">
              {formatMoney(fourStatements.operatingCashFlow)}
            </span>
          </div>
          <div className="flex justify-between rounded-[10px] bg-[#f8fafc] px-3 py-2.5 dark:bg-[#070D1F]">
            <span>التدفقات النقدية من الأنشطة الاستثمارية</span>
            <span className="font-tabular font-bold">
              {formatMoney(fourStatements.investingCashFlow)}
            </span>
          </div>
          <div className="flex justify-between rounded-[10px] bg-[#f8fafc] px-3 py-2.5 dark:bg-[#070D1F]">
            <span>التدفقات النقدية من الأنشطة التمويلية</span>
            <span className="font-tabular font-bold">
              {formatMoney(fourStatements.financingCashFlow)}
            </span>
          </div>
          <div className="font-tabular flex justify-between rounded-[12px] bg-emerald-50 p-3 font-bold text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
            <span>رصيد النقدية آخر الفترة (مطابق للصندوق + البنك)</span>
            <span>{formatMoney(fourStatements.endingCashAndBank)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
