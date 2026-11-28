'use client';

import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  HelpCircle,
  Plus,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/labs/accounting1/engine';
import { explainJournalEntry } from '@/lib/labs/excel-lab/accounting-invariants';
import { classifyAccount } from '@/lib/labs/excel-lab/templates';
import type {
  JournalBalanceAudit,
  StructuredJournalEntry,
} from '@/lib/labs/excel-lab/types';
import { cn } from '@/lib/utils';

interface MobileJournalCardsProps {
  entries: StructuredJournalEntry[];
  audit: JournalBalanceAudit | null;
  canUndo: boolean;
  onOpenNewEntry: () => void;
  onEditEntry: (entry: StructuredJournalEntry) => void;
  onDeleteEntry: (entryRef: string) => void;
  onAutoFixEntry: (entryRef: string) => void;
  onUndo: () => void;
}

export function MobileJournalCards({
  entries,
  audit,
  canUndo,
  onOpenNewEntry,
  onEditEntry,
  onDeleteEntry,
  onAutoFixEntry,
  onUndo,
}: MobileJournalCardsProps) {
  const { pick } = useI18n();
  const [explainedRef, setExplainedRef] = useState<string | null>(null);
  const [swipingRef, setSwipingRef] = useState<string | null>(null);
  const [swipeDeltaX, setSwipeDeltaX] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (
    e: React.TouchEvent<HTMLElement>,
    entryRef: string
  ) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
    setSwipingRef(entryRef);
    setSwipeDeltaX(0);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    if (!touchStartRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dx) < 18) return;
    const clamped = Math.max(-110, Math.min(110, dx));
    setSwipeDeltaX(clamped);
  };

  const handleTouchEnd = (entry: StructuredJournalEntry) => {
    if (swipeDeltaX <= -75) {
      onDeleteEntry(entry.entryRef);
    } else if (swipeDeltaX >= 75) {
      onEditEntry(entry);
    }
    touchStartRef.current = null;
    setSwipingRef(null);
    setSwipeDeltaX(0);
  };

  const totalDebitAll = entries.reduce((s, e) => s + e.totalDebit, 0);
  const totalCreditAll = entries.reduce((s, e) => s + e.totalCredit, 0);
  const isOverallBalanced =
    entries.length > 0 &&
    Math.abs(totalDebitAll - totalCreditAll) < 0.01 &&
    entries.every((e) => e.isBalanced);

  return (
    <div className="relative space-y-3 pb-36 lg:pb-24">
      {/* ملخص التوازن وكشف الأخطاء السريع */}
      <div
        className={cn(
          'rounded-[16px] border p-3.5 transition-colors',
          isOverallBalanced
            ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/20'
            : 'border-amber-200 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/20'
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isOverallBalanced ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
            )}
            <div>
              <p className="text-sm font-bold text-[#0f172a] dark:text-white">
                {entries.length === 0
                  ? pick(
                      'دفتر اليومية جاهز لأول قيد',
                      'Journal ready for your first entry'
                    )
                  : isOverallBalanced
                  ? pick(
                      `جميع القيود متزنة (${entries.length} قيود)`,
                      `All entries balanced (${entries.length} entries)`
                    )
                  : pick(
                      `تحتاج ${audit?.unbalancedEntries.length ?? 0} قيود لمراجعة التوازن`,
                      `${audit?.unbalancedEntries.length ?? 0} entries need balance review`
                    )}
              </p>
              <p className="font-tabular text-xs text-[#475569] dark:text-[#cbd5e1]">
                {pick('المدين:', 'Debit:')} {formatMoney(totalDebitAll)} —{' '}
                {pick('الدائن:', 'Credit:')} {formatMoney(totalCreditAll)}
              </p>
            </div>
          </div>

          {canUndo && (
            <button
              type="button"
              onClick={onUndo}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[#cbd5e1] bg-white px-3 text-xs font-bold text-[#0f172a] hover:bg-slate-50 dark:border-[#1e325c] dark:bg-[#0A1630] dark:text-white"
            >
              <Undo2 className="h-4 w-4 text-[#1e40af]" />
              <span>{pick('تراجع', 'Undo')}</span>
            </button>
          )}
        </div>

        {/* تنبيهات الأرصدة المخالفة للطبيعة */}
        {audit && audit.abnormalBalances.length > 0 && (
          <div className="mt-2.5 space-y-1.5 border-t border-amber-200/80 pt-2.5 dark:border-amber-800/50">
            {audit.abnormalBalances.map((w) => (
              <div
                key={w.accountName}
                className="rounded-[10px] bg-white/90 p-2.5 text-xs text-[#0f172a] dark:bg-[#0A1630] dark:text-[#e2e8f0]"
              >
                <p className="font-bold text-rose-700 dark:text-rose-400">
                  {w.messageAr}
                </p>
                <p className="mt-0.5 text-[#475569] dark:text-[#94a3b8]">
                  {pick('اقتراح الإصلاح:', 'Suggested fix:')}{' '}
                  {w.fixSuggestionAr}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* إرشاد سحب البطاقة باللمس */}
      <p className="text-xs text-[#64748b] dark:text-[#94a3b8]">
        {pick(
          'تلميح للجوال: اسحب البطاقة لليمين للتعديل أو لليسار للحذف، أو استخدم الأزرار مباشرة.',
          'Mobile tip: swipe a card right to edit or left to delete, or use the buttons below.'
        )}
      </p>

      {/* بطاقات القيود */}
      {entries.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-[#cbd5e1] bg-white p-8 text-center dark:border-[#1e325c] dark:bg-[#0A1630]">
          <p className="text-base font-bold text-[#0f172a] dark:text-white">
            {pick('لا توجد قيود مسجلة بعد', 'No journal entries yet')}
          </p>
          <p className="mt-1 text-sm text-[#64748b]">
            {pick(
              'اضغط على زر «+ قيد جديد» بالأسفل لإدخال أول عملية مالية.',
              'Tap "+ New Entry" below to record your first financial transaction.'
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => {
            const isExplained = explainedRef === entry.entryRef;
            const explanation = isExplained ? explainJournalEntry(entry) : null;
            const activeOffset =
              swipingRef === entry.entryRef ? swipeDeltaX : 0;

            return (
              <div
                key={`card-${entry.entryRef}`}
                className="relative overflow-hidden rounded-[18px]"
              >
                {/* خلفية السحب */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-4 text-xs font-bold">
                  <span className="rounded-full bg-[#dbeafe] px-3 py-1 text-[#1e40af]">
                    {pick('تعديل القيد', 'Edit Entry')}
                  </span>
                  <span className="rounded-full bg-rose-100 px-3 py-1 text-rose-700">
                    {pick('حذف القيد', 'Delete Entry')}
                  </span>
                </div>

                <article
                  onTouchStart={(e) => handleTouchStart(e, entry.entryRef)}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={() => handleTouchEnd(entry)}
                  style={{
                    transform:
                      activeOffset !== 0
                        ? `translateX(${activeOffset}px)`
                        : undefined,
                    transition:
                      activeOffset === 0 ? 'transform 180ms ease-out' : 'none',
                  }}
                  className={cn(
                    'relative rounded-[18px] border bg-white p-3.5 shadow-xs dark:bg-[#0A1630]',
                    entry.isBalanced
                      ? 'border-[#e2e8f0] dark:border-[#1e325c]'
                      : 'border-rose-300 ring-1 ring-rose-200 dark:border-rose-800 dark:ring-rose-900'
                  )}
                >
                  {/* ترويسة البطاقة */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f1f5f9] pb-2.5 dark:border-[#1e325c]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#1e40af] px-2.5 py-1 text-xs font-bold text-white">
                        {pick(`قيد ${entry.entryRef}`, `Entry #${entry.entryRef}`)}
                      </span>
                      <span className="font-tabular text-xs font-semibold text-[#475569] dark:text-[#cbd5e1]">
                        {entry.date}
                      </span>
                    </div>

                    <span
                      className={cn(
                        'rounded-full px-2.5 py-1 text-xs font-bold',
                        entry.isBalanced
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                      )}
                    >
                      {entry.isBalanced
                        ? pick('متزن', 'Balanced')
                        : `${pick('فرق', 'Diff')} ${formatMoney(entry.difference)}`}
                    </span>
                  </div>

                  {/* أسطر الحسابات */}
                  <div className="mt-2.5 space-y-2">
                    {entry.lines.map((line) => {
                      const meta = classifyAccount(line.accountName);
                      return (
                        <div
                          key={line.id}
                          className="flex items-center justify-between gap-2 rounded-[12px] bg-[#f8fafc] px-3 py-2 dark:bg-[#070D1F]"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={cn(
                                  'rounded-[6px] px-1.5 py-0.5 text-[11px] font-bold',
                                  line.side === 'debit'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'bg-blue-100 text-[#1e40af] dark:bg-blue-950/60 dark:text-blue-300'
                                )}
                              >
                                {line.side === 'debit'
                                  ? pick('من حـ/', 'Dr.')
                                  : pick('إلى حـ/', 'Cr.')}
                              </span>
                              <span className="truncate text-sm font-bold text-[#0f172a] dark:text-white">
                                {line.accountName ||
                                  pick('حساب غير محدد', 'Unspecified Account')}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] text-[#64748b] dark:text-[#94a3b8]">
                              {meta.code} · {meta.categoryLabelAr}
                            </p>
                          </div>

                          <div className="shrink-0 text-end">
                            <p
                              className={cn(
                                'font-tabular text-sm font-bold',
                                line.side === 'debit'
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : 'text-[#1e40af] dark:text-[#93c5fd]'
                              )}
                            >
                              {formatMoney(line.amount)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* البيان / الوصف */}
                  {entry.description && (
                    <p className="mt-2 text-xs text-[#475569] dark:text-[#cbd5e1]">
                      {pick('البيان:', 'Memo:')} {entry.description}
                    </p>
                  )}

                  {/* تفاصيل الخطأ + اقتراح الإصلاح إن وجد */}
                  {!entry.isBalanced && entry.issuesAr.length > 0 && (
                    <div className="mt-2.5 rounded-[12px] border border-rose-200 bg-rose-50/90 p-2.5 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                      <p className="font-bold">{entry.issuesAr.join('؛ ')}</p>
                      <button
                        type="button"
                        onClick={() => onAutoFixEntry(entry.entryRef)}
                        className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] bg-rose-600 px-3 text-xs font-bold text-white hover:bg-rose-700"
                      >
                        <Wand2 className="h-4 w-4" />
                        <span>
                          {pick(
                            'إصلاح التوازن تلقائياً',
                            'Auto-Balance Entry'
                          )}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* أزرار البطاقة (>= 44px) */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#f1f5f9] pt-2.5 dark:border-[#1e325c]">
                    <button
                      type="button"
                      onClick={() =>
                        setExplainedRef(isExplained ? null : entry.entryRef)
                      }
                      className={cn(
                        'inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-[11px] px-3 text-xs font-bold transition-colors',
                        isExplained
                          ? 'bg-[#1e40af] text-white'
                          : 'bg-[#eff6ff] text-[#1e40af] hover:bg-[#dbeafe] dark:bg-[#0f1f42] dark:text-[#93c5fd]'
                      )}
                    >
                      <HelpCircle className="h-4 w-4" />
                      <span>
                        {pick('اشرح لي هذا القيد', 'Explain this entry')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditEntry(entry)}
                      aria-label={pick(
                        `تعديل القيد ${entry.entryRef}`,
                        `Edit entry ${entry.entryRef}`
                      )}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-[11px] border border-[#cbd5e1] bg-white px-3 text-xs font-bold text-[#334155] hover:bg-slate-50 dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
                    >
                      <Edit3 className="h-4 w-4" />
                      <span>{pick('تعديل', 'Edit')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.entryRef)}
                      aria-label={pick(
                        `حذف القيد ${entry.entryRef}`,
                        `Delete entry ${entry.entryRef}`
                      )}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[11px] border border-rose-200 bg-rose-50 px-2.5 text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* مساعد "اشرح لي هذا القيد" */}
                  {isExplained && explanation && (
                    <div className="mt-3 space-y-2 rounded-[14px] border border-[#bfdbfe] bg-[#eff6ff] p-3 text-xs dark:border-[#1e3a8a] dark:bg-[#0f1f42]">
                      <p className="font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
                        {explanation.summaryAr}
                      </p>
                      <div className="space-y-1.5">
                        {explanation.lines.map((exLine) => (
                          <div
                            key={exLine.lineId}
                            className="rounded-[10px] bg-white p-2.5 text-[#1e293b] dark:bg-[#0A1630] dark:text-[#e2e8f0]"
                          >
                            <p className="font-bold text-[#1e40af] dark:text-[#93c5fd]">
                              {exLine.sideLabelAr} — {exLine.accountName} (
                              {exLine.categoryLabelAr})
                            </p>
                            <p className="mt-0.5 leading-relaxed">
                              {exLine.whyAr}
                            </p>
                          </div>
                        ))}
                      </div>
                      <p className="font-semibold text-[#334155] dark:text-[#cbd5e1]">
                        {explanation.accountingEquationImpactAr}
                      </p>
                    </div>
                  )}
                </article>
              </div>
            );
          })}
        </div>
      )}

      {/* زر عائم "+ قيد جديد" */}
      <button
        type="button"
        onClick={onOpenNewEntry}
        className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] end-4 z-40 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-gradient-to-l from-[#1e3a8a] to-[#2563eb] px-5 text-sm font-bold text-white shadow-[0_10px_28px_rgba(30,64,175,0.38)] active:scale-95 lg:bottom-8 lg:end-8"
      >
        <Plus className="h-5 w-5" />
        <span>{pick('قيد جديد', 'New Entry')}</span>
      </button>
    </div>
  );
}
