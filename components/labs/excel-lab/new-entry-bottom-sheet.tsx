'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { ACCOUNTING1_CHART_OF_ACCOUNTS } from '@/lib/labs/accounting1/chart-of-accounts';
import { formatMoney } from '@/lib/labs/accounting1/engine';
import { roundNum } from '@/lib/labs/excel-lab/formula-engine';
import type {
  StructuredJournalEntry,
  StructuredJournalLine,
} from '@/lib/labs/excel-lab/types';
import { cn } from '@/lib/utils';

interface NewEntryBottomSheetProps {
  open: boolean;
  initialEntry: StructuredJournalEntry | null;
  accountUsageCounts: Record<string, number>;
  nextEntryRef: string;
  onClose: () => void;
  onSaveEntry: (entry: StructuredJournalEntry, previousEntryRef?: string) => void;
}

function createEmptyLines(): StructuredJournalLine[] {
  return [
    {
      id: `line-d-${Date.now()}`,
      accountName: '',
      side: 'debit',
      amount: 0,
      description: '',
    },
    {
      id: `line-c-${Date.now() + 1}`,
      accountName: '',
      side: 'credit',
      amount: 0,
      description: '',
    },
  ];
}

export function NewEntryBottomSheet({
  open,
  initialEntry,
  accountUsageCounts,
  nextEntryRef,
  onClose,
  onSaveEntry,
}: NewEntryBottomSheetProps) {
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [date, setDate] = useState(initialEntry?.date || todayIso);
  const [description, setDescription] = useState(
    initialEntry?.description || ''
  );
  const [lines, setLines] = useState<StructuredJournalLine[]>(
    initialEntry?.lines.length ? initialEntry.lines : createEmptyLines()
  );
  const [pickingAccountForLineId, setPickingAccountForLineId] = useState<
    string | null
  >(null);
  const [accountQuery, setAccountQuery] = useState('');

  // مزامنة الحالة عند فتح الورقة أو تغيير القيد المراد تعديله
  const formSessionKey = `${open}-${initialEntry?.entryRef || 'new'}-${nextEntryRef}`;
  const [lastSessionKey, setLastSessionKey] = useState(formSessionKey);
  if (formSessionKey !== lastSessionKey) {
    setLastSessionKey(formSessionKey);
    if (open) {
      setDate(initialEntry?.date || todayIso);
      setDescription(initialEntry?.description || '');
      setLines(
        initialEntry?.lines.length
          ? initialEntry.lines.map((l) => ({ ...l }))
          : createEmptyLines()
      );
      setPickingAccountForLineId(null);
      setAccountQuery('');
    }
  }

  const sortedAccounts = useMemo(() => {
    const q = accountQuery.trim().toLowerCase();
    return [...ACCOUNTING1_CHART_OF_ACCOUNTS]
      .filter((acc) => {
        if (!q) return true;
        return (
          acc.nameAr.toLowerCase().includes(q) ||
          acc.code.includes(q) ||
          acc.categoryLabelAr.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const useB = accountUsageCounts[b.nameAr] || 0;
        const useA = accountUsageCounts[a.nameAr] || 0;
        if (useB !== useA) return useB - useA;
        return a.code.localeCompare(b.code, 'en');
      });
  }, [accountQuery, accountUsageCounts]);

  const totalDebit = roundNum(
    lines
      .filter((l) => l.side === 'debit')
      .reduce((s, l) => s + Math.max(0, Number(l.amount) || 0), 0)
  );
  const totalCredit = roundNum(
    lines
      .filter((l) => l.side === 'credit')
      .reduce((s, l) => s + Math.max(0, Number(l.amount) || 0), 0)
  );
  const difference = roundNum(Math.abs(totalDebit - totalCredit));
  const hasMissingAccount = lines.some((l) => !l.accountName.trim());
  const isBalanced =
    totalDebit > 0 && difference === 0 && !hasMissingAccount && lines.length >= 2;

  const validationReason = useMemo(() => {
    if (hasMissingAccount) return 'يرجى اختيار اسم الحساب لجميع الأسطر';
    if (totalDebit === 0 && totalCredit === 0) {
      return 'أدخل مبالغ المدين والدائن لحساب التوازن';
    }
    if (difference > 0) {
      const lacking = totalDebit > totalCredit ? 'الدائن' : 'المدين';
      return `غير متزن: أضف ${formatMoney(difference)} إلى جانب ${lacking} ليصبح الفرق صفراً`;
    }
    return 'القيد متزن 100% وجاهز للترحيل الفوري إلى الأستاذ والقوائم';
  }, [hasMissingAccount, totalDebit, totalCredit, difference]);

  if (!open) return null;

  const handleUpdateLine = (
    lineId: string,
    patch: Partial<StructuredJournalLine>
  ) => {
    setLines((prev) =>
      prev.map((l) => (l.id === lineId ? { ...l, ...patch } : l))
    );
  };

  const handleAddLine = () => {
    const defaultSide: 'debit' | 'credit' =
      totalDebit > totalCredit ? 'credit' : 'debit';
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}-${prev.length}`,
        accountName: '',
        side: defaultSide,
        amount: difference > 0 ? difference : 0,
        description: '',
      },
    ]);
  };

  const handleDeleteLine = (lineId: string) => {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((l) => l.id !== lineId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEntry: StructuredJournalEntry = {
      entryRef: initialEntry?.entryRef || nextEntryRef,
      date: date || todayIso,
      description: description.trim() || 'قيد يومية جديدة',
      rows: initialEntry?.rows || [],
      lines: lines.map((l) => ({
        ...l,
        accountName: l.accountName.trim() || 'الصندوق',
        amount: Math.max(0, roundNum(Number(l.amount) || 0)),
        description: l.description.trim() || description.trim(),
      })),
      totalDebit,
      totalCredit,
      difference,
      isBalanced,
      issuesAr: isBalanced ? [] : [validationReason],
    };
    onSaveEntry(cleanedEntry, initialEntry?.entryRef);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={initialEntry ? 'تعديل بطاقة قيد' : 'إضافة قيد جديد'}
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[#0f172a]/55 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        dir="rtl"
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[22px] border border-[#cbd5e1] bg-white shadow-2xl pb-[env(safe-area-inset-bottom)] sm:rounded-[22px] dark:border-[#1e325c] dark:bg-[#0A1630]"
      >
        {/* مقبض الورقة السفلية وترويسة القيد */}
        <div className="border-b border-[#e2e8f0] bg-gradient-to-l from-[#0f172a] to-[#1e40af] px-4 py-3 text-white dark:border-[#1e325c]">
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/30 sm:hidden" />
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">
                {initialEntry
                  ? `تعديل القيد رقم (${initialEntry.entryRef})`
                  : `قيد يومية جديد رقم (${nextEntryRef})`}
              </h2>
              <p className="text-xs text-blue-100">
                اختر الحسابات وأدخل المبالغ؛ الترحيل للقوائم لحظي
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق النافذة"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* جسم النموذج القابل للتمرير */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* التاريخ والبيان */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="entry-date-input"
                className="mb-1 block text-xs font-bold text-[#334155] dark:text-[#cbd5e1]"
              >
                التاريخ
              </label>
              <input
                id="entry-date-input"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[44px] w-full rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] px-3 text-base font-medium text-[#0f172a] focus:border-[#2563eb] focus:bg-white focus:outline-hidden dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="entry-desc-input"
                className="mb-1 block text-xs font-bold text-[#334155] dark:text-[#cbd5e1]"
              >
                البيان / شرح القيد
              </label>
              <input
                id="entry-desc-input"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="مثال: شراء أثاث بشيك بنكي"
                className="min-h-[44px] w-full rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] px-3 text-base font-medium text-[#0f172a] focus:border-[#2563eb] focus:bg-white focus:outline-hidden dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
              />
            </div>
          </div>

          {/* أسطر القيد */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#0f172a] dark:text-white">
                أسطر القيد ({lines.length})
              </span>
              <button
                type="button"
                onClick={handleAddLine}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[#2563eb]/40 bg-[#eff6ff] px-3 text-sm font-bold text-[#1e40af] hover:bg-[#dbeafe] dark:border-[#1e3a8a] dark:bg-[#0f1f42] dark:text-[#93c5fd]"
              >
                <Plus className="h-4 w-4" />
                <span>أضف سطراً (قيد مركب)</span>
              </button>
            </div>

            {lines.map((line, idx) => {
              const isPicking = pickingAccountForLineId === line.id;
              return (
                <div
                  key={line.id}
                  className="rounded-[14px] border border-[#cbd5e1] bg-[#f8fafc] p-3 dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#64748b]">
                      السطر {idx + 1}
                    </span>

                    <div className="flex items-center gap-2">
                      {/* تبديل مدين / دائن */}
                      <div className="grid grid-cols-2 rounded-[10px] border border-[#cbd5e1] bg-white p-0.5 dark:border-[#1e325c] dark:bg-[#0A1630]">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLine(line.id, { side: 'debit' })
                          }
                          className={cn(
                            'min-h-[40px] rounded-[8px] px-3 text-sm font-bold transition-colors',
                            line.side === 'debit'
                              ? 'bg-emerald-600 text-white'
                              : 'text-[#475569] dark:text-[#cbd5e1]'
                          )}
                        >
                          مدين
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLine(line.id, { side: 'credit' })
                          }
                          className={cn(
                            'min-h-[40px] rounded-[8px] px-3 text-sm font-bold transition-colors',
                            line.side === 'credit'
                              ? 'bg-[#1e40af] text-white'
                              : 'text-[#475569] dark:text-[#cbd5e1]'
                          )}
                        >
                          دائن
                        </button>
                      </div>

                      {lines.length > 2 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteLine(line.id)}
                          aria-label={`حذف السطر ${idx + 1}`}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* اختيار الحساب والمبلغ */}
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        onClick={() => {
                          setPickingAccountForLineId(
                            isPicking ? null : line.id
                          );
                          setAccountQuery('');
                        }}
                        className="flex min-h-[44px] w-full items-center justify-between rounded-[11px] border border-[#cbd5e1] bg-white px-3 text-right text-base font-medium text-[#0f172a] hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#0A1630] dark:text-white"
                      >
                        <span
                          className={cn(
                            'truncate',
                            !line.accountName && 'text-[#94a3b8]'
                          )}
                        >
                          {line.accountName || 'اختر الحساب (اضغط للبحث)'}
                        </span>
                        <Search className="h-4 w-4 shrink-0 text-[#64748b]" />
                      </button>
                    </div>

                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        dir="ltr"
                        aria-label={`المبلغ للسطر ${idx + 1}`}
                        value={line.amount > 0 ? String(line.amount) : ''}
                        onChange={(e) => {
                          const cleaned = e.target.value.replace(/[^0-9.]/g, '');
                          const val = cleaned === '' ? 0 : parseFloat(cleaned);
                          handleUpdateLine(line.id, {
                            amount: Number.isFinite(val) ? val : 0,
                          });
                        }}
                        placeholder="0.00"
                        className="font-tabular min-h-[44px] w-full rounded-[11px] border border-[#cbd5e1] bg-white px-3 text-left text-base font-bold text-[#0f172a] focus:border-[#2563eb] focus:outline-hidden dark:border-[#1e325c] dark:bg-[#0A1630] dark:text-white"
                      />
                    </div>
                  </div>

                  {/* منتقي الحسابات مع البحث الفوري والاقتراحات */}
                  {isPicking && (
                    <div className="mt-2.5 rounded-[12px] border border-[#2563eb]/40 bg-white p-2.5 shadow-md dark:border-[#1e3a8a] dark:bg-[#0A1630]">
                      <div className="relative mb-2">
                        <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748b]" />
                        <input
                          type="search"
                          autoFocus
                          value={accountQuery}
                          onChange={(e) => setAccountQuery(e.target.value)}
                          placeholder="ابحث باسم الحساب أو رقمه..."
                          className="min-h-[44px] w-full rounded-[10px] border border-[#cbd5e1] bg-[#f8fafc] pr-9 pl-3 text-base text-[#0f172a] focus:border-[#2563eb] focus:outline-hidden dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
                        />
                      </div>

                      <div className="max-h-48 space-y-1 overflow-y-auto">
                        {sortedAccounts.map((acc) => {
                          const usage = accountUsageCounts[acc.nameAr] || 0;
                          return (
                            <button
                              key={acc.id}
                              type="button"
                              onClick={() => {
                                handleUpdateLine(line.id, {
                                  accountName: acc.nameAr,
                                });
                                setPickingAccountForLineId(null);
                              }}
                              className="flex min-h-[44px] w-full items-center justify-between rounded-[10px] px-3 py-1.5 text-right hover:bg-[#eff6ff] dark:hover:bg-[#16274d]"
                            >
                              <div className="min-w-0">
                                <span className="font-tabular ml-2 text-xs font-bold text-[#1e40af] dark:text-[#93c5fd]">
                                  {acc.code}
                                </span>
                                <span className="text-sm font-bold text-[#0f172a] dark:text-white">
                                  {acc.nameAr}
                                </span>
                                <span className="mr-2 text-xs text-[#64748b]">
                                  ({acc.categoryLabelAr})
                                </span>
                              </div>
                              {usage > 0 && (
                                <span className="shrink-0 rounded-full bg-[#dbeafe] px-2 py-0.5 text-[11px] font-bold text-[#1e40af]">
                                  الأكثر استخداماً
                                </span>
                              )}
                            </button>
                          );
                        })}

                        {accountQuery.trim() &&
                          !sortedAccounts.some(
                            (a) => a.nameAr === accountQuery.trim()
                          ) && (
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLine(line.id, {
                                  accountName: accountQuery.trim(),
                                });
                                setPickingAccountForLineId(null);
                              }}
                              className="flex min-h-[44px] w-full items-center justify-center rounded-[10px] border border-dashed border-[#2563eb] bg-[#eff6ff] px-3 text-sm font-bold text-[#1e40af]"
                            >
                              إدراج حساب مخصص: «{accountQuery.trim()}»
                            </button>
                          )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* شريط التوازن الثابت بالأسفل + زر الحفظ */}
        <div className="border-t border-[#cbd5e1] bg-[#f8fafc] p-3.5 dark:border-[#1e325c] dark:bg-[#070D1F]">
          <div
            className={cn(
              'mb-3 rounded-[12px] border p-2.5 text-sm',
              isBalanced
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
            )}
          >
            <div className="font-tabular flex items-center justify-between gap-2 text-xs font-bold sm:text-sm">
              <span>المدين: {formatMoney(totalDebit)}</span>
              <span>الدائن: {formatMoney(totalCredit)}</span>
              <span>الفرق: {formatMoney(difference)}</span>
            </div>
            <div className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold">
              {isBalanced ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              )}
              <span>{validationReason}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 rounded-[12px] border border-[#cbd5e1] bg-white px-4 text-sm font-bold text-[#334155] hover:bg-slate-100 dark:border-[#1e325c] dark:bg-[#0A1630] dark:text-[#cbd5e1]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="min-h-[44px] flex-[2] rounded-[12px] bg-[#1e40af] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#1e3a8a]"
            >
              {initialEntry ? 'حفظ تعديلات القيد وترحيله' : 'حفظ القيد وترحيله فوراً'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
