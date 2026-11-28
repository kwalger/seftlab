'use client';

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Scale,
} from 'lucide-react';
import { ACCOUNT_CATEGORY_META } from '@/lib/labs/accounting1/chart-of-accounts';
import { formatMoney } from '@/lib/labs/accounting1/engine';
import type {
  TrialBalanceMode,
  TrialBalanceReport,
} from '@/lib/labs/accounting1/types';
import { cn } from '@/lib/utils';

interface TrialBalanceViewProps {
  report: TrialBalanceReport;
  mode: TrialBalanceMode;
  onModeChange: (mode: TrialBalanceMode) => void;
  onGoToJournal?: () => void;
}

export function TrialBalanceView({
  report,
  mode,
  onModeChange,
  onGoToJournal,
}: TrialBalanceViewProps) {
  const isTotals = mode === 'totals';
  const isActiveModeBalanced = isTotals
    ? report.isTotalsBalanced
    : report.isBalancesBalanced;

  const activeDebitSum = isTotals
    ? report.sumTotalDebit
    : report.sumDebitBalance;
  const activeCreditSum = isTotals
    ? report.sumTotalCredit
    : report.sumCreditBalance;

  return (
    <div className="space-y-4">
      {/* رأس ميزان المراجعة وزر التبديل */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#E2E8F0] bg-white p-4 shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0A1630] dark:text-white">
            <Scale className="h-4.5 w-4.5 text-[#2F6BFF]" />
            <span>ميزان المراجعة (Trial Balance)</span>
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            بدّل بضغطة زر بين ميزان المراجعة بالمجاميع وميزان المراجعة بالأرصدة للتحقق من توازن الحسابات.
          </p>
        </div>

        <div
          role="group"
          aria-label="نوع ميزان المراجعة"
          className="inline-flex rounded-full border border-[#E2E8F0] bg-[#F8FAFC] p-1 dark:border-[#1E325C] dark:bg-[#070D1F]"
        >
          <button
            type="button"
            onClick={() => onModeChange('totals')}
            className={cn(
              'rounded-full px-4 py-1.5 text-xs font-bold transition-colors',
              mode === 'totals'
                ? 'bg-[#0A1630] text-white shadow-xs dark:bg-[#2F6BFF]'
                : 'text-[#64748B] hover:text-[#0A1630] dark:text-[#94A3B8] dark:hover:text-white'
            )}
          >
            ميزان المراجعة بالمجاميع
          </button>
          <button
            type="button"
            onClick={() => onModeChange('balances')}
            className={cn(
              'rounded-full px-4 py-1.5 text-xs font-bold transition-colors',
              mode === 'balances'
                ? 'bg-[#0A1630] text-white shadow-xs dark:bg-[#2F6BFF]'
                : 'text-[#64748B] hover:text-[#0A1630] dark:text-[#94A3B8] dark:hover:text-white'
            )}
          >
            ميزان المراجعة بالأرصدة
          </button>
        </div>
      </div>

      {/* تنبيه بوجود قيود غير مرحلة */}
      {report.unpostedEntriesCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-amber-200 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-800 dark:border-amber-800 dark:text-amber-200">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              يوجد {report.unpostedEntriesCount} قيداً في دفتر اليومية لم يُرحّل للأستاذ بعد — لا تدخل قيمتها في ميزان المراجعة إلا بعد الترحيل.
            </span>
          </span>
          {onGoToJournal && (
            <button
              type="button"
              onClick={onGoToJournal}
              className="rounded-[8px] border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-50 dark:border-amber-700 dark:bg-[#0A1630] dark:text-amber-200"
            >
              ترحيل القيود
            </button>
          )}
        </div>
      )}

      {report.rows.length === 0 ? (
        <div className="rounded-[22px] border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-[#1E325C] dark:bg-[#0A1630]">
          <Scale className="mx-auto mb-2 h-8 w-8 text-[#94A3B8]" />
          <p className="text-sm font-bold text-[#0A1630] dark:text-white">
            ميزان المراجعة بانتظار الترحيل
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            رحّل قيداً واحداً متزناً على الأقل من دفتر اليومية ليُنشأ ميزان المراجعة بالمجاميع والأرصدة تلقائياً.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-[22px] border border-[#E2E8F0] bg-white shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-right text-xs">
                <thead>
                  <tr className="border-b-2 border-[#0A1630] bg-[#F8FAFC] text-[11.5px] font-bold text-[#0A1630] dark:border-[#2F6BFF] dark:bg-[#070D1F] dark:text-white">
                    <th className="w-24 px-4 py-3">رقم الحساب</th>
                    <th className="px-4 py-3">اسم الحساب</th>
                    <th className="w-32 px-4 py-3">التصنيف</th>
                    <th className="w-40 px-4 py-3 text-left">
                      {isTotals ? 'مجموع المدين (منه)' : 'أرصدة مدينة'}
                    </th>
                    <th className="w-40 px-4 py-3 text-left">
                      {isTotals ? 'مجموع الدائن (له)' : 'أرصدة دائنة'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1E325C]/60">
                  {report.rows.map((row) => {
                    const debitVal = isTotals ? row.totalDebit : row.debitBalance;
                    const creditVal = isTotals ? row.totalCredit : row.creditBalance;
                    const catMeta = ACCOUNT_CATEGORY_META[row.category];

                    return (
                      <tr
                        key={row.accountId}
                        className="hover:bg-[#F8FAFC] dark:hover:bg-[#0F1E3E]/40"
                      >
                        <td className="font-tabular px-4 py-3 font-bold text-[#475569] dark:text-[#CBD5E1]">
                          {row.accountCode}
                        </td>
                        <td className="px-4 py-3 font-bold text-[#0A1630] dark:text-white">
                          حـ/ {row.accountNameAr}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              'inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-medium',
                              catMeta.badgeClass
                            )}
                          >
                            {catMeta.labelAr}
                          </span>
                        </td>
                        <td className="font-tabular px-4 py-3 text-left font-bold text-emerald-700 dark:text-emerald-300">
                          {debitVal > 0 ? formatMoney(debitVal) : '—'}
                        </td>
                        <td className="font-tabular px-4 py-3 text-left font-bold text-indigo-700 dark:text-indigo-300">
                          {creditVal > 0 ? formatMoney(creditVal) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-b-4 border-double border-[#0A1630] bg-[#F8FAFC] text-sm font-extrabold text-[#0A1630] dark:border-[#2F6BFF] dark:bg-[#070D1F] dark:text-white">
                    <td colSpan={3} className="px-4 py-3.5">
                      المجموع الكلي (
                      {isTotals ? 'ميزان المجاميع' : 'ميزان الأرصدة'})
                    </td>
                    <td className="font-tabular px-4 py-3.5 text-left text-emerald-700 dark:text-emerald-300">
                      {formatMoney(activeDebitSum)}
                    </td>
                    <td className="font-tabular px-4 py-3.5 text-left text-indigo-700 dark:text-indigo-300">
                      {formatMoney(activeCreditSum)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* التحقق النهائي من التوازن */}
          <div
            className={cn(
              'flex flex-wrap items-center justify-between gap-3 rounded-[18px] border px-4 py-3.5 text-xs font-semibold',
              isActiveModeBalanced
                ? 'border-emerald-200 bg-emerald-500/10 text-emerald-800 dark:border-emerald-800 dark:text-emerald-200'
                : 'border-rose-200 bg-rose-500/10 text-rose-800 dark:border-rose-800 dark:text-rose-200'
            )}
          >
            <div className="flex items-center gap-2.5">
              {isActiveModeBalanced ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
              ) : (
                <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
              )}
              <div>
                <p className="text-sm font-bold">
                  {isActiveModeBalanced
                    ? 'ميزان المراجعة متزن بالكامل — العمليات المحاسبية سليمة!'
                    : 'ميزان المراجعة غير متزن حالياً'}
                </p>
                <p className="mt-0.5 text-[11.5px] opacity-90">
                  {isActiveModeBalanced
                    ? `تساوى الطرف المدين (${formatMoney(activeDebitSum)} د.أ) مع الطرف الدائن (${formatMoney(activeCreditSum)} د.أ) عبر ${report.postedEntriesCount} قيود مرحّلة.`
                    : `يرجى مراجعة قيود اليومية أو إعادة ترحيل الحسابات لضبط المساواة بين الطرفين.`}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
