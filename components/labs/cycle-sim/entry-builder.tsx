'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Eye,
  FileText,
  Lightbulb,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  SIM_ACCOUNTS,
  SIM_TYPE_LABEL_AR,
  SIM_TYPE_ORDER,
  formatJod,
  getSimAccount,
  parseAmountToFils,
} from '@/lib/labs/cycle-sim/accounts';
import type { EntryTask } from '@/lib/labs/cycle-sim/case-alnoor';
import { gradeEntry, type GradeResult, type StudentLine } from '@/lib/labs/cycle-sim/engine';
import type { TaskProgress } from '@/lib/labs/cycle-sim/store';

interface DraftLine {
  key: string;
  accountId: string;
  side: 'debit' | 'credit';
  amountText: string;
}

let lineSeq = 0;
const newLine = (side: 'debit' | 'credit'): DraftLine => ({
  key: `l${++lineSeq}`,
  accountId: '',
  side,
  amountText: '',
});

const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return `${Number(d)}/${Number(m)}/${y}`;
};

export function EntryBuilder({
  task,
  progress,
  index,
  total,
  onAttempt,
  onHint,
  onReveal,
  onNext,
}: {
  task: EntryTask;
  progress: TaskProgress;
  index: number;
  total: number;
  onAttempt: (correct: boolean) => void;
  onHint: () => void;
  onReveal: () => void;
  onNext: () => void;
}) {
  // A task already solved (e.g. after a reload) shows its posted entry.
  const [lines, setLines] = useState<DraftLine[]>(() =>
    progress.done
      ? task.expected.map((e) => ({
          key: `l${++lineSeq}`,
          accountId: e.accountId,
          side: e.side,
          amountText: formatJod(e.amount),
        }))
      : [newLine('debit'), newLine('credit')]
  );
  const [result, setResult] = useState<GradeResult | null>(null);

  const studentLines: StudentLine[] = useMemo(
    () =>
      lines.map((l) => ({
        key: l.key,
        accountId: l.accountId,
        side: l.side,
        amount: parseAmountToFils(l.amountText),
      })),
    [lines]
  );

  const totalDebit = studentLines.filter((l) => l.side === 'debit').reduce((s, l) => s + (l.amount ?? 0), 0);
  const totalCredit = studentLines.filter((l) => l.side === 'credit').reduce((s, l) => s + (l.amount ?? 0), 0);
  const balanced = totalDebit > 0 && totalDebit === totalCredit;

  const update = (key: string, patch: Partial<DraftLine>) => {
    setResult(null);
    setLines((prev) => prev.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  };

  const check = () => {
    // after the first miss, feedback names the exact accounts (scaffolding)
    const specific = progress.wrong >= 1 || progress.hintLevel >= 1;
    const r = gradeEntry(studentLines, task.expected, specific ? 1 : 0);
    setResult(r);
    onAttempt(r.correct);
  };

  const reveal = () => {
    setLines(
      task.expected.map((e) => ({
        key: `l${++lineSeq}`,
        accountId: e.accountId,
        side: e.side,
        amountText: formatJod(e.amount),
      }))
    );
    setResult(null);
    onReveal();
  };

  const done = progress.done;
  const isAdjustment = task.kind === 'adjustment';

  return (
    <div className="space-y-4">
      {/* Transaction card */}
      <article className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={cn(
              'rounded-full px-3 py-1 text-xs font-bold',
              isAdjustment ? 'bg-[#F59E0B]/15 text-[#B45309] dark:text-[#FBBF24]' : 'bg-[#2F6BFF]/10 text-[#2F6BFF]'
            )}
          >
            {isAdjustment ? 'قيد تسوية' : 'عملية'} <bdi className="font-tabular">{index + 1}</bdi> من{' '}
            <bdi className="font-tabular">{total}</bdi>
          </span>
          <bdi className="font-tabular text-xs text-[#64748B] dark:text-[#94A3B8]">{fmtDate(task.date)}</bdi>
        </div>
        <h3 className="mt-3 text-lg font-bold text-[#0A1630] sm:text-xl dark:text-white">{task.titleAr}</h3>
        <p className="mt-1.5 text-sm leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">{task.narrativeAr}</p>

        {/* Source document */}
        <div className="mt-4 rounded-[14px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-3.5 dark:border-[#334155] dark:bg-[#070D1F]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#0A1630] dark:text-white">
              <FileText className="h-3.5 w-3.5 text-[#2F6BFF]" aria-hidden="true" />
              {task.document.kindAr}
            </span>
            <bdi dir="ltr" className="font-mono text-[#64748B]">
              {task.document.number}
            </bdi>
          </div>
          <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">{task.document.party}</p>
          <dl className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
            {task.document.fields.map((f) => (
              <div key={f.labelAr} className="flex justify-between gap-2">
                <dt className="text-[#64748B] dark:text-[#94A3B8]">{f.labelAr}</dt>
                <dd className="font-semibold text-[#0A1630] dark:text-white">
                  <bdi>{f.value}</bdi>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </article>

      {/* Entry form */}
      <article className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <h4 className="text-sm font-bold text-[#0A1630] dark:text-white">قيد اليومية</h4>

        <ul className="mt-3 space-y-3">
          {lines.map((l) => (
            <li
              key={l.key}
              className={cn(
                'rounded-[14px] border p-3',
                l.side === 'debit'
                  ? 'border-[#2F6BFF]/25 bg-[#EEF4FF]/60 dark:bg-[#0F1E3E]'
                  : 'border-[#10B981]/25 bg-[#F0FDF4]/60 dark:bg-[#071F18]'
              )}
            >
              <div className="flex items-center gap-2">
                <div role="radiogroup" aria-label="طرف القيد" className="flex shrink-0 rounded-[10px] bg-white p-0.5 dark:bg-[#0A1630]">
                  {(['debit', 'credit'] as const).map((side) => (
                    <button
                      key={side}
                      type="button"
                      role="radio"
                      aria-checked={l.side === side}
                      disabled={done}
                      onClick={() => update(l.key, { side })}
                      className={cn(
                        'min-h-[38px] rounded-[8px] px-3 text-xs font-bold transition-colors',
                        l.side === side
                          ? side === 'debit'
                            ? 'bg-[#2F6BFF] text-white'
                            : 'bg-[#059669] text-white'
                          : 'text-[#64748B]'
                      )}
                    >
                      {side === 'debit' ? 'مدين' : 'دائن'}
                    </button>
                  ))}
                </div>
                <label className="relative min-w-0 flex-1">
                  <span className="sr-only">المبلغ بالدينار</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    placeholder="0.000"
                    value={l.amountText}
                    disabled={done}
                    onChange={(e) => update(l.key, { amountText: e.target.value })}
                    className={cn(
                      'font-tabular h-[42px] w-full rounded-[10px] border bg-white px-3 text-base text-[#0A1630] focus:border-[#2F6BFF] focus:outline-none dark:bg-[#0A1630] dark:text-white',
                      l.amountText && parseAmountToFils(l.amountText) === null
                        ? 'border-[#EF4444]'
                        : 'border-[#E2E8F0] dark:border-[#1E325C]'
                    )}
                  />
                </label>
                {lines.length > 2 && !done && (
                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      setLines((prev) => prev.filter((x) => x.key !== l.key));
                    }}
                    aria-label="حذف السطر"
                    className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] text-[#94A3B8] hover:bg-white hover:text-[#EF4444] dark:hover:bg-[#0A1630]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <label className="mt-2 block">
                <span className="sr-only">الحساب</span>
                <select
                  value={l.accountId}
                  disabled={done}
                  onChange={(e) => update(l.key, { accountId: e.target.value })}
                  className="h-[42px] w-full rounded-[10px] border border-[#E2E8F0] bg-white px-3 text-base text-[#0A1630] focus:border-[#2F6BFF] focus:outline-none sm:text-sm dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-white"
                >
                  <option value="">اختر الحساب…</option>
                  {SIM_TYPE_ORDER.map((type) => (
                    <optgroup key={type} label={SIM_TYPE_LABEL_AR[type]}>
                      {SIM_ACCOUNTS.filter((a) => a.type === type).map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.code} · {a.nameAr}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              {l.accountId && progress.hintLevel >= 1 && (
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  {getSimAccount(l.accountId)?.hintAr}
                </p>
              )}
            </li>
          ))}
        </ul>

        {!done && (
          <div className="mt-3 flex gap-2">
            {(['debit', 'credit'] as const).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => {
                  setResult(null);
                  setLines((prev) => [...prev, newLine(side)]);
                }}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-dashed border-[#CBD5E1] px-3.5 text-xs font-semibold text-[#475569] hover:border-[#2F6BFF] hover:text-[#2F6BFF] dark:border-[#334155] dark:text-[#CBD5E1]"
              >
                <Plus className="h-3.5 w-3.5" />
                سطر {side === 'debit' ? 'مدين' : 'دائن'}
              </button>
            ))}
          </div>
        )}

        {/* Live totals */}
        <div className="mt-4 grid grid-cols-3 gap-2 rounded-[14px] bg-[#F8FAFC] p-3 text-center text-xs dark:bg-[#070D1F]">
          <div>
            <p className="text-[#64748B]">مجموع المدين</p>
            <bdi dir="ltr" className="font-tabular text-sm font-bold text-[#2F6BFF]">{formatJod(totalDebit)}</bdi>
          </div>
          <div>
            <p className="text-[#64748B]">مجموع الدائن</p>
            <bdi dir="ltr" className="font-tabular text-sm font-bold text-[#059669]">{formatJod(totalCredit)}</bdi>
          </div>
          <div>
            <p className="text-[#64748B]">التوازن</p>
            <p className={cn('text-sm font-bold', balanced ? 'text-[#059669]' : 'text-[#B45309]')}>
              {balanced ? 'متوازن' : totalDebit || totalCredit ? 'غير متوازن' : '—'}
            </p>
          </div>
        </div>

        {/* Hints */}
        {!done && progress.hintLevel > 0 && (
          <div className="mt-3 space-y-1.5">
            {task.hintsAr.slice(0, progress.hintLevel).map((h, i) => (
              <p key={i} className="flex items-start gap-2 rounded-[12px] bg-[#FFFBEB] px-3 py-2 text-xs leading-relaxed text-[#92400E] dark:bg-[#1E1607] dark:text-[#FBBF24]">
                <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {h}
              </p>
            ))}
          </div>
        )}

        {/* Feedback */}
        {result && !result.correct && (
          <div role="status" className="mt-3 rounded-[14px] border border-[#EF4444]/30 bg-[#FEF2F2] p-3 dark:bg-[#2A1215]">
            <p className="flex items-center gap-1.5 text-sm font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
              <XCircle className="h-4 w-4" aria-hidden="true" />
              القيد يحتاج مراجعة
            </p>
            <ul className="mt-1.5 list-disc space-y-1 ps-5 text-xs leading-relaxed text-[#7F1D1D] dark:text-[#FECACA]">
              {result.issues.map((i, idx) => (
                <li key={idx}>{i.messageAr}</li>
              ))}
            </ul>
          </div>
        )}

        {done && (
          <div role="status" className="mt-3 rounded-[14px] border border-[#10B981]/30 bg-[#F0FDF4] p-3.5 dark:bg-[#071F18]">
            <p className="flex items-center gap-1.5 text-sm font-bold text-[#047857] dark:text-[#34D399]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {progress.revealed ? 'هذا هو القيد الصحيح، وقد رُحّل إلى الأستاذ' : 'قيد صحيح، ورُحّل إلى الأستاذ'}
            </p>
            <p className="mt-1.5 text-xs leading-[1.8] text-[#065F46] dark:text-[#A7F3D0]">{task.explanationAr}</p>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0A1630] dark:bg-[#0A1630] dark:text-white">
              <BookOpen className="h-3 w-3 text-[#2F6BFF]" aria-hidden="true" />
              {task.standardRef}
            </p>
          </div>
        )}

        {/* Actions */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {done ? (
            <button
              type="button"
              onClick={onNext}
              className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-full bg-[#2F6BFF] px-6 text-sm font-bold text-white hover:bg-[#1D4ED8] sm:flex-none"
            >
              التالي
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={check}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2F6BFF] px-6 text-sm font-bold text-white hover:bg-[#1D4ED8] sm:flex-none"
              >
                <CheckCircle2 className="h-4 w-4" />
                تحقق من القيد
              </button>
              {progress.hintLevel < task.hintsAr.length && (
                <button
                  type="button"
                  onClick={onHint}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-[#E2E8F0] px-4 text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9] dark:border-[#1E325C] dark:text-[#CBD5E1] dark:hover:bg-[#0F1E3E]"
                >
                  <Lightbulb className="h-4 w-4" />
                  تلميح <span className="text-[11px] text-[#94A3B8]">(−1)</span>
                </button>
              )}
              {progress.wrong >= 3 && (
                <button
                  type="button"
                  onClick={reveal}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-[#E2E8F0] px-4 text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9] dark:border-[#1E325C] dark:text-[#CBD5E1] dark:hover:bg-[#0F1E3E]"
                >
                  <Eye className="h-4 w-4" />
                  اعرض الحل
                </button>
              )}
            </>
          )}
        </div>
      </article>
    </div>
  );
}
