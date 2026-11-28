'use client';

import React, { useMemo, useState } from 'react';
import { BookMarked, Layers } from 'lucide-react';
import { ACCOUNT_CATEGORY_META } from '@/lib/labs/accounting1/chart-of-accounts';
import { formatMoney } from '@/lib/labs/accounting1/engine';
import type { AccountCategory, TAccountLedger } from '@/lib/labs/accounting1/types';
import { cn } from '@/lib/utils';

interface TAccountsBoardProps {
  ledgers: TAccountLedger[];
  unpostedCount: number;
  onGoToJournal?: () => void;
}

export function TAccountsBoard({
  ledgers,
  unpostedCount,
  onGoToJournal,
}: TAccountsBoardProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | AccountCategory>('all');

  const filteredLedgers = useMemo(() => {
    if (categoryFilter === 'all') return ledgers;
    return ledgers.filter((l) => l.account.category === categoryFilter);
  }, [ledgers, categoryFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#E2E8F0] bg-white p-4 shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0A1630] dark:text-white">
            <BookMarked className="h-4.5 w-4.5 text-[#2F6BFF]" />
            <span>دفتر الأستاذ العام وحسابات حرف (T-Accounts)</span>
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            تُولّد بطاقات حرف T تلقائياً مع الترصيد الأكاديمي: «رصيد مرحّل» في الطرف الأقل و«رصيد منقول» في الطرف الأكبر.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
              categoryFilter === 'all'
                ? 'bg-[#0A1630] text-white dark:bg-[#2F6BFF]'
                : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#526077] hover:text-[#0A1630] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#94A3B8]'
            )}
          >
            الكل ({ledgers.length})
          </button>
          {(Object.keys(ACCOUNT_CATEGORY_META) as AccountCategory[]).map((cat) => {
            const count = ledgers.filter((l) => l.account.category === cat).length;
            if (count === 0) return null;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                  categoryFilter === cat
                    ? 'bg-[#2F6BFF] text-white'
                    : 'border border-[#E2E8F0] bg-[#F8FAFC] text-[#526077] hover:text-[#0A1630] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#94A3B8]'
                )}
              >
                {ACCOUNT_CATEGORY_META[cat].labelAr} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {ledgers.length === 0 ? (
        <div className="rounded-[22px] border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-[#1E325C] dark:bg-[#0A1630]">
          <Layers className="mx-auto mb-2 h-8 w-8 text-[#94A3B8]" />
          <p className="text-sm font-bold text-[#0A1630] dark:text-white">
            لا توجد حسابات مرحّلة في دفتر الأستاذ بعد
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {unpostedCount > 0
              ? `لديك ${unpostedCount} قيداً في دفتر اليومية لم يُرحّل بعد. اضغط «ترحيل إلى دفتر الأستاذ» ليتم الفرز والترصيد تلقائياً.`
              : 'أضف قيوداً متزنة في دفتر اليومية ثم رحّلها لتظهر بطاقات حرف T هنا فوراً.'}
          </p>
          {onGoToJournal && (
            <button
              type="button"
              onClick={onGoToJournal}
              className="mt-4 inline-flex items-center rounded-[10px] bg-[#2F6BFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2557D6]"
            >
              العودة إلى دفتر اليومية
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {filteredLedgers.map((ledger) => {
            const { account, debitRows, creditRows, balancing } = ledger;
            const catMeta = ACCOUNT_CATEGORY_META[account.category];

            return (
              <article
                key={account.id}
                aria-label={`حساب ${account.nameAr}`}
                className="overflow-hidden rounded-[22px] border border-[#CBD5E1] bg-white shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]"
              >
                {/* رأس البطاقة (اسم الحساب حرف T) */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0A1630] bg-[#F8FAFC] px-4 py-3 dark:border-[#2F6BFF] dark:bg-[#070D1F]">
                  <div className="flex items-center gap-2">
                    <span className="font-tabular rounded-[6px] bg-[#0A1630] px-2 py-0.5 text-[11px] font-bold text-white dark:bg-[#2F6BFF]">
                      {account.code}
                    </span>
                    <h3 className="text-sm font-extrabold text-[#0A1630] dark:text-white">
                      حـ/ {account.nameAr}
                    </h3>
                    <span
                      className={cn(
                        'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                        catMeta.badgeClass
                      )}
                    >
                      {account.categoryLabelAr}
                    </span>
                  </div>

                  <span
                    className={cn(
                      'font-tabular rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                      balancing.balanceType === 'رصيد مدين'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : balancing.balanceType === 'رصيد دائن'
                        ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                        : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    )}
                  >
                    {balancing.balanceType}
                    {balancing.broughtBalanceAmount > 0
                      ? `: ${formatMoney(balancing.broughtBalanceAmount)} د.أ`
                      : ''}
                  </span>
                </div>

                {/* جسم حرف T: اليمين منه (مدين) واليسار له (دائن) */}
                <div className="grid grid-cols-2 divide-x divide-x-reverse divide-[#0A1630]/35 dark:divide-[#2F6BFF]/40">
                  {/* الطرف الأيمن: منه (مدين) */}
                  <div className="flex flex-col justify-between">
                    <div>
                      <div className="border-b border-[#E2E8F0] bg-emerald-500/5 px-3 py-1.5 text-center text-[11px] font-bold text-emerald-800 dark:border-[#1E325C] dark:text-emerald-300">
                        منه (مدين)
                      </div>
                      <div className="min-h-[110px] divide-y divide-[#F1F5F9] px-3 py-1.5 text-xs dark:divide-[#1E325C]/60">
                        {debitRows.length === 0 ? (
                          <p className="py-4 text-center text-[11px] text-[#94A3B8]">
                            — لا توجد حركات مدينة —
                          </p>
                        ) : (
                          debitRows.map((row) => (
                            <div
                              key={row.id}
                              className="flex items-start justify-between gap-2 py-1.5"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                                  {row.counterLabel}
                                </p>
                                <p className="font-tabular text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                                  {row.date}
                                </p>
                              </div>
                              <span className="font-tabular shrink-0 font-bold text-emerald-700 dark:text-emerald-300">
                                {formatMoney(row.amount)}
                              </span>
                            </div>
                          ))
                        )}

                        {balancing.carriedBalanceSide === 'debit' && (
                          <div className="flex items-center justify-between gap-2 rounded-[8px] bg-amber-500/10 px-2 py-1.5 text-amber-800 dark:text-amber-300">
                            <span className="font-bold">رصيد مرحّل (متمم)</span>
                            <span className="font-tabular font-bold">
                              {formatMoney(balancing.carriedBalanceAmount)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-[#0A1630]/35 dark:border-[#2F6BFF]/40">
                      <div className="flex items-center justify-between border-b-4 border-double border-[#0A1630]/60 bg-[#F8FAFC] px-3 py-2 text-xs font-extrabold text-[#0A1630] dark:border-[#2F6BFF]/70 dark:bg-[#070D1F] dark:text-white">
                        <span>المجموع</span>
                        <span className="font-tabular">
                          {formatMoney(balancing.grandTotal)}
                        </span>
                      </div>
                      <div className="min-h-[38px] px-3 py-2 text-xs">
                        {balancing.broughtBalanceSide === 'debit' && (
                          <div className="flex items-center justify-between gap-2 font-bold text-emerald-700 dark:text-emerald-300">
                            <span>رصيد منقول (رصيد مدين)</span>
                            <span className="font-tabular">
                              {formatMoney(balancing.broughtBalanceAmount)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* الطرف الأيسر: له (دائن) */}
                  <div className="flex flex-col justify-between">
                    <div>
                      <div className="border-b border-[#E2E8F0] bg-indigo-500/5 px-3 py-1.5 text-center text-[11px] font-bold text-indigo-800 dark:border-[#1E325C] dark:text-indigo-300">
                        له (دائن)
                      </div>
                      <div className="min-h-[110px] divide-y divide-[#F1F5F9] px-3 py-1.5 text-xs dark:divide-[#1E325C]/60">
                        {creditRows.length === 0 ? (
                          <p className="py-4 text-center text-[11px] text-[#94A3B8]">
                            — لا توجد حركات دائنة —
                          </p>
                        ) : (
                          creditRows.map((row) => (
                            <div
                              key={row.id}
                              className="flex items-start justify-between gap-2 py-1.5"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                                  {row.counterLabel}
                                </p>
                                <p className="font-tabular text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                                  {row.date}
                                </p>
                              </div>
                              <span className="font-tabular shrink-0 font-bold text-indigo-700 dark:text-indigo-300">
                                {formatMoney(row.amount)}
                              </span>
                            </div>
                          ))
                        )}

                        {balancing.carriedBalanceSide === 'credit' && (
                          <div className="flex items-center justify-between gap-2 rounded-[8px] bg-amber-500/10 px-2 py-1.5 text-amber-800 dark:text-amber-300">
                            <span className="font-bold">رصيد مرحّل (متمم)</span>
                            <span className="font-tabular font-bold">
                              {formatMoney(balancing.carriedBalanceAmount)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-[#0A1630]/35 dark:border-[#2F6BFF]/40">
                      <div className="flex items-center justify-between border-b-4 border-double border-[#0A1630]/60 bg-[#F8FAFC] px-3 py-2 text-xs font-extrabold text-[#0A1630] dark:border-[#2F6BFF]/70 dark:bg-[#070D1F] dark:text-white">
                        <span>المجموع</span>
                        <span className="font-tabular">
                          {formatMoney(balancing.grandTotal)}
                        </span>
                      </div>
                      <div className="min-h-[38px] px-3 py-2 text-xs">
                        {balancing.broughtBalanceSide === 'credit' && (
                          <div className="flex items-center justify-between gap-2 font-bold text-indigo-700 dark:text-indigo-300">
                            <span>رصيد منقول (رصيد دائن)</span>
                            <span className="font-tabular">
                              {formatMoney(balancing.broughtBalanceAmount)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
