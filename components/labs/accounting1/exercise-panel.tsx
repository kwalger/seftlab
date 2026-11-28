'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  CloudUpload,
  Eye,
  EyeOff,
  FileCheck2,
  Lightbulb,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  ACCOUNTING1_EXERCISES,
  FREE_PRACTICE_EXERCISE_ID,
} from '@/lib/labs/accounting1/exercises';
import type {
  AccountingExercise,
  ExerciseAuditResult,
  JournalEntry,
  LabSubmissionReceipt,
} from '@/lib/labs/accounting1/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ExercisePanelProps {
  activeExerciseId: string;
  entries: JournalEntry[];
  lastAudit: ExerciseAuditResult | null;
  latestSubmission?: LabSubmissionReceipt;
  isSubmitting: boolean;
  onSelectExercise: (exerciseId: string) => void;
  onPrepareTransactionEntry: (txId: string, date: string, title: string) => void;
  onRunAudit: () => void;
  onSubmitSolution: () => void;
  onResetExercise: () => void;
}

export function ExercisePanel({
  activeExerciseId,
  entries,
  lastAudit,
  latestSubmission,
  isSubmitting,
  onSelectExercise,
  onPrepareTransactionEntry,
  onRunAudit,
  onSubmitSolution,
  onResetExercise,
}: ExercisePanelProps) {
  const [revealedModelTxIds, setRevealedModelTxIds] = useState<
    Record<string, boolean>
  >({});

  const activeExercise: AccountingExercise | undefined =
    ACCOUNTING1_EXERCISES.find((ex) => ex.id === activeExerciseId);

  const toggleModelPreview = (txId: string) => {
    setRevealedModelTxIds((prev) => ({ ...prev, [txId]: !prev[txId] }));
  };

  return (
    <div className="space-y-4">
      {/* شريط اختيار التمرين */}
      <div className="rounded-[22px] border border-[#E2E8F0] bg-white p-4 shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#0A1630] dark:text-white">
              <Sparkles className="h-4 w-4 text-[#2F6BFF]" />
              <span>بنك تمارين وتطبيقات محاسبة (1)</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              اختر مسألة تطبيقية للتدريب والتدقيق الفوري، أو استخدم المختبر الحر لتسجيل أي قيود من اختيارك.
            </p>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetExercise}
            className="gap-1.5 text-xs text-[#526077] hover:text-rose-600 dark:text-[#94A3B8]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>إعادة ضبط التمرين</span>
          </Button>
        </div>

        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {ACCOUNTING1_EXERCISES.map((ex) => {
            const active = activeExerciseId === ex.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => onSelectExercise(ex.id)}
                className={cn(
                  'flex shrink-0 flex-col items-start gap-0.5 rounded-[14px] border px-3.5 py-2.5 text-right transition-all',
                  active
                    ? 'border-[#2F6BFF] bg-[#2F6BFF] text-white shadow-sm'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0A1630] hover:border-[#2F6BFF]/60 dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]'
                )}
              >
                <span
                  className={cn(
                    'text-[10px] font-bold',
                    active ? 'text-white/85' : 'text-[#2F6BFF]'
                  )}
                >
                  تمرين {ex.number} · {ex.difficulty}
                </span>
                <span className="text-xs font-bold whitespace-nowrap">
                  {ex.title}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => onSelectExercise(FREE_PRACTICE_EXERCISE_ID)}
            className={cn(
              'flex shrink-0 flex-col items-start gap-0.5 rounded-[14px] border px-3.5 py-2.5 text-right transition-all',
              activeExerciseId === FREE_PRACTICE_EXERCISE_ID
                ? 'border-[#0A1630] bg-[#0A1630] text-white shadow-sm dark:border-[#2F6BFF] dark:bg-[#2F6BFF]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0A1630] hover:border-[#2F6BFF]/60 dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]'
            )}
          >
            <span className="text-[10px] font-bold opacity-80">مساحة مفتوحة</span>
            <span className="text-xs font-bold whitespace-nowrap">
              المختبر الحر (قيود مفتوحة)
            </span>
          </button>
        </div>
      </div>

      {/* تفاصيل التمرين المختار + عملياته + أزرار التدقيق والتسليم */}
      {activeExercise ? (
        <div className="rounded-[22px] border border-[#E2E8F0] bg-white p-4 shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-3 dark:border-[#1E325C]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#2F6BFF]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#2F6BFF]">
                  {activeExercise.topicTag}
                </span>
                <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                  {activeExercise.transactions.length} عمليات مالية مطلوبة
                </span>
              </div>
              <h3 className="mt-1.5 text-base font-bold text-[#0A1630] dark:text-white">
                {activeExercise.title}
              </h3>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                {activeExercise.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={onRunAudit}
                className="gap-1.5 bg-[#0A1630] text-white hover:bg-[#132952] dark:bg-[#2F6BFF] dark:hover:bg-[#2557D6]"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>تدقيق الحل</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={isSubmitting || entries.length === 0}
                onClick={onSubmitSolution}
                className="gap-1.5 border-[#10B981]/40 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300 dark:hover:bg-emerald-950/30"
              >
                <CloudUpload className="h-3.5 w-3.5" />
                <span>{isSubmitting ? 'جاري التسليم...' : 'تسليم الحل'}</span>
              </Button>
            </div>
          </div>

          {/* قائمة عمليات التمرين */}
          <div className="mt-3 grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            {activeExercise.transactions.map((tx, idx) => {
              const linkedEntry = entries.find(
                (e) => e.exerciseTransactionId === tx.id
              );
              const expected = activeExercise.expectedEntries.find(
                (e) => e.transactionId === tx.id
              );
              const isLinkedPosted = Boolean(linkedEntry?.posted);

              return (
                <div
                  key={tx.id}
                  className={cn(
                    'flex flex-col justify-between gap-2 rounded-[14px] border p-3 text-xs transition-colors',
                    isLinkedPosted
                      ? 'border-emerald-200 bg-emerald-500/5 dark:border-emerald-800/70'
                      : linkedEntry
                      ? 'border-[#2F6BFF]/35 bg-[#2F6BFF]/5 dark:border-[#2F6BFF]/40'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E325C] dark:bg-[#070D1F]'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-tabular rounded-[6px] bg-[#0A1630]/10 px-2 py-0.5 text-[10.5px] font-bold text-[#0A1630] dark:bg-white/10 dark:text-white">
                          عملية #{idx + 1}
                        </span>
                        {tx.amountHint && (
                          <span className="font-tabular text-[10.5px] font-semibold text-[#2F6BFF]">
                            {tx.amountHint}
                          </span>
                        )}
                      </div>
                      <p className="leading-relaxed font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                        {tx.textAr}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {linkedEntry ? (
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 text-[11px] font-bold',
                          isLinkedPosted
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-[#2F6BFF]'
                        )}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isLinkedPosted
                          ? 'مُسجلة ومُرحّلة للأستاذ'
                          : 'مُسجلة باليومية (تنتظر الترحيل)'}
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        لم يُنشأ قيدها بعد
                      </span>
                    )}

                    {!linkedEntry && expected && (
                      <button
                        type="button"
                        onClick={() =>
                          onPrepareTransactionEntry(
                            tx.id,
                            tx.date,
                            expected.title
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-[8px] border border-[#2F6BFF]/30 bg-white px-2.5 py-1 text-[11px] font-bold text-[#2F6BFF] hover:bg-[#2F6BFF] hover:text-white dark:bg-[#0A1630]"
                      >
                        <Plus className="h-3 w-3" />
                        <span>تحضير قيدها في اليومية</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* إيصال التسليم إن وُجد */}
          {latestSubmission && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-emerald-200 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-800 dark:border-emerald-800 dark:text-emerald-200">
              <span className="flex items-center gap-2 font-bold">
                <FileCheck2 className="h-4 w-4 text-emerald-600" />
                <span>
                  آخر تسليم مسجّل: {latestSubmission.scorePct}% ({latestSubmission.postedCount}/{latestSubmission.entriesCount} قيود مرحّلة) —{' '}
                  {latestSubmission.storageMode === 'firestore'
                    ? 'تم الحفظ في Firestore بنجاح'
                    : 'تم توثيق إيصال التسليم محلياً'}
                </span>
              </span>
              <span className="font-tabular text-[11px] opacity-85">
                {new Date(latestSubmission.submittedAt).toLocaleTimeString('ar-JO')}
              </span>
            </div>
          )}

          {/* نتائج تدقيق الحل */}
          {lastAudit && lastAudit.exerciseId === activeExercise.id && (
            <div className="mt-4 space-y-3 border-t border-[#E2E8F0] pt-4 dark:border-[#1E325C]">
              <div
                className={cn(
                  'flex flex-wrap items-center justify-between gap-3 rounded-[16px] border px-4 py-3 text-xs',
                  lastAudit.isPerfect
                    ? 'border-emerald-300 bg-emerald-500/10 text-emerald-900 dark:border-emerald-800 dark:text-emerald-100'
                    : 'border-amber-300 bg-amber-500/10 text-amber-900 dark:border-amber-800 dark:text-amber-100'
                )}
              >
                <div className="flex items-center gap-2.5">
                  {lastAudit.isPerfect ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
                  )}
                  <div>
                    <p className="text-sm font-bold">
                      نتيجة التدقيق: {lastAudit.overallScorePct}% ({lastAudit.correctCount} من {lastAudit.totalTransactions} صحيحة ومُرحّلة)
                    </p>
                    <p className="mt-0.5 text-xs opacity-90">
                      {lastAudit.summaryAr}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {lastAudit.items.map((item, idx) => {
                  const isRevealed = Boolean(revealedModelTxIds[item.transactionId]);
                  return (
                    <div
                      key={item.transactionId}
                      className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs dark:border-[#1E325C] dark:bg-[#070D1F]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              'rounded-full px-2.5 py-0.5 text-[10.5px] font-bold',
                              item.status === 'correct'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : item.status === 'unposted'
                                ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                                : item.status === 'partial'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            )}
                          >
                            {item.status === 'correct'
                              ? 'صحيح ومُرحّل ✓'
                              : item.status === 'unposted'
                              ? 'بانتظار الترحيل'
                              : item.status === 'partial'
                              ? 'يحتاج ضبطاً'
                              : item.status === 'missing'
                              ? 'ناقص'
                              : 'يحتاج مراجعة'}
                          </span>
                          <span className="font-bold text-[#0A1630] dark:text-white">
                            {idx + 1}. {item.title}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleModelPreview(item.transactionId)}
                          className="inline-flex items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#334155] hover:border-[#2F6BFF] hover:text-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#CBD5E1]"
                        >
                          {isRevealed ? (
                            <>
                              <EyeOff className="h-3 w-3" />
                              <span>إخفاء الحل النموذجي</span>
                            </>
                          ) : (
                            <>
                              <Eye className="h-3 w-3" />
                              <span>عرض الحل النموذجي</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="mt-1.5 flex items-start gap-1.5 text-[#475569] dark:text-[#CBD5E1]">
                        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                        <span>{item.reasonAr}</span>
                      </p>

                      {isRevealed && (
                        <div className="mt-2 rounded-[10px] border border-[#CBD5E1] bg-white p-2.5 dark:border-[#1E325C] dark:bg-[#0A1630]">
                          <p className="mb-1 text-[10.5px] font-bold text-[#2F6BFF]">
                            القيد النموذجي:
                          </p>
                          <div className="space-y-0.5 font-medium text-[#0A1630] dark:text-white">
                            {item.modelAcademicLines.map((line, lineIdx) => (
                              <p key={`${item.transactionId}-m-${lineIdx}`} className="whitespace-pre-wrap">
                                {line}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white px-4 py-3 text-xs text-[#526077] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#94A3B8]">
          أنت الآن في <strong className="text-[#0A1630] dark:text-white">المختبر الحر لمحاسبة (1)</strong> — يمكنك تسجيل أي قيود بسيطة أو مركبة من اختيارك وترحيلها لدفتر الأستاذ وميزان المراجعة بحرية كاملة (يُحفظ عملك تلقائياً في المتصفح).
        </div>
      )}
    </div>
  );
}
