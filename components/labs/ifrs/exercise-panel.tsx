'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Plus, Trash2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ACCOUNT_TYPE_LABEL, getAccount } from '@/lib/labs/ifrs/accounts';
import { parseNumber } from '@/lib/labs/ifrs/grading';
import type {
  AccountType,
  Exercise,
  GradeResult,
  JournalExercise,
  StudentAnswer,
} from '@/lib/labs/ifrs/types';

const TYPES: AccountType[] = ['asset', 'liability', 'equity', 'revenue', 'expense'];

export function blankAnswer(ex: Exercise): StudentAnswer {
  switch (ex.kind) {
    case 'classify':
      return { kind: 'classify', values: ex.items.map(() => '') };
    case 'journal':
      return {
        kind: 'journal',
        lines: Array.from({ length: Math.max(2, Math.min(ex.expected.length, 4)) }, () => ({
          account: '',
          debit: '',
          credit: '',
        })),
      };
    case 'numeric':
      return { kind: 'numeric', values: {} };
    case 'mcq':
      return { kind: 'mcq', index: null };
  }
}

const DIFFICULTY_LABEL = { 1: 'مبتدئ', 2: 'متوسط', 3: 'متقدم' } as const;

interface Props {
  exercise: Exercise;
  /** الإجابة الابتدائية (للتنقل في الاختبار) */
  initialAnswer?: StudentAnswer;
  onChange?: (answer: StudentAnswer) => void;
  /** نتيجة التصحيح (تُقفل الحقول عند وجودها) */
  result?: GradeResult | null;
  /** في الاختبار لا نعرض التفسير ولا نقفل الحقول */
  showExplanation?: boolean;
}

export function ExercisePanel({ exercise, initialAnswer, onChange, result, showExplanation = true }: Props) {
  const [answer, setAnswer] = useState<StudentAnswer>(() => initialAnswer ?? blankAnswer(exercise));
  const locked = !!result;

  useEffect(() => {
    onChange?.(answer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answer]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="default">{DIFFICULTY_LABEL[exercise.difficulty]}</Badge>
        {exercise.standardRef && <Badge variant="neutral">{exercise.standardRef}</Badge>}
      </div>

      <p className="whitespace-pre-line text-base font-medium leading-8 text-[#0A1630] dark:text-[#FAFBFC]">
        {exercise.prompt}
      </p>

      {exercise.kind === 'numeric' && exercise.table && <DataTable table={exercise.table} />}

      {exercise.kind === 'classify' && answer.kind === 'classify' && (
        <ClassifyInputs
          items={exercise.items}
          values={answer.values}
          locked={locked}
          onChange={(values) => setAnswer({ kind: 'classify', values })}
        />
      )}

      {exercise.kind === 'journal' && answer.kind === 'journal' && (
        <JournalInputs
          exercise={exercise}
          lines={answer.lines}
          locked={locked}
          onChange={(lines) => setAnswer({ kind: 'journal', lines })}
        />
      )}

      {exercise.kind === 'numeric' && answer.kind === 'numeric' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {exercise.fields.map((f) => (
            <label key={f.key} className="block space-y-1.5">
              <span className="text-sm font-medium leading-6 text-[#0A1630] dark:text-[#FAFBFC]">{f.label}</span>
              <div className="flex items-center gap-2">
                <Input
                  inputMode="decimal"
                  autoComplete="off"
                  dir="ltr"
                  className="text-left font-tabular"
                  placeholder="0"
                  value={answer.values[f.key] ?? ''}
                  disabled={locked}
                  onChange={(e) =>
                    setAnswer({ kind: 'numeric', values: { ...answer.values, [f.key]: e.target.value } })
                  }
                />
                {f.unit && <span className="shrink-0 text-sm text-[#526077] dark:text-[#94A3B8]">{f.unit}</span>}
              </div>
            </label>
          ))}
        </div>
      )}

      {exercise.kind === 'mcq' && answer.kind === 'mcq' && (
        <div role="radiogroup" className="grid gap-2">
          {exercise.options.map((opt, i) => {
            const selected = answer.index === i;
            const isRight = locked && i === exercise.answerIndex;
            const isWrong = locked && selected && i !== exercise.answerIndex;
            return (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={locked}
                onClick={() => setAnswer({ kind: 'mcq', index: i })}
                className={cn(
                  'min-h-[48px] w-full rounded-[12px] border px-4 py-3 text-start text-sm leading-7 transition-colors',
                  'border-[#E3E8F0] bg-white text-[#0A1630] hover:border-[#2F6BFF]/60 dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#FAFBFC]',
                  selected && !locked && 'border-[#2F6BFF] bg-[#2F6BFF]/10',
                  isRight && 'border-emerald-500 bg-emerald-500/10',
                  isWrong && 'border-red-500 bg-red-500/10'
                )}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}

      {result && (
        <div
          role="status"
          className={cn(
            'space-y-2 rounded-[14px] border p-4',
            result.correct
              ? 'border-emerald-500/40 bg-emerald-500/10'
              : 'border-amber-500/40 bg-amber-500/10'
          )}
        >
          <p className="flex items-center gap-2 text-sm font-bold text-[#0A1630] dark:text-[#FAFBFC]">
            {result.correct ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden />
            ) : (
              <XCircle className="h-5 w-5 text-amber-600" aria-hidden />
            )}
            {result.correct ? 'إجابة صحيحة' : `نتيجتك ${Math.round(result.score * 100)}%`}
          </p>
          {result.feedback.length > 0 && (
            <ul className="list-disc space-y-1 pe-1 ps-5 text-sm leading-7 text-[#0A1630] dark:text-[#FAFBFC]">
              {result.feedback.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          )}
          {showExplanation && (
            <p className="whitespace-pre-line border-t border-black/10 pt-2 text-sm leading-7 text-[#475569] dark:border-white/10 dark:text-[#CBD5E1]">
              <span className="font-bold text-[#0A1630] dark:text-[#FAFBFC]">الشرح: </span>
              {exercise.explanation}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function DataTable({ table }: { table: { headers: string[]; rows: (string | number)[][] } }) {
  return (
    <div className="overflow-x-auto rounded-[12px] border border-[#E3E8F0] dark:border-[#1E325C]">
      <table className="w-full min-w-[320px] border-collapse text-sm">
        <thead className="bg-[#F1F4F9] dark:bg-[#0A1630]">
          <tr>
            {table.headers.map((h) => (
              <th key={h} className="px-3 py-2 text-start font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i} className="border-t border-[#E3E8F0] dark:border-[#1E325C]">
              {row.map((cell, j) => (
                <td
                  key={j}
                  className={cn(
                    'px-3 py-2 text-[#0A1630] dark:text-[#FAFBFC]',
                    typeof cell === 'number' && 'font-tabular'
                  )}
                >
                  {typeof cell === 'number' ? cell.toLocaleString('en-US') : cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ClassifyInputs({
  items,
  values,
  locked,
  onChange,
}: {
  items: { label: string; answer: AccountType }[];
  values: (AccountType | '')[];
  locked: boolean;
  onChange: (v: (AccountType | '')[]) => void;
}) {
  return (
    <ul className="space-y-3">
      {items.map((item, i) => (
        <li key={item.label} className="rounded-[12px] border border-[#E3E8F0] p-3 dark:border-[#1E325C]">
          <p className="mb-2 text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
            {i + 1}. {item.label}
          </p>
          <div role="radiogroup" aria-label={item.label} className="flex flex-wrap gap-2">
            {TYPES.map((t) => {
              const selected = values[i] === t;
              const right = locked && t === item.answer;
              const wrong = locked && selected && t !== item.answer;
              return (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={locked}
                  onClick={() => onChange(values.map((v, k) => (k === i ? t : v)))}
                  className={cn(
                    'min-h-[44px] rounded-full border px-4 text-sm transition-colors',
                    'border-[#E3E8F0] bg-white text-[#0A1630] hover:border-[#2F6BFF]/60 dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#FAFBFC]',
                    selected && !locked && 'border-[#2F6BFF] bg-[#2F6BFF]/10 font-semibold',
                    right && 'border-emerald-500 bg-emerald-500/10',
                    wrong && 'border-red-500 bg-red-500/10'
                  )}
                >
                  {ACCOUNT_TYPE_LABEL[t]}
                </button>
              );
            })}
          </div>
        </li>
      ))}
    </ul>
  );
}

function JournalInputs({
  exercise,
  lines,
  locked,
  onChange,
}: {
  exercise: JournalExercise;
  lines: { account: string; debit: string; credit: string }[];
  locked: boolean;
  onChange: (l: { account: string; debit: string; credit: string }[]) => void;
}) {
  const totals = useMemo(() => {
    let d = 0;
    let c = 0;
    for (const l of lines) {
      d += parseNumber(l.debit) ?? 0;
      c += parseNumber(l.credit) ?? 0;
    }
    return { d, c, balanced: d > 0 && Math.abs(d - c) < 0.005 };
  }, [lines]);

  const update = (i: number, patch: Partial<(typeof lines)[number]>) =>
    onChange(lines.map((l, k) => (k === i ? { ...l, ...patch } : l)));

  return (
    <div className="space-y-3">
      {lines.map((l, i) => (
        <div
          key={i}
          className="grid grid-cols-2 gap-2 rounded-[12px] border border-[#E3E8F0] p-3 dark:border-[#1E325C] sm:grid-cols-[1fr_130px_130px_auto]"
        >
          <select
            aria-label={`الحساب في السطر ${i + 1}`}
            value={l.account}
            disabled={locked}
            onChange={(e) => update(i, { account: e.target.value })}
            className="col-span-2 min-h-[46px] w-full rounded-[10px] border border-[#E3E8F0] bg-white px-3 text-base text-[#0A1630] focus-visible:border-[#2F6BFF] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2F6BFF]/15 disabled:opacity-60 dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC] sm:col-span-1 sm:text-sm"
          >
            <option value="">اختر الحساب…</option>
            {exercise.accountChoices.map((code) => (
              <option key={code} value={code}>
                {getAccount(code).ar}
              </option>
            ))}
          </select>
          <Input
            aria-label={`مدين السطر ${i + 1}`}
            inputMode="decimal"
            dir="ltr"
            placeholder="مدين"
            className="text-left font-tabular"
            value={l.debit}
            disabled={locked}
            onChange={(e) => update(i, { debit: e.target.value })}
          />
          <Input
            aria-label={`دائن السطر ${i + 1}`}
            inputMode="decimal"
            dir="ltr"
            placeholder="دائن"
            className="text-left font-tabular"
            value={l.credit}
            disabled={locked}
            onChange={(e) => update(i, { credit: e.target.value })}
          />
          <button
            type="button"
            aria-label={`حذف السطر ${i + 1}`}
            disabled={locked || lines.length <= 2}
            onClick={() => onChange(lines.filter((_, k) => k !== i))}
            className="col-span-2 flex min-h-[46px] items-center justify-center rounded-[10px] text-[#526077] hover:bg-red-500/10 hover:text-red-600 disabled:opacity-30 sm:col-span-1 sm:w-11"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={locked || lines.length >= 6}
          onClick={() => onChange([...lines, { account: '', debit: '', credit: '' }])}
        >
          <Plus className="h-4 w-4" aria-hidden />
          إضافة سطر
        </Button>
        <p
          className={cn(
            'font-tabular text-sm font-semibold',
            totals.balanced ? 'text-emerald-600' : 'text-[#526077] dark:text-[#94A3B8]'
          )}
        >
          مدين {totals.d.toLocaleString('en-US')} · دائن {totals.c.toLocaleString('en-US')}
          {totals.balanced ? ' ✓ متوازن' : ''}
        </p>
      </div>
    </div>
  );
}
