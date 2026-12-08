'use client';

import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Eye, Plus, Trash2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  ACC1_ACCOUNTS,
  GROUP_LABEL,
  GROUP_ORDER,
  SIDE_LABEL,
  accName,
  fmt,
  parseAmount,
  type Side,
} from '@/lib/labs/acc1/accounts';
import type { JournalTask, LedgerAccount } from '@/lib/labs/acc1/books';
import { gradeEntry, gradeFields, type Field } from '@/lib/labs/acc1/grading';
import { useAcc1Store, useItem } from '@/lib/labs/acc1/store';

export const REVEAL_AFTER = 3;

// ------------------------------------------------------------------ basics

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <section
      className={cn(
        'rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 dark:border-[#1E325C] dark:bg-[#0A1630]',
        className
      )}
    >
      {children}
    </section>
  );
}

export function PrimaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { className, ...rest } = props;
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        'inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full bg-[#2F6BFF] px-6 text-sm font-bold text-white hover:bg-[#1D4ED8] disabled:opacity-50',
        className
      )}
    />
  );
}

export function GhostButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const { className, ...rest } = props;
  return (
    <button
      type="button"
      {...rest}
      className={cn(
        'inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-[#E2E8F0] px-4 text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9] dark:border-[#1E325C] dark:text-[#CBD5E1] dark:hover:bg-[#0F1E3E]',
        className
      )}
    />
  );
}

export function SourceTag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-semibold text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]">
      <BookOpen className="h-3 w-3 text-[#2F6BFF]" aria-hidden="true" />
      {children}
    </span>
  );
}

export function Wrong({ title = 'بدها مراجعة', messages }: { title?: string; messages: string[] }) {
  if (!messages.length) return null;
  return (
    <div role="status" className="mt-3 rounded-[14px] border border-[#EF4444]/30 bg-[#FEF2F2] p-3 dark:bg-[#2A1215]">
      <p className="flex items-center gap-1.5 text-sm font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
        <XCircle className="h-4 w-4" aria-hidden="true" />
        {title}
      </p>
      <ul className="mt-1.5 list-disc space-y-1 ps-5 text-xs leading-[1.9] text-[#7F1D1D] dark:text-[#FECACA]">
        {messages.map((m, i) => (
          <li key={i}>{m}</li>
        ))}
      </ul>
    </div>
  );
}

export function Right({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div role="status" className="mt-3 rounded-[14px] border border-[#10B981]/30 bg-[#F0FDF4] p-3 dark:bg-[#071F18]">
      <p className="flex items-center gap-1.5 text-sm font-bold text-[#047857] dark:text-[#34D399]">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        {title}
      </p>
      {children && <div className="mt-1.5 text-xs leading-[1.9] text-[#065F46] dark:text-[#A7F3D0]">{children}</div>}
    </div>
  );
}

export function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[12px] border border-[#F59E0B]/30 bg-[#FFFBEB] px-3 py-2 text-xs leading-[1.9] text-[#92400E] dark:bg-[#1E1607] dark:text-[#FBBF24]">
      {children}
    </p>
  );
}

const inputBase =
  'h-[42px] w-full rounded-[10px] border bg-white px-3 text-base text-[#0A1630] focus:border-[#2F6BFF] focus:outline-none disabled:bg-[#F8FAFC] sm:text-sm dark:bg-[#070D1F] dark:text-white dark:disabled:bg-[#0A1630]';

export function AmountInput({
  value,
  onChange,
  disabled,
  invalid,
  label,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  label: string;
  className?: string;
}) {
  const bad = invalid || (value.trim() !== '' && parseAmount(value) === null);
  return (
    <input
      type="text"
      inputMode="numeric"
      dir="ltr"
      aria-label={label}
      aria-invalid={bad || undefined}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        inputBase,
        'font-tabular text-center',
        bad ? 'border-[#EF4444] bg-[#FEF2F2] dark:bg-[#2A1215]' : 'border-[#E2E8F0] dark:border-[#1E325C]',
        className
      )}
    />
  );
}

export function AccountSelect({
  value,
  onChange,
  disabled,
  label = 'الحساب',
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={cn(inputBase, 'border-[#E2E8F0] dark:border-[#1E325C]')}
    >
      <option value="">اختر الحساب…</option>
      {GROUP_ORDER.map((g) => (
        <optgroup key={g} label={GROUP_LABEL[g]}>
          {ACC1_ACCOUNTS.filter((a) => a.group === g).map((a) => (
            <option key={a.id} value={a.id}>
              {a.nameAr}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

export function Choice<T extends string>({
  value,
  options,
  onChange,
  disabled,
  label,
  className,
}: {
  value: T | '';
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  disabled?: boolean;
  label: string;
  className?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex flex-wrap gap-1.5', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          disabled={disabled}
          onClick={() => onChange(o.value)}
          className={cn(
            'min-h-[40px] rounded-[10px] border px-3 text-xs font-bold transition-colors',
            value === o.value
              ? 'border-[#2F6BFF] bg-[#2F6BFF] text-white'
              : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#CBD5E1]'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const SIDE_OPTIONS: { value: Side; label: string }[] = [
  { value: 'debit', label: 'مدين' },
  { value: 'credit', label: 'دائن' },
];

/** Check / hint / reveal row shared by every graded item. */
export function CheckBar({
  done,
  tries,
  onCheck,
  onReveal,
  onNext,
  checkLabel = 'تحقق',
  nextLabel = 'التالي',
}: {
  done: boolean;
  tries: number;
  onCheck: () => void;
  onReveal: () => void;
  onNext?: () => void;
  checkLabel?: string;
  nextLabel?: string;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      {done ? (
        onNext && (
          <PrimaryButton onClick={onNext} className="flex-1 sm:flex-none">
            {nextLabel}
          </PrimaryButton>
        )
      ) : (
        <>
          <PrimaryButton onClick={onCheck} className="flex-1 sm:flex-none">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {checkLabel}
          </PrimaryButton>
          {tries >= REVEAL_AFTER && (
            <GhostButton onClick={onReveal}>
              <Eye className="h-4 w-4" aria-hidden="true" />
              اعرض الحل
            </GhostButton>
          )}
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------ fields form

const valueText = (f: Field) =>
  typeof f.expected === 'number' ? (f.expected === 0 ? '' : fmt(f.expected)) : f.expected;

export function useGradedForm(itemKey: string, fields: Field[]) {
  const item = useItem(itemKey);
  const attempt = useAcc1Store((s) => s.attempt);
  const revealItem = useAcc1Store((s) => s.reveal);
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    item.done ? Object.fromEntries(fields.map((f) => [f.id, valueText(f)])) : {}
  );
  const [wrong, setWrong] = useState<string[]>([]);
  const set = (id: string, v: string) => {
    setDraft((d) => ({ ...d, [id]: v }));
    setWrong((w) => w.filter((x) => x !== id));
  };
  const check = () => {
    const r = gradeFields(fields, draft, parseAmount);
    setWrong(r.wrong);
    attempt(itemKey, r.correct);
    return r.correct;
  };
  const reveal = () => {
    setDraft(Object.fromEntries(fields.map((f) => [f.id, valueText(f)])));
    setWrong([]);
    revealItem(itemKey);
  };
  return { item, draft, set, wrong, check, reveal };
}

export function FieldsForm({
  itemKey,
  title,
  fields,
  onNext,
  doneText = 'صح، ممتاز',
  intro,
}: {
  itemKey: string;
  title?: string;
  fields: Field[];
  onNext?: () => void;
  doneText?: string;
  intro?: React.ReactNode;
}) {
  const { item, draft, set, wrong, check, reveal } = useGradedForm(itemKey, fields);
  return (
    <div>
      {title && <h4 className="text-base font-bold text-[#0A1630] dark:text-white">{title}</h4>}
      {intro}
      <div className="mt-3 divide-y divide-[#F1F5F9] rounded-[14px] border border-[#E2E8F0] dark:divide-[#13254A] dark:border-[#1E325C]">
        {fields.map((f) => {
          const isWrong = wrong.includes(f.id);
          return (
            <div key={f.id} className={cn('px-3 py-2', f.total && 'bg-[#F8FAFC] dark:bg-[#070D1F]')}>
              <div className="flex items-center gap-3">
                <label
                  htmlFor={`${itemKey}-${f.id}`}
                  className={cn(
                    'min-w-0 flex-1 text-sm text-[#0A1630] dark:text-white',
                    f.total && 'font-bold',
                    f.indent === 1 && 'ps-4 text-[#334155] dark:text-[#CBD5E1]'
                  )}
                >
                  {f.labelAr}
                </label>
                {typeof f.expected === 'number' ? (
                  <input
                    id={`${itemKey}-${f.id}`}
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={draft[f.id] ?? ''}
                    disabled={item.done}
                    onChange={(e) => set(f.id, e.target.value)}
                    className={cn(
                      inputBase,
                      'font-tabular w-32 shrink-0 text-center sm:w-36',
                      isWrong ? 'border-[#EF4444] bg-[#FEF2F2] dark:bg-[#2A1215]' : 'border-[#E2E8F0] dark:border-[#1E325C]'
                    )}
                  />
                ) : (
                  <Choice
                    label={f.labelAr}
                    value={(draft[f.id] as Side) ?? ''}
                    options={SIDE_OPTIONS}
                    disabled={item.done}
                    onChange={(v) => set(f.id, v)}
                    className={cn('shrink-0', isWrong && 'rounded-[12px] ring-2 ring-[#EF4444]')}
                  />
                )}
              </div>
              {isWrong && item.tries >= 1 && f.whyAr && (
                <p className="mt-1 text-[11px] leading-relaxed text-[#B91C1C] dark:text-[#FCA5A5]">{f.whyAr}</p>
              )}
            </div>
          );
        })}
      </div>
      {wrong.length > 0 && !item.done && (
        <Wrong messages={[`في ${wrong.length === 1 ? 'خانة وحدة غلط' : `${wrong.length} خانات غلط`}، معلّمة بالأحمر.`]} />
      )}
      {item.done && <Right title={item.revealed ? 'هذا هو الحل' : doneText} />}
      <CheckBar done={item.done} tries={item.tries} onCheck={check} onReveal={reveal} onNext={onNext} />
    </div>
  );
}

// ---------------------------------------------------------- trial balance

export function TrialBalanceForm({
  itemKey,
  title,
  rows,
  total,
  onNext,
  intro,
}: {
  itemKey: string;
  title: string;
  rows: { accountId: string; debit: number; credit: number }[];
  total: [number, number];
  onNext?: () => void;
  intro?: React.ReactNode;
}) {
  const fields: Field[] = [
    ...rows.flatMap((r) => [
      { id: `${r.accountId}:d`, labelAr: `${accName(r.accountId)} مدين`, expected: r.debit },
      { id: `${r.accountId}:c`, labelAr: `${accName(r.accountId)} دائن`, expected: r.credit },
    ]),
    { id: 'total:d', labelAr: 'المجموع مدين', expected: total[0] },
    { id: 'total:c', labelAr: 'المجموع دائن', expected: total[1] },
  ];
  const { item, draft, set, wrong, check, reveal } = useGradedForm(itemKey, fields);
  const cell = (id: string, label: string) => (
    <AmountInput
      label={label}
      value={draft[id] ?? ''}
      onChange={(v) => set(id, v)}
      disabled={item.done}
      invalid={wrong.includes(id)}
    />
  );
  return (
    <div>
      <h4 className="text-base font-bold text-[#0A1630] dark:text-white">{title}</h4>
      {intro}
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[360px] border-collapse text-sm">
          <thead>
            <tr className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              <th className="py-2 text-start font-semibold">اسم الحساب</th>
              <th className="w-[30%] py-2 font-semibold">مدين</th>
              <th className="w-[30%] py-2 font-semibold">دائن</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.accountId} className="border-t border-[#F1F5F9] dark:border-[#13254A]">
                <td className="py-1.5 pe-2 text-[#0A1630] dark:text-white">{accName(r.accountId)}</td>
                <td className="px-1 py-1.5">{cell(`${r.accountId}:d`, `${accName(r.accountId)} مدين`)}</td>
                <td className="px-1 py-1.5">{cell(`${r.accountId}:c`, `${accName(r.accountId)} دائن`)}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-[#0A1630] font-bold dark:border-white">
              <td className="py-2 text-[#0A1630] dark:text-white">المجموع</td>
              <td className="px-1 py-2">{cell('total:d', 'المجموع مدين')}</td>
              <td className="px-1 py-2">{cell('total:c', 'المجموع دائن')}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">الخانة اللي ما إلها رقم اتركها فاضية.</p>
      {wrong.length > 0 && !item.done && (
        <Wrong messages={[`في ${wrong.length === 1 ? 'خانة وحدة غلط' : `${wrong.length} خانات غلط`}، معلّمة بالأحمر. ارجع لأرصدة حسابات الأستاذ.`]} />
      )}
      {item.done && <Right title={item.revealed ? 'هذا هو الحل' : `ميزان المراجعة متوازن على ${fmt(total[0])}`} />}
      <CheckBar done={item.done} tries={item.tries} onCheck={check} onReveal={reveal} onNext={onNext} />
    </div>
  );
}

// --------------------------------------------------------------- journal

interface DraftLine {
  key: number;
  accountId: string;
  side: Side;
  amountText: string;
}

let seq = 0;
const blank = (side: Side): DraftLine => ({ key: ++seq, accountId: '', side, amountText: '' });
const fromTask = (task: JournalTask): DraftLine[] =>
  task.lines.map((l) => ({ key: ++seq, accountId: l.accountId, side: l.side, amountText: fmt(l.amount) }));

export function JournalEntry({
  itemKey,
  task,
  header,
  onNext,
}: {
  itemKey: string;
  task: JournalTask;
  header?: React.ReactNode;
  onNext?: () => void;
}) {
  const item = useItem(itemKey);
  const attempt = useAcc1Store((s) => s.attempt);
  const revealItem = useAcc1Store((s) => s.reveal);
  const [lines, setLines] = useState<DraftLine[]>(() => (item.done ? fromTask(task) : [blank('debit'), blank('credit')]));
  const [messages, setMessages] = useState<string[]>([]);

  const parsed = lines.map((l) => ({ accountId: l.accountId, side: l.side, amount: parseAmount(l.amountText) }));
  const dr = parsed.filter((l) => l.side === 'debit').reduce((s, l) => s + Math.max(0, l.amount ?? 0), 0);
  const cr = parsed.filter((l) => l.side === 'credit').reduce((s, l) => s + Math.max(0, l.amount ?? 0), 0);

  const update = (k: number, patch: Partial<DraftLine>) => {
    setMessages([]);
    setLines((prev) => prev.map((l) => (l.key === k ? { ...l, ...patch } : l)));
  };
  const check = () => {
    const fb = gradeEntry(parsed, task.lines, item.tries >= 1);
    setMessages(fb.messages);
    attempt(itemKey, fb.correct);
  };
  const reveal = () => {
    setLines(fromTask(task));
    setMessages([]);
    revealItem(itemKey);
  };

  // debit lines first, the way the journal is written
  const ordered = [...lines].sort((a, b) => (a.side === b.side ? 0 : a.side === 'debit' ? -1 : 1));

  return (
    <div>
      {header ?? (
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm font-semibold leading-[1.9] text-[#0A1630] dark:text-white">{task.textAr}</p>
          <bdi className="font-tabular shrink-0 rounded-full bg-[#F1F5F9] px-2.5 py-1 text-xs font-bold text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]">
            {task.date}
          </bdi>
        </div>
      )}
      <ul className="mt-3 space-y-2">
        {ordered.map((l) => (
          <li
            key={l.key}
            className={cn(
              'rounded-[14px] border p-2.5',
              l.side === 'debit'
                ? 'border-[#2F6BFF]/25 bg-[#EEF4FF]/60 dark:bg-[#0F1E3E]'
                : 'border-[#10B981]/25 bg-[#F0FDF4]/60 dark:bg-[#071F18]'
            )}
          >
            <div className="flex items-center gap-2">
              <span className="w-14 shrink-0 text-xs font-bold text-[#475569] dark:text-[#CBD5E1]">
                {l.side === 'debit' ? 'من ح/' : 'إلى ح/'}
              </span>
              <div className="min-w-0 flex-1">
                <AccountSelect value={l.accountId} disabled={item.done} onChange={(v) => update(l.key, { accountId: v })} />
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <Choice
                label="طرف السطر"
                value={l.side}
                options={SIDE_OPTIONS}
                disabled={item.done}
                onChange={(v) => update(l.key, { side: v })}
                className="shrink-0"
              />
              <AmountInput
                label="المبلغ"
                value={l.amountText}
                disabled={item.done}
                onChange={(v) => update(l.key, { amountText: v })}
                className="flex-1"
              />
              {lines.length > 2 && !item.done && (
                <button
                  type="button"
                  aria-label="حذف السطر"
                  onClick={() => {
                    setMessages([]);
                    setLines((prev) => prev.filter((x) => x.key !== l.key));
                  }}
                  className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] text-[#94A3B8] hover:text-[#EF4444]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {!item.done && (
        <div className="mt-2 flex flex-wrap gap-2">
          {SIDE_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => {
                setMessages([]);
                setLines((prev) => [...prev, blank(o.value)]);
              }}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-dashed border-[#CBD5E1] px-3 text-xs font-semibold text-[#475569] hover:border-[#2F6BFF] hover:text-[#2F6BFF] dark:border-[#334155] dark:text-[#CBD5E1]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              سطر {o.label}
            </button>
          ))}
        </div>
      )}
      <div className="mt-3 grid grid-cols-3 gap-2 rounded-[14px] bg-[#F8FAFC] p-2.5 text-center text-xs dark:bg-[#070D1F]">
        <div>
          <p className="text-[#64748B]">مدين</p>
          <bdi className="font-tabular text-sm font-bold text-[#2F6BFF]">{fmt(dr)}</bdi>
        </div>
        <div>
          <p className="text-[#64748B]">دائن</p>
          <bdi className="font-tabular text-sm font-bold text-[#059669]">{fmt(cr)}</bdi>
        </div>
        <div>
          <p className="text-[#64748B]">التوازن</p>
          <p className={cn('text-sm font-bold', dr > 0 && dr === cr ? 'text-[#059669]' : 'text-[#B45309]')}>
            {dr > 0 && dr === cr ? 'متوازن' : dr || cr ? 'مش متوازن' : '—'}
          </p>
        </div>
      </div>
      {!item.done && <Wrong messages={messages} />}
      {item.done && <Right title={item.revealed ? 'هذا هو القيد الصحيح' : 'قيد صحيح'}>{task.explainAr}</Right>}
      <CheckBar done={item.done} tries={item.tries} onCheck={check} onReveal={reveal} onNext={onNext} checkLabel="تحقق من القيد" />
    </div>
  );
}

// -------------------------------------------------------------- T-account

/** The doctor's T-account: منه (مدين) on the right, له (دائن) on the left. */
export function TAccount({ account, showBalance }: { account: LedgerAccount; showBalance?: boolean }) {
  const rows = Math.max(account.debits.length, account.credits.length);
  const big = Math.max(account.totalDebit, account.totalCredit);
  return (
    <div className="rounded-[14px] border border-[#E2E8F0] dark:border-[#1E325C]">
      <div className="grid grid-cols-3 border-b-2 border-[#0A1630] px-3 py-2 text-xs font-bold dark:border-white">
        <span className="text-[#2F6BFF]">منه (مدين)</span>
        <span className="text-center text-[#0A1630] dark:text-white">ح/ {accName(account.accountId)}</span>
        <span className="text-end text-[#059669]">له (دائن)</span>
      </div>
      <div className="grid grid-cols-2 divide-x divide-[#0A1630] text-xs rtl:divide-x-reverse dark:divide-white">
        {(['debits', 'credits'] as const).map((sideKey) => (
          <ul key={sideKey} className="space-y-1 p-2">
            {Array.from({ length: rows }).map((_, i) => {
              const p = account[sideKey][i];
              return (
                <li key={i} className="flex min-h-[20px] items-baseline justify-between gap-2">
                  {p ? (
                    <>
                      <span className="text-[#334155] dark:text-[#CBD5E1]">
                        <bdi className="font-tabular text-[#94A3B8]">{p.date}</bdi> {p.labelAr}
                      </span>
                      <bdi className="font-tabular font-semibold text-[#0A1630] dark:text-white">{fmt(p.amount)}</bdi>
                    </>
                  ) : null}
                </li>
              );
            })}
            {showBalance && account.balanceSide && (sideKey === 'debits') === (account.balanceSide === 'credit') && (
              <li className="flex items-baseline justify-between gap-2 border-t border-dashed border-[#CBD5E1] pt-1 font-semibold text-[#B45309]">
                <span>رصيد مدور {account.balanceSide === 'debit' ? 'مدين' : 'دائن'}</span>
                <bdi className="font-tabular">{fmt(account.balance)}</bdi>
              </li>
            )}
            {showBalance && (
              <li className="flex items-baseline justify-between gap-2 border-t border-[#0A1630] pt-1 font-bold dark:border-white">
                <span>مجموع</span>
                <bdi className="font-tabular">{fmt(big)}</bdi>
              </li>
            )}
          </ul>
        ))}
      </div>
    </div>
  );
}

export const sideLabel = (s: Side) => SIDE_LABEL[s];
