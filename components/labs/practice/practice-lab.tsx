'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Eye,
  Plus,
  RotateCcw,
  Scale,
  ShieldCheck,
  Table2,
  Trash2,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { triggerHaptic } from '@/lib/haptics';
import { accountName, groupedAccounts } from '@/lib/labs/practice/accounts';
import { CASES, PRACTICE_DISCLAIMER, buildCase, getCaseMeta } from '@/lib/labs/practice/cases';
import {
  blankLines,
  blankTable,
  evalCell,
  expectedAsAnswer,
  fmt,
  gradeJournal,
  gradeTable,
  isBalanced,
  isInput,
  ledgerFromAnswers,
} from '@/lib/labs/practice/engine';
import type {
  CaseId,
  GradeOut,
  JournalStep,
  LineAns,
  PracticeCase,
  Step,
  TableStep,
} from '@/lib/labs/practice/types';

/* ------------------------------------------------------------------ */
/* التخزين المحلي (على جهاز المستخدم فقط)                               */
/* ------------------------------------------------------------------ */
const PROGRESS_KEY = 'seft-practice-lab-v1';
const draftKey = (id: string) => `seft-practice-draft-v1:${id}`;

interface CaseProgress {
  best: number;
  attempts: number;
}
type ProgressMap = Partial<Record<CaseId, CaseProgress>>;

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* التخزين غير متاح */
  }
}

type AnswerMap = Record<string, LineAns[] | string[][]>;
interface Draft {
  seed: number;
  answers: AnswerMap;
  revealed?: Record<string, boolean>;
}

const card =
  'rounded-2xl border border-[#E2E8F0] bg-white shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]';
const muted = 'text-[#64748B] dark:text-[#94A3B8]';

const letter = (i: number) => String.fromCharCode(65 + i);
const newSeed = () => Math.floor(Math.random() * 2_000_000_000) + 1;

/* ------------------------------------------------------------------ */
/* المكوّن الرئيسي                                                      */
/* ------------------------------------------------------------------ */
export function PracticeLab() {
  const [openId, setOpenId] = useState<CaseId | null>(null);
  const [progress, setProgress] = useState<ProgressMap>({});

  useEffect(() => {
    setProgress(readJson<ProgressMap>(PROGRESS_KEY) ?? {});
  }, []);

  const saveResult = useCallback((id: CaseId, score: number) => {
    setProgress((prev) => {
      const old = prev[id];
      const next = {
        ...prev,
        [id]: { best: Math.max(old?.best ?? 0, score), attempts: (old?.attempts ?? 0) + 1 },
      };
      writeJson(PROGRESS_KEY, next);
      return next;
    });
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  }, [openId]);

  if (openId) {
    return (
      <CaseView
        key={openId}
        id={openId}
        onBack={() => setOpenId(null)}
        onScore={(s) => saveResult(openId, s)}
      />
    );
  }
  return <Home progress={progress} onOpen={setOpenId} />;
}

/* ------------------------------------------------------------------ */
/* الصفحة الرئيسية                                                      */
/* ------------------------------------------------------------------ */
function Home({ progress, onOpen }: { progress: ProgressMap; onOpen: (id: CaseId) => void }) {
  const [filter, setFilter] = useState<'all' | 1 | 2>('all');
  const list = CASES.filter((c) => filter === 'all' || c.unit === filter);
  const done = CASES.filter((c) => (progress[c.id]?.best ?? 0) >= 0.999).length;

  return (
    <div className="space-y-4" data-testid="practice-lab-home">
      <section className={cn(card, 'p-4 sm:p-6')}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="default">
            <Table2 className="h-3.5 w-3.5" /> مختبر التطبيق العملي
          </Badge>
          <Badge variant="secondary">
            <ShieldCheck className="h-3.5 w-3.5" /> يعمل على جهازك بلا إنترنت
          </Badge>
        </div>
        <h2 className="mt-3 text-xl font-extrabold text-[#0F172A] dark:text-white sm:text-2xl">
          طبّق ما درسته في محاسبة 1 و2 كأنك على دفتر عملي
        </h2>
        <p className={cn('mt-2 text-sm leading-7', muted)}>
          سجّل القيود، واملأ الجداول بنفس أسلوب Excel (يمكنك كتابة معادلة مثل <bdi dir="ltr">=1200+300</bdi>)،
          ثم تحقق فوراً. كل حالة تتغير أرقامها في كل مرة، فلا تتكرر المسألة نفسها.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          <Mini label="حالات متقنة" value={`${done} من ${CASES.length}`} />
          <Mini label="محاسبة 1" value={`${CASES.filter((c) => c.unit === 1).length} حالات`} />
          <Mini label="محاسبة 2" value={`${CASES.filter((c) => c.unit === 2).length} حالات`} />
        </div>
      </section>

      <div role="tablist" aria-label="تصفية الحالات" className="flex gap-2 overflow-x-auto no-scrollbar">
        {(
          [
            ['all', 'الكل'],
            [1, 'محاسبة 1'],
            [2, 'محاسبة 2'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={String(k)}
            type="button"
            role="tab"
            aria-selected={filter === k}
            onClick={() => setFilter(k)}
            className={cn(
              'min-h-[40px] shrink-0 rounded-full border px-4 text-xs font-bold transition-colors sm:text-sm',
              filter === k
                ? 'border-[#2F6BFF] bg-[#2F6BFF] text-white'
                : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F1F5F9] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#CBD5E1]'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((c) => {
          const p = progress[c.id];
          const pct = Math.round((p?.best ?? 0) * 100);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                triggerHaptic('tap');
                onOpen(c.id);
              }}
              className={cn(
                card,
                'flex flex-col gap-2 p-4 text-start transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2F6BFF]/50 hover:shadow-md focus-visible:outline-2'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant={c.unit === 1 ? 'default' : 'secondary'}>محاسبة {c.unit}</Badge>
                <span className={cn('text-[11px] font-semibold', muted)}>≈ {c.minutes} دقيقة</span>
              </div>
              <h3 className="text-base font-extrabold text-[#0F172A] dark:text-white">{c.title}</h3>
              <p className={cn('text-xs leading-6', muted)}>{c.topic}</p>
              <p className="text-xs font-semibold text-[#2F6BFF]">{c.summary}</p>
              {c.ref && <span className={cn('text-[11px]', muted)}>مرجع: {c.ref}</span>}
              <div className="mt-auto pt-1">
                <div className="h-1.5 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E325C]">
                  <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className={cn('mt-1 flex justify-between text-[11px]', muted)}>
                  <span>{p ? `${p.attempts} محاولة` : 'لم تبدأ'}</span>
                  <span>{p ? `أفضل نتيجة ${pct}%` : ''}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <p className={cn('rounded-xl border border-dashed p-3 text-xs leading-6', muted, 'border-[#CBD5E1] dark:border-[#1E325C]')}>
        {PRACTICE_DISCLAIMER}
      </p>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#1E325C] dark:bg-[#070D1F] sm:p-3">
      <div className={cn('text-[11px] font-semibold', muted)}>{label}</div>
      <div className="mt-0.5 text-sm font-extrabold text-[#0F172A] dark:text-white sm:text-base">{value}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* عرض الحالة                                                           */
/* ------------------------------------------------------------------ */
function initialAnswers(c: PracticeCase): AnswerMap {
  const a: AnswerMap = {};
  for (const s of c.steps) a[s.id] = s.kind === 'journal' ? blankLines(s.expected.length > 2 ? s.expected.length : 2) : blankTable(s);
  return a;
}

function CaseView({ id, onBack, onScore }: { id: CaseId; onBack: () => void; onScore: (s: number) => void }) {
  const meta = getCaseMeta(id);
  const [seed, setSeed] = useState<number | null>(null);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [results, setResults] = useState<Record<string, GradeOut>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [ready, setReady] = useState(false);

  const pcase = useMemo(() => (seed === null ? null : buildCase(id, seed)), [id, seed]);

  const start = useCallback(
    (s: number) => {
      const c = buildCase(id, s);
      setSeed(s);
      setAnswers(initialAnswers(c));
      setResults({});
      setRevealed({});
    },
    [id]
  );

  useEffect(() => {
    const draft = readJson<Draft>(draftKey(id));
    if (draft && typeof draft.seed === 'number' && draft.answers) {
      const c = buildCase(id, draft.seed);
      const base = initialAnswers(c);
      for (const k of Object.keys(base)) if (draft.answers[k]) base[k] = draft.answers[k];
      setSeed(draft.seed);
      setAnswers(base);
      setRevealed(draft.revealed ?? {});
    } else {
      start(newSeed());
    }
    setReady(true);
  }, [id, start]);

  useEffect(() => {
    if (ready && seed !== null) writeJson(draftKey(id), { seed, answers, revealed } satisfies Draft);
  }, [ready, id, seed, answers, revealed]);

  const check = useCallback(
    (step: Step): GradeOut => {
      const a = answers[step.id];
      const res =
        step.kind === 'journal'
          ? gradeJournal(step, (a as LineAns[]) ?? [])
          : gradeTable(step, (a as string[][]) ?? []);
      setResults((r) => ({ ...r, [step.id]: res }));
      triggerHaptic(res.correct ? 'success' : 'error');
      return res;
    },
    [answers]
  );

  if (!pcase) {
    return <div className={cn(card, 'p-8 text-center text-sm', muted)}>جارٍ تجهيز الحالة…</div>;
  }

  const total = pcase.steps.length;
  const okCount = pcase.steps.filter((s) => results[s.id]?.correct && !revealed[s.id]).length;
  const checkedCount = pcase.steps.filter((s) => results[s.id]).length;

  const checkAll = () => {
    for (const s of pcase.steps) check(s);
    onScore(
      pcase.steps.filter((s) => {
        const a = answers[s.id];
        const g =
          s.kind === 'journal' ? gradeJournal(s, a as LineAns[]) : gradeTable(s, a as string[][]);
        return g.correct && !revealed[s.id];
      }).length / total
    );
  };

  const journalAnswers = pcase.steps
    .filter((s): s is JournalStep => s.kind === 'journal')
    .map((s) => (answers[s.id] as LineAns[]) ?? []);

  return (
    <div className="space-y-4" data-testid="practice-lab-case">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" size="sm" onClick={onBack}>
          <ArrowRight className="h-4 w-4" /> كل الحالات
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            triggerHaptic('tap');
            start(newSeed());
          }}
        >
          <RotateCcw className="h-4 w-4" /> حالة جديدة بأرقام مختلفة
        </Button>
      </div>

      <section className={cn(card, 'p-4 sm:p-5')}>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={meta.unit === 1 ? 'default' : 'secondary'}>محاسبة {meta.unit}</Badge>
          {meta.ref && <Badge variant="neutral">{meta.ref}</Badge>}
        </div>
        <h2 className="mt-2 text-lg font-extrabold text-[#0F172A] dark:text-white sm:text-xl">{pcase.title}</h2>
        <div className="mt-3 space-y-1.5 rounded-xl bg-[#EFF6FF] p-3 text-sm leading-7 text-[#1E3A8A] dark:bg-[#0F1F45] dark:text-[#BFDBFE]">
          {pcase.scenario.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      </section>

      {pcase.steps.map((s, i) => (
        <div key={s.id} id={`step-${s.id}`} className="scroll-mt-24">
          {s.kind === 'journal' ? (
            <JournalCard
              index={i + 1}
              step={s}
              lines={(answers[s.id] as LineAns[]) ?? []}
              result={results[s.id]}
              revealed={!!revealed[s.id]}
              onChange={(lines) => {
                setAnswers((a) => ({ ...a, [s.id]: lines }));
                setResults((r) => {
                  if (!r[s.id]) return r;
                  const { [s.id]: _drop, ...rest } = r;
                  return rest;
                });
              }}
              onCheck={() => check(s)}
              onReveal={() => {
                setRevealed((r) => ({ ...r, [s.id]: true }));
                setAnswers((a) => ({ ...a, [s.id]: expectedAsAnswer(s) }));
                setResults((r) => ({ ...r, [s.id]: gradeJournal(s, expectedAsAnswer(s)) }));
              }}
            />
          ) : (
            <TableCard
              index={i + 1}
              step={s}
              values={(answers[s.id] as string[][]) ?? []}
              result={results[s.id]}
              revealed={!!revealed[s.id]}
              onChange={(v) => {
                setAnswers((a) => ({ ...a, [s.id]: v }));
                setResults((r) => {
                  if (!r[s.id]) return r;
                  const { [s.id]: _drop, ...rest } = r;
                  return rest;
                });
              }}
              onCheck={() => check(s)}
              onReveal={() => {
                const sol = s.rows.map((row) => row.cells.map((c) => (isInput(c) ? String(c.ans) : '')));
                setRevealed((r) => ({ ...r, [s.id]: true }));
                setAnswers((a) => ({ ...a, [s.id]: sol }));
                setResults((r) => ({ ...r, [s.id]: gradeTable(s, sol) }));
              }}
            />
          )}
        </div>
      ))}

      {journalAnswers.length > 0 && <LiveLedger entries={journalAnswers} />}

      <div className="sticky bottom-[5.5rem] z-10 sm:bottom-4">
        <div className={cn(card, 'flex items-center justify-between gap-3 p-3 shadow-lg')}>
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-[#0F172A] dark:text-white">
              {okCount} من {total} خطوات صحيحة
            </div>
            <div className="mt-1 h-1.5 w-32 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E325C] sm:w-48">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${(okCount / total) * 100}%` }}
              />
            </div>
            {checkedCount > 0 && okCount === total && (
              <div className="mt-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">أتممت الحالة بنجاح!</div>
            )}
          </div>
          <Button onClick={checkAll}>
            <CheckCircle2 className="h-4 w-4" /> تحقق من الكل
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* مكونات مشتركة للخطوات                                                 */
/* ------------------------------------------------------------------ */
function StepShell({
  index,
  icon,
  title,
  children,
  result,
}: {
  index: number;
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
  result?: GradeOut;
}) {
  return (
    <section
      className={cn(
        card,
        'overflow-hidden transition-colors',
        result?.correct && 'border-emerald-400 dark:border-emerald-600',
        result && !result.correct && 'border-red-300 dark:border-red-700'
      )}
    >
      <header className="flex items-center gap-3 border-b border-[#E2E8F0] px-4 py-3 dark:border-[#1E325C]">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2F6BFF]/10 text-sm font-extrabold text-[#2F6BFF]">
          {index}
        </span>
        <h3 className="min-w-0 flex-1 text-sm font-extrabold text-[#0F172A] dark:text-white sm:text-base">{title}</h3>
        <span className="text-[#2F6BFF]">{icon}</span>
      </header>
      <div className="space-y-3 p-3 sm:p-4">{children}</div>
    </section>
  );
}

function Feedback({
  result,
  explain,
  revealed,
  onCheck,
  onReveal,
}: {
  result?: GradeOut;
  explain: string;
  revealed: boolean;
  onCheck: () => void;
  onReveal: () => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={onCheck}>
          <CheckCircle2 className="h-4 w-4" /> تحقق
        </Button>
        {!revealed && (
          <Button size="sm" variant="secondary" onClick={onReveal}>
            <Eye className="h-4 w-4" /> أظهر الحل
          </Button>
        )}
      </div>
      {result && (
        <div
          role="status"
          className={cn(
            'rounded-xl border p-3 text-sm leading-7',
            result.correct
              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-200'
          )}
        >
          <div className="flex items-center gap-2 font-extrabold">
            {result.correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            {result.correct
              ? revealed
                ? 'هذا هو الحل النموذجي'
                : 'إجابة صحيحة'
              : `نتيجتك ${Math.round(result.score * 100)}%`}
          </div>
          {!result.correct && result.feedback.length > 0 && (
            <ul className="mt-1 list-disc space-y-0.5 pe-1 ps-5">
              {result.feedback.slice(0, 6).map((m, i) => (
                <li key={i}>{m}</li>
              ))}
              {result.feedback.length > 6 && <li>و{result.feedback.length - 6} ملاحظات أخرى…</li>}
            </ul>
          )}
          {(result.correct || revealed) && <p className="mt-1 opacity-90">{explain}</p>}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* بطاقة القيد                                                           */
/* ------------------------------------------------------------------ */
const GROUPS = groupedAccounts();

function JournalCard({
  index,
  step,
  lines,
  result,
  revealed,
  onChange,
  onCheck,
  onReveal,
}: {
  index: number;
  step: JournalStep;
  lines: LineAns[];
  result?: GradeOut;
  revealed: boolean;
  onChange: (l: LineAns[]) => void;
  onCheck: () => void;
  onReveal: () => void;
}) {
  const set = (i: number, patch: Partial<LineAns>) =>
    onChange(lines.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  let d = 0;
  let c = 0;
  for (const l of lines) {
    const v = evalCell(l.amount);
    if (v === null || v <= 0) continue;
    if (l.side === 'D') d += v;
    else c += v;
  }
  const balanced = d > 0 && Math.abs(d - c) < 0.005;

  return (
    <StepShell index={index} icon={<BookOpen className="h-4 w-4" />} title={step.title} result={result}>
      <p className="text-sm leading-7 text-[#0F172A] dark:text-[#E2E8F0]">{step.narrative}</p>

      <div className="space-y-2">
        {lines.map((l, i) => (
          <div
            key={i}
            className="grid grid-cols-1 gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2 dark:border-[#1E325C] dark:bg-[#070D1F] sm:grid-cols-[1fr_auto_9rem_auto] sm:items-center"
          >
            <select
              aria-label={`حساب السطر ${i + 1}`}
              value={l.acc}
              onChange={(e) => set(i, { acc: e.target.value })}
              className="h-11 w-full rounded-lg border border-[#CBD5E1] bg-white px-2 text-sm text-[#0F172A] focus-visible:outline-2 dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-white"
            >
              <option value="">— اختر الحساب —</option>
              {GROUPS.map((g) => (
                <optgroup key={g.group} label={g.group}>
                  {g.accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} · {a.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            <div className="flex items-center gap-2 sm:contents">
            <div role="group" aria-label="جانب الحساب" className="flex overflow-hidden rounded-lg border border-[#CBD5E1] dark:border-[#1E325C]">
              {(['D', 'C'] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  aria-pressed={l.side === side}
                  onClick={() => set(i, { side })}
                  className={cn(
                    'h-11 min-w-[3.5rem] px-3 text-xs font-extrabold transition-colors',
                    l.side === side
                      ? side === 'D'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-[#2F6BFF] text-white'
                      : 'bg-white text-[#475569] hover:bg-[#F1F5F9] dark:bg-[#0A1630] dark:text-[#CBD5E1]'
                  )}
                >
                  {side === 'D' ? 'مدين' : 'دائن'}
                </button>
              ))}
            </div>

            <input
              inputMode="decimal"
              dir="ltr"
              aria-label={`مبلغ السطر ${i + 1}`}
              placeholder="0"
              value={l.amount}
              onChange={(e) => set(i, { amount: e.target.value })}
              className="h-11 min-w-0 flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 text-center font-mono text-sm tabular-nums text-[#0F172A] focus-visible:outline-2 dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-white"
            />

            <button
              type="button"
              aria-label="حذف السطر"
              disabled={lines.length <= 2}
              onClick={() => onChange(lines.filter((_, k) => k !== i))}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-[#94A3B8] hover:bg-red-50 hover:text-red-600 disabled:opacity-30 dark:hover:bg-red-950/40"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onChange([...lines, { acc: '', side: c < d ? 'C' : 'D', amount: '' }])}
        >
          <Plus className="h-4 w-4" /> إضافة سطر
        </Button>
        <div
          className={cn(
            'flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold tabular-nums',
            balanced
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
              : 'bg-[#F1F5F9] text-[#475569] dark:bg-[#070D1F] dark:text-[#94A3B8]'
          )}
        >
          <Scale className="h-3.5 w-3.5" />
          <span>
            مدين {fmt(d)} · دائن {fmt(c)}
          </span>
        </div>
      </div>

      <Feedback result={result} explain={step.explain} revealed={revealed} onCheck={onCheck} onReveal={onReveal} />
    </StepShell>
  );
}

/* ------------------------------------------------------------------ */
/* بطاقة الجدول (شبيه Excel)                                            */
/* ------------------------------------------------------------------ */
function TableCard({
  index,
  step,
  values,
  result,
  revealed,
  onChange,
  onCheck,
  onReveal,
}: {
  index: number;
  step: TableStep;
  values: string[][];
  result?: GradeOut;
  revealed: boolean;
  onChange: (v: string[][]) => void;
  onCheck: () => void;
  onReveal: () => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);

  const setCell = (r: number, c: number, v: string) =>
    onChange(values.map((row, ri) => (ri === r ? row.map((x, ci) => (ci === c ? v : x)) : row)));

  const focusCell = (r: number, c: number): boolean => {
    const el = wrap.current?.querySelector<HTMLInputElement>(`input[data-r="${r}"][data-c="${c}"]`);
    if (el) {
      el.focus();
      el.select();
      return true;
    }
    return false;
  };
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>, r: number, c: number) => {
    if (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const dir = e.key === 'ArrowUp' ? -1 : 1;
    for (let rr = r + dir; rr >= 0 && rr < step.rows.length; rr += dir) if (focusCell(rr, c)) return;
    if (e.key === 'Enter') for (let cc = c + 1; cc < step.cols.length; cc++) if (focusCell(0, cc) || focusCell(1, cc)) return;
  };

  const preview = (raw: string) => {
    const t = raw.trim();
    if (!t) return null;
    const v = evalCell(t);
    return v === null ? null : v;
  };

  return (
    <StepShell index={index} icon={<Table2 className="h-4 w-4" />} title={step.title} result={result}>
      {step.note && <p className={cn('text-xs leading-6', muted)}>{step.note}</p>}

      <div
        ref={wrap}
        className="overflow-x-auto rounded-xl border border-[#CBD5E1] dark:border-[#1E325C]"
        tabIndex={-1}
      >
        <table className="w-full min-w-full border-collapse text-sm">
          <thead>
            <tr className="bg-[#F1F5F9] text-[10px] font-bold text-[#94A3B8] dark:bg-[#070D1F]">
              <th className="sticky right-0 z-[1] min-w-[7.5rem] bg-[#F1F5F9] px-2 py-1 dark:bg-[#070D1F] sm:min-w-[10.5rem]" />
              {step.cols.map((_, c) => (
                <th key={c} className="border-s border-[#E2E8F0] px-2 py-1 dark:border-[#1E325C]">
                  {letter(c + 1)}
                </th>
              ))}
            </tr>
            <tr className="bg-[#E8EEF9] text-xs font-extrabold text-[#0F172A] dark:bg-[#0F1F45] dark:text-white">
              <th className="sticky right-0 z-[1] bg-[#E8EEF9] px-3 py-2 text-start dark:bg-[#0F1F45]">البند</th>
              {step.cols.map((h, c) => (
                <th key={c} className="min-w-[5rem] border-s border-[#CBD5E1] px-1.5 py-2 text-[11px] leading-4 dark:border-[#1E325C] sm:min-w-[6.5rem] sm:px-2 sm:text-xs">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {step.rows.map((row, r) => (
              <tr
                key={r}
                className={cn(
                  'border-t border-[#E2E8F0] dark:border-[#1E325C]',
                  row.emphasis && 'bg-[#F8FAFC] font-extrabold dark:bg-[#0C1838]'
                )}
              >
                <th
                  scope="row"
                  className="sticky right-0 z-[1] max-w-[9rem] bg-inherit px-2 py-2 text-start text-xs font-semibold leading-5 sm:max-w-none sm:px-3 text-[#0F172A] dark:text-[#E2E8F0] sm:text-sm"
                  style={{ backgroundColor: 'inherit' }}
                >
                  <span className="me-2 inline-block w-4 text-[10px] font-normal text-[#94A3B8] tabular-nums">{r + 1}</span>
                  {row.label}
                </th>
                {row.cells.map((cell, c) => {
                  if (!isInput(cell)) {
                    return (
                      <td
                        key={c}
                        className="border-s border-[#E2E8F0] bg-[#F8FAFC] px-2 py-2 text-center font-mono tabular-nums text-[#334155] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#CBD5E1]"
                      >
                        {cell.given}
                      </td>
                    );
                  }
                  const ok = result?.cells?.[r]?.[c];
                  const raw = values[r]?.[c] ?? '';
                  const pv = raw.trim().startsWith('=') || /[+*/()%]/.test(raw) ? preview(raw) : null;
                  return (
                    <td
                      key={c}
                      className={cn(
                        'border-s border-[#E2E8F0] p-0 dark:border-[#1E325C]',
                        ok === true && 'bg-emerald-50 dark:bg-emerald-950/30',
                        ok === false && 'bg-red-50 dark:bg-red-950/30'
                      )}
                    >
                      <input
                        inputMode="decimal"
                        dir="ltr"
                        size={6}
                        data-r={r}
                        data-c={c}
                        aria-label={`${row.label} — ${step.cols[c] ?? ''}`}
                        value={raw}
                        placeholder="—"
                        onChange={(e) => setCell(r, c, e.target.value)}
                        onKeyDown={(e) => onKey(e, r, c)}
                        onFocus={(e) => e.currentTarget.select()}
                        className={cn(
                          'h-11 w-full min-w-[5rem] bg-transparent px-1 sm:min-w-[6.5rem] sm:px-2 text-center font-mono text-sm tabular-nums text-[#0F172A] outline-none focus:bg-white focus:ring-2 focus:ring-inset focus:ring-[#2F6BFF] dark:text-white dark:focus:bg-[#0A1630]',
                          ok === false && 'text-red-700 dark:text-red-300',
                          ok === true && 'text-emerald-800 dark:text-emerald-300'
                        )}
                      />
                      {pv !== null && (
                        <div className="-mt-1 pb-0.5 text-center text-[10px] font-semibold text-[#2F6BFF]" dir="ltr">
                          = {fmt(pv)}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Feedback result={result} explain={step.explain} revealed={revealed} onCheck={onCheck} onReveal={onReveal} />
    </StepShell>
  );
}

/* ------------------------------------------------------------------ */
/* دفتر الأستاذ الحي                                                     */
/* ------------------------------------------------------------------ */
function LiveLedger({ entries }: { entries: LineAns[][] }) {
  const t = useMemo(() => ledgerFromAnswers(entries), [entries]);
  return (
    <details className={cn(card, 'group overflow-hidden')}>
      <summary className="flex min-h-[48px] cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-extrabold text-[#0F172A] dark:text-white">
        <Scale className="h-4 w-4 text-[#2F6BFF]" />
        <span className="flex-1">دفتر الأستاذ الحي (من قيودك)</span>
        <span className={cn('text-xs font-semibold', muted)}>{t.length} حساب</span>
        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="border-t border-[#E2E8F0] p-3 dark:border-[#1E325C]">
        {t.length === 0 ? (
          <p className={cn('p-2 text-center text-sm', muted)}>سجّل قيداً ليظهر هنا ترحيله تلقائياً إلى حسابات T.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {t.map((a) => (
              <div key={a.acc} className="overflow-hidden rounded-xl border border-[#CBD5E1] dark:border-[#1E325C]">
                <div className="bg-[#E8EEF9] px-3 py-1.5 text-center text-xs font-extrabold text-[#0F172A] dark:bg-[#0F1F45] dark:text-white">
                  {accountName(a.acc)}
                </div>
                <div className="grid grid-cols-2 divide-x divide-x-reverse divide-[#CBD5E1] text-center font-mono text-xs tabular-nums dark:divide-[#1E325C]">
                  <div className="min-h-[2.5rem] p-1.5">
                    <div className="mb-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">مدين</div>
                    {a.debits.map((v, i) => (
                      <div key={i}>{fmt(v)}</div>
                    ))}
                  </div>
                  <div className="min-h-[2.5rem] p-1.5">
                    <div className="mb-0.5 text-[10px] font-bold text-[#2F6BFF]">دائن</div>
                    {a.credits.map((v, i) => (
                      <div key={i}>{fmt(v)}</div>
                    ))}
                  </div>
                </div>
                <div className="border-t border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1 text-center text-xs font-extrabold tabular-nums dark:border-[#1E325C] dark:bg-[#070D1F]">
                  الرصيد {fmt(Math.abs(a.balance))} {a.balance === 0 ? '' : a.balance > 0 ? 'مدين' : 'دائن'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}
