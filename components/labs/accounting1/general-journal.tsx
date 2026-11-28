'use client';

import React from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Lock,
  Plus,
  Send,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  createEmptyLine,
  formatMoney,
  roundMoney,
  validateJournalEntry,
} from '@/lib/labs/accounting1/engine';
import type { JournalEntry, JournalEntryType, JournalLine } from '@/lib/labs/accounting1/types';
import { AccountCombobox } from './account-combobox';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface GeneralJournalProps {
  entries: JournalEntry[];
  onAddEntry: (entryType: JournalEntryType) => void;
  onUpdateEntry: (entryId: string, updated: JournalEntry) => void;
  onDeleteEntry: (entryId: string) => void;
  onPostEntry: (entryId: string) => void;
  onUnpostEntry: (entryId: string) => void;
  onPostAllBalanced: () => void;
}

export function GeneralJournal({
  entries,
  onAddEntry,
  onUpdateEntry,
  onDeleteEntry,
  onPostEntry,
  onUnpostEntry,
  onPostAllBalanced,
}: GeneralJournalProps) {
  const balancedUnpostedCount = entries.filter(
    (entry) => !entry.posted && validateJournalEntry(entry).isValid
  ).length;
  const postedCount = entries.filter((entry) => entry.posted).length;

  const handleLineChange = (
    entry: JournalEntry,
    lineId: string,
    patch: Partial<JournalLine>
  ) => {
    const nextLines = entry.lines.map((line) =>
      line.id === lineId ? { ...line, ...patch } : line
    );
    const debitLines = nextLines.filter((l) => l.debit > 0).length;
    const creditLines = nextLines.filter((l) => l.credit > 0).length;
    const nextType: JournalEntryType =
      debitLines > 1 || creditLines > 1 || nextLines.length > 2
        ? 'compound'
        : 'simple';

    onUpdateEntry(entry.id, {
      ...entry,
      type: nextType,
      lines: nextLines,
    });
  };

  const handleAddLine = (
    entry: JournalEntry,
    side: 'debit' | 'credit'
  ) => {
    const newLine = createEmptyLine({
      debit: side === 'debit' ? 0 : 0,
      credit: side === 'credit' ? 0 : 0,
    });
    const nextLines = [...entry.lines, newLine];
    onUpdateEntry(entry.id, {
      ...entry,
      type: nextLines.length > 2 ? 'compound' : entry.type,
      lines: nextLines,
    });
  };

  const handleRemoveLine = (entry: JournalEntry, lineId: string) => {
    if (entry.lines.length <= 2) return;
    const nextLines = entry.lines.filter((l) => l.id !== lineId);
    onUpdateEntry(entry.id, {
      ...entry,
      type: nextLines.length > 2 ? 'compound' : 'simple',
      lines: nextLines,
    });
  };

  return (
    <div className="space-y-4">
      {/* شريط أدوات دفتر اليومية العامة */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#E2E8F0] bg-white p-4 shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0A1630] dark:text-white">
            <BookOpen className="h-4.5 w-4.5 text-[#2F6BFF]" />
            <span>دفتر اليومية العامة (General Journal)</span>
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            سجّل القيود البسيطة والمركبة، وتأكد من تحقق شرط التوازن (∑ مدين = ∑ دائن) قبل الترحيل للأستاذ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onAddEntry('simple')}
            className="gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>قيد بسيط جديد</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onAddEntry('compound')}
            className="gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>قيد مركب جديد (مذكورين)</span>
          </Button>
          {balancedUnpostedCount > 0 && (
            <Button
              type="button"
              size="sm"
              onClick={onPostAllBalanced}
              className="gap-1.5 bg-[#10B981] text-white hover:bg-[#059669]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>ترحيل المتزن ({balancedUnpostedCount})</span>
            </Button>
          )}
        </div>
      </div>

      {/* ملخص عداد القيود */}
      <div className="flex flex-wrap items-center gap-3 text-xs text-[#526077] dark:text-[#94A3B8]">
        <span className="rounded-full border border-[#E2E8F0] bg-white px-3 py-1 font-medium dark:border-[#1E325C] dark:bg-[#0A1630]">
          إجمالي القيود: <strong className="font-tabular text-[#0A1630] dark:text-white">{entries.length}</strong>
        </span>
        <span className="rounded-full border border-emerald-200 bg-emerald-500/10 px-3 py-1 font-medium text-emerald-700 dark:border-emerald-800 dark:text-emerald-300">
          قيود مرحّلة للأستاذ: <strong className="font-tabular">{postedCount}</strong>
        </span>
        {entries.length - postedCount > 0 && (
          <span className="rounded-full border border-amber-200 bg-amber-500/10 px-3 py-1 font-medium text-amber-700 dark:border-amber-800 dark:text-amber-300">
            قيد بانتظار الترحيل: <strong className="font-tabular">{entries.length - postedCount}</strong>
          </span>
        )}
      </div>

      {/* قائمة قيود اليومية بنمط إكسل */}
      {entries.length === 0 ? (
        <div className="rounded-[22px] border border-dashed border-[#CBD5E1] bg-white p-10 text-center dark:border-[#1E325C] dark:bg-[#0A1630]">
          <p className="text-sm font-semibold text-[#0A1630] dark:text-white">
            دفتر اليومية فارغ حالياً
          </p>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            اضغط «قيد بسيط جديد» أو «قيد مركب جديد»، أو اختر عملية من التمرين لبدء الحل.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Button type="button" size="sm" onClick={() => onAddEntry('simple')}>
              <Plus className="ml-1.5 h-3.5 w-3.5" />
              إضافة أول قيد محاسبي
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {entries.map((entry, idx) => {
            const validation = validateJournalEntry(entry);
            const isLocked = entry.posted;

            return (
              <section
                key={entry.id}
                aria-label={`قيد يومية رقم ${idx + 1}`}
                className={cn(
                  'overflow-hidden rounded-[22px] border bg-white shadow-xs transition-colors dark:bg-[#0A1630]',
                  isLocked
                    ? 'border-emerald-300 dark:border-emerald-800/80'
                    : validation.isValid
                    ? 'border-[#2F6BFF]/40 dark:border-[#2F6BFF]/40'
                    : 'border-[#E2E8F0] dark:border-[#1E325C]'
                )}
              >
                {/* رأس القيد */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 dark:border-[#1E325C] dark:bg-[#070D1F]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-tabular rounded-[8px] bg-[#0A1630] px-2.5 py-1 text-xs font-bold text-white dark:bg-[#2F6BFF]">
                      قيد #{idx + 1}
                    </span>
                    <span className="rounded-full border border-[#CBD5E1] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#334155] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#CBD5E1]">
                      {validation.resolvedType === 'compound'
                        ? 'قيد مركب (من/إلى مذكورين)'
                        : 'قيد بسيط (من حـ/ ... إلى حـ/)'}
                    </span>
                    {isLocked ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        مُرحّل إلى دفتر الأستاذ
                      </span>
                    ) : validation.isValid ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        القيد متزن — جاهز للترحيل
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        غير متزن / غير مكتمل
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!isLocked ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          disabled={!validation.isValid}
                          onClick={() => onPostEntry(entry.id)}
                          title={
                            validation.isValid
                              ? 'ترحيل القيد إلى دفتر الأستاذ العام'
                              : 'يُمنع الترحيل قبل توازن المدين والدائن'
                          }
                          className={cn(
                            'gap-1.5 text-xs',
                            validation.isValid
                              ? 'bg-[#2F6BFF] text-white hover:bg-[#2557D6]'
                              : 'cursor-not-allowed bg-[#E2E8F0] text-[#64748B] dark:bg-[#1E325C] dark:text-[#94A3B8]'
                          )}
                        >
                          {validation.isValid ? (
                            <Send className="h-3.5 w-3.5" />
                          ) : (
                            <Lock className="h-3.5 w-3.5" />
                          )}
                          <span>ترحيل إلى دفتر الأستاذ</span>
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => onDeleteEntry(entry.id)}
                          aria-label={`حذف القيد ${idx + 1}`}
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/30"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => onUnpostEntry(entry.id)}
                        className="gap-1.5 text-xs"
                      >
                        <Unlock className="h-3.5 w-3.5" />
                        <span>فك الترحيل للتعديل</span>
                      </Button>
                    )}
                  </div>
                </div>

                {/* حقول التاريخ وشرح القيد */}
                <div className="grid grid-cols-1 gap-3 border-b border-[#E2E8F0] px-4 py-3 sm:grid-cols-12 dark:border-[#1E325C]">
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-[11px] font-semibold text-[#526077] dark:text-[#94A3B8]">
                      التاريخ
                    </label>
                    <input
                      type="date"
                      value={entry.date}
                      disabled={isLocked}
                      onChange={(e) =>
                        onUpdateEntry(entry.id, {
                          ...entry,
                          date: e.target.value,
                        })
                      }
                      className="font-tabular h-9 w-full rounded-[10px] border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0A1630] focus:border-[#2F6BFF] focus:outline-hidden disabled:bg-[#F8FAFC] disabled:opacity-75 dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]"
                    />
                  </div>
                  <div className="sm:col-span-9">
                    <label className="mb-1 block text-[11px] font-semibold text-[#526077] dark:text-[#94A3B8]">
                      شرح القيد (البيان التفسيري للعملية)
                    </label>
                    <input
                      type="text"
                      value={entry.description}
                      disabled={isLocked}
                      placeholder="مثال: إثبات تكوين رأس المال وإيداعه في الصندوق..."
                      onChange={(e) =>
                        onUpdateEntry(entry.id, {
                          ...entry,
                          description: e.target.value,
                        })
                      }
                      className="h-9 w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3 text-xs text-[#0A1630] placeholder:text-[#94A3B8] focus:border-[#2F6BFF] focus:outline-hidden disabled:bg-[#F8FAFC] disabled:opacity-75 dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]"
                    />
                  </div>
                </div>

                {/* جدول سطور القيد (نمط إكسل) */}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-right text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]/70 text-[11px] font-bold text-[#475569] dark:border-[#1E325C] dark:bg-[#070D1F]/70 dark:text-[#94A3B8]">
                        <th className="w-28 px-3 py-2.5">الطرف</th>
                        <th className="px-3 py-2.5">البيان / اسم الحساب (شجرة الحسابات)</th>
                        <th className="w-36 px-3 py-2.5">مدين (منه)</th>
                        <th className="w-36 px-3 py-2.5">دائن (له)</th>
                        <th className="w-16 px-3 py-2.5 text-center">إجراء</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#1E325C]/60">
                      {entry.lines.map((line) => {
                        const sideLabel =
                          line.debit > 0 && line.credit === 0
                            ? 'من حـ/ (مدين)'
                            : line.credit > 0 && line.debit === 0
                            ? 'إلى حـ/ (دائن)'
                            : line.debit > 0 && line.credit > 0
                            ? 'تعارض طرفين'
                            : 'بانتظار المبلغ';

                        return (
                          <tr
                            key={line.id}
                            className="hover:bg-[#F8FAFC]/70 dark:hover:bg-[#0F1E3E]/40"
                          >
                            <td className="px-3 py-2">
                              <span
                                className={cn(
                                  'inline-block rounded-[6px] px-2 py-0.5 text-[11px] font-semibold',
                                  line.debit > 0 && line.credit === 0
                                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                    : line.credit > 0 && line.debit === 0
                                    ? 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                                    : line.debit > 0 && line.credit > 0
                                    ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                    : 'bg-[#F1F5F9] text-[#64748B] dark:bg-[#1E325C] dark:text-[#94A3B8]'
                                )}
                              >
                                {sideLabel}
                              </span>
                            </td>
                            <td className="px-3 py-2">
                              <AccountCombobox
                                value={line.accountId}
                                disabled={isLocked}
                                onChange={(accountId) =>
                                  handleLineChange(entry, line.id, { accountId })
                                }
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={0}
                                step="any"
                                disabled={isLocked}
                                aria-label="مبلغ المدين"
                                value={line.debit === 0 ? '' : line.debit}
                                placeholder="0"
                                onChange={(e) => {
                                  const raw = parseFloat(e.target.value);
                                  handleLineChange(entry, line.id, {
                                    debit: Number.isFinite(raw)
                                      ? Math.max(0, roundMoney(raw))
                                      : 0,
                                  });
                                }}
                                className="font-tabular h-10 w-full rounded-[10px] border border-[#CBD5E1] bg-white px-2.5 text-left text-xs font-semibold text-[#0A1630] focus:border-emerald-500 focus:outline-hidden disabled:bg-[#F8FAFC] disabled:opacity-75 dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="number"
                                min={0}
                                step="any"
                                disabled={isLocked}
                                aria-label="مبلغ الدائن"
                                value={line.credit === 0 ? '' : line.credit}
                                placeholder="0"
                                onChange={(e) => {
                                  const raw = parseFloat(e.target.value);
                                  handleLineChange(entry, line.id, {
                                    credit: Number.isFinite(raw)
                                      ? Math.max(0, roundMoney(raw))
                                      : 0,
                                  });
                                }}
                                className="font-tabular h-10 w-full rounded-[10px] border border-[#CBD5E1] bg-white px-2.5 text-left text-xs font-semibold text-[#0A1630] focus:border-indigo-500 focus:outline-hidden disabled:bg-[#F8FAFC] disabled:opacity-75 dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]"
                              />
                            </td>
                            <td className="px-3 py-2 text-center">
                              <button
                                type="button"
                                disabled={isLocked || entry.lines.length <= 2}
                                onClick={() => handleRemoveLine(entry, line.id)}
                                aria-label="حذف السطر"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#64748B] hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-rose-950/30"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-[#CBD5E1] bg-[#F8FAFC] text-xs font-bold dark:border-[#1E325C] dark:bg-[#070D1F]">
                        <td colSpan={2} className="px-3 py-2.5">
                          {!isLocked && (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleAddLine(entry, 'debit')}
                                className="inline-flex items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0A1630] hover:border-[#2F6BFF] hover:text-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#FAFBFC]"
                              >
                                <Plus className="h-3 w-3" />
                                <span>إضافة سطر (للقيد المركب)</span>
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="font-tabular px-3 py-2.5 text-left text-emerald-700 dark:text-emerald-300">
                          {formatMoney(validation.totalDebit)}
                        </td>
                        <td className="font-tabular px-3 py-2.5 text-left text-indigo-700 dark:text-indigo-300">
                          {formatMoney(validation.totalCredit)}
                        </td>
                        <td className="px-3 py-2.5 text-center text-[11px]">
                          {validation.isBalanced ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              متزن
                            </span>
                          ) : (
                            <span className="font-tabular text-rose-600 dark:text-rose-400">
                              فرق {formatMoney(validation.difference)}
                            </span>
                          )}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* شريط التوازن اللحظي + الصيغة الأكاديمية للقيد */}
                <div className="space-y-2 border-t border-[#E2E8F0] px-4 py-3 dark:border-[#1E325C]">
                  <div
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-xs font-semibold',
                      validation.isValid
                        ? 'border border-emerald-200 bg-emerald-500/10 text-emerald-800 dark:border-emerald-800 dark:text-emerald-200'
                        : 'border border-rose-200 bg-rose-500/10 text-rose-800 dark:border-rose-800 dark:text-rose-200'
                    )}
                  >
                    <span className="flex items-center gap-1.5">
                      {validation.isValid ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                      )}
                      <span>
                        {validation.isValid
                          ? `متزن: مجموع المدين (${formatMoney(validation.totalDebit)}) = مجموع الدائن (${formatMoney(validation.totalCredit)})`
                          : validation.errors[0]}
                      </span>
                    </span>
                    <span className="font-tabular text-[11px] opacity-85">
                      الفرق: {formatMoney(validation.difference)} د.أ
                    </span>
                  </div>

                  {validation.academicLines.length > 0 && (
                    <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-xs dark:border-[#1E325C] dark:bg-[#070D1F]">
                      <p className="mb-1 text-[10.5px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                        الصيغة الأكاديمية في الدفتر:
                      </p>
                      <div className="space-y-0.5 font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                        {validation.academicLines.map((lineText, lineIdx) => (
                          <p
                            key={`${entry.id}-acad-${lineIdx}`}
                            className="whitespace-pre-wrap"
                          >
                            {lineText}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
