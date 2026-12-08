'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  Eye,
  RotateCcw,
  Scale,
  ShieldCheck,
  Trophy,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ALNOOR_CASE } from '@/lib/labs/cycle-sim/case-alnoor';
import { generateCycleCase, newCaseSeed } from '@/lib/labs/cycle-sim/case-generator';
import { formatJod, parseAmountToFils } from '@/lib/labs/cycle-sim/accounts';
import {
  ETHICS_POINTS,
  buildLedger,
  buildStatements,
  entryPoints,
  maxScore,
  statementAnswer,
  statementPoints,
  toPosted,
  xpForScore,
} from '@/lib/labs/cycle-sim/engine';
import { useCycleSimStore, type TaskProgress } from '@/lib/labs/cycle-sim/store';
import { saveCycleResultToProfile, type SaveOutcome } from '@/lib/labs/cycle-sim/sync';
import { useAppStore } from '@/store/use-app-store';
import { EntryBuilder } from './entry-builder';
import { BooksPanel } from './books-panel';
import { AchievementCardDialog } from '@/components/achievements/achievement-card-dialog';

/** Every generated round has the same task ids/kinds and questions as the original case. */
const SHAPE = ALNOOR_CASE;

/** The case for the current round, derived from the persisted seed. */
function useCycleCase() {
  const seed = useCycleSimStore((s) => s.seed);
  return useMemo(() => generateCycleCase(seed), [seed]);
}
const EMPTY: TaskProgress = { wrong: 0, hintLevel: 0, revealed: false, done: false };

type Step =
  | { kind: 'task'; taskIndex: number }
  | { kind: 'statements' }
  | { kind: 'ethics' }
  | { kind: 'result' };

const STEPS: Step[] = [
  ...SHAPE.tasks.map((_, i) => ({ kind: 'task' as const, taskIndex: i })),
  { kind: 'statements' },
  { kind: 'ethics' },
  { kind: 'result' },
];

const PHASES = [
  { id: 'transaction', label: 'العمليات' },
  { id: 'adjustment', label: 'التسويات' },
  { id: 'statements', label: 'القوائم' },
  { id: 'ethics', label: 'الأخلاقيات' },
  { id: 'result', label: 'النتيجة' },
] as const;

function phaseOf(step: Step): (typeof PHASES)[number]['id'] {
  if (step.kind === 'task') return SHAPE.tasks[step.taskIndex].kind;
  return step.kind;
}

function isStepDoneIn(
  st: Pick<ReturnType<typeof useCycleSimStore.getState>, 'tasks' | 'statements' | 'ethics'>,
  step: Step
) {
  if (step.kind === 'task') return Boolean(st.tasks[SHAPE.tasks[step.taskIndex].id]?.done);
  if (step.kind === 'statements') return SHAPE.statementQuestions.every((q) => st.statements[q.id]?.done);
  if (step.kind === 'ethics') return st.ethics.done;
  return false;
}

export function CycleSimLab() {
  const store = useCycleSimStore();
  const CASE = useCycleCase();
  const awardLabXp = useAppStore((s) => s.awardLabXp);
  const [hydrated, setHydrated] = useState(false);
  const [started, setStarted] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [saveOutcome, setSaveOutcome] = useState<SaveOutcome | null>(null);
  const completionRan = useRef(false);

  // wait for persisted progress, then resume at the first unfinished step
  useEffect(() => {
    const api = useCycleSimStore.persist;
    const finish = () => {
      const st = useCycleSimStore.getState();
      // first visit: a fresh random round; older saved progress keeps its own case
      if (!st.caseId) {
        const seed = newCaseSeed();
        st.startCase(seed, generateCycleCase(seed).id);
      } else if (st.caseId !== generateCycleCase(st.seed).id) {
        st.startCase(st.seed, generateCycleCase(st.seed).id);
      }
      const fresh = useCycleSimStore.getState();
      const open = STEPS.findIndex((s) => !isStepDoneIn(fresh, s));
      setCursor(open === -1 ? STEPS.length - 1 : open);
      if (Object.keys(fresh.tasks).length > 0) setStarted(true);
      setHydrated(true);
    };
    if (api.hasHydrated()) finish();
    return api.onFinishHydration(finish);
  }, []);

  const isStepDone = (step: Step) => isStepDoneIn(store, step);

  const posted = useMemo(
    () => CASE.tasks.filter((t) => store.tasks[t.id]?.done).map(toPosted),
    [store.tasks, CASE]
  );
  const ledger = useMemo(() => buildLedger(posted), [posted]);
  const statements = useMemo(() => buildStatements(ledger), [ledger]);

  const score = useMemo(() => {
    let s = 0;
    for (const t of CASE.tasks) {
      const p = store.tasks[t.id];
      if (p?.done) s += entryPoints(p.wrong, p.revealed, p.hintLevel);
    }
    for (const q of CASE.statementQuestions) {
      const p = store.statements[q.id];
      if (p?.done) s += statementPoints(p.wrong, p.revealed);
    }
    if (store.ethics.done) {
      s += store.ethics.picks.length <= 1 ? ETHICS_POINTS.correctFirst : ETHICS_POINTS.correctLater;
    }
    return s;
  }, [store.tasks, store.statements, store.ethics, CASE]);
  const max = maxScore(CASE);

  const step = STEPS[Math.min(cursor, STEPS.length - 1)];
  const currentPhase = phaseOf(step);
  const doneSteps = STEPS.slice(0, -1).filter(isStepDone).length;

  // XP and the profile/university record come from the first completed round only;
  // later rounds (new numbers) are practice.
  const isScoredRound = !store.completedCaseId || store.completedCaseId === CASE.id;
  useEffect(() => {
    if (!hydrated || step.kind !== 'result' || completionRan.current) return;
    completionRan.current = true;
    const firstTime = !store.completedAt;
    const xp = firstTime ? xpForScore(score, max) : store.xpAwarded;
    if (firstTime) {
      store.markCompleted(xp);
      awardLabXp('accounting', xp, `أكمل الدورة المحاسبية الكاملة: ${CASE.companyAr}`);
    }
    if (!store.savedToProfile && (firstTime || store.completedCaseId === CASE.id)) {
      saveCycleResultToProfile({
        caseId: CASE.id,
        caseTitleAr: CASE.companyAr,
        score,
        maxScore: max,
        xp,
      }).then((outcome) => {
        setSaveOutcome(outcome);
        if (outcome === 'saved' || outcome === 'already_saved') store.markSaved();
      });
    }
  }, [hydrated, step.kind, score, max, store, awardLabXp, CASE]);

  if (!hydrated) {
    return (
      <div className="rounded-[20px] border border-[#E2E8F0] bg-white p-10 text-center text-sm text-[#64748B] dark:border-[#1E325C] dark:bg-[#0A1630]">
        جاري تحميل المحاكاة…
      </div>
    );
  }

  if (!started) {
    return <Intro onStart={() => setStarted(true)} />;
  }

  const goNext = () => setCursor((c) => Math.min(c + 1, STEPS.length - 1));

  return (
    <div className="space-y-4">
      {/* Header + phase stepper */}
      <header className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#0A1630] text-white dark:bg-[#2F6BFF]">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#0A1630] dark:text-white">{CASE.companyAr}</h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">الدورة المحاسبية الكاملة · {CASE.periodAr}</p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">النقاط</p>
            <bdi dir="ltr" className="font-tabular text-lg font-bold text-[#2F6BFF]">
              {score} / {max}
            </bdi>
          </div>
        </div>
        <ol className="mt-4 flex gap-1 overflow-x-auto sm:gap-1.5">
          {PHASES.map((p, i) => {
            const active = p.id === currentPhase;
            const phaseIndex = PHASES.findIndex((x) => x.id === currentPhase);
            const past = i < phaseIndex;
            return (
              <li
                key={p.id}
                aria-current={active ? 'step' : undefined}
                className={cn(
                  'flex min-w-[58px] flex-1 items-center justify-center gap-1 rounded-full px-1.5 py-1.5 sm:px-2.5 text-[11px] font-bold whitespace-nowrap sm:text-xs',
                  active
                    ? 'bg-[#2F6BFF] text-white'
                    : past
                    ? 'bg-[#10B981]/12 text-[#047857] dark:text-[#34D399]'
                    : 'bg-[#F1F5F9] text-[#64748B] dark:bg-[#070D1F] dark:text-[#94A3B8]'
                )}
              >
                {past && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                {p.label}
              </li>
            );
          })}
        </ol>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E325C]" aria-hidden="true">
          <div
            className="h-full rounded-full bg-[#2F6BFF] transition-all duration-500"
            style={{ width: `${Math.round((doneSteps / (STEPS.length - 1)) * 100)}%` }}
          />
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          {step.kind === 'task' && (
            <EntryBuilder
              key={CASE.tasks[step.taskIndex].id}
              task={CASE.tasks[step.taskIndex]}
              progress={store.tasks[CASE.tasks[step.taskIndex].id] ?? EMPTY}
              index={
                CASE.tasks[step.taskIndex].kind === 'transaction'
                  ? step.taskIndex
                  : step.taskIndex - CASE.tasks.filter((t) => t.kind === 'transaction').length
              }
              total={CASE.tasks.filter((t) => t.kind === CASE.tasks[step.taskIndex].kind).length}
              onAttempt={(ok) => store.recordTaskAttempt(CASE.tasks[step.taskIndex].id, ok)}
              onHint={() => store.raiseHint(CASE.tasks[step.taskIndex].id)}
              onReveal={() => store.revealTask(CASE.tasks[step.taskIndex].id)}
              onNext={goNext}
            />
          )}
          {step.kind === 'statements' && (
            <StatementsStage statements={statements} onNext={goNext} />
          )}
          {step.kind === 'ethics' && <EthicsStage onNext={goNext} />}
          {step.kind === 'result' && (
            <ResultStage
              score={score}
              max={max}
              xp={isScoredRound ? store.xpAwarded || xpForScore(score, max) : 0}
              saveOutcome={saveOutcome ?? (store.savedToProfile ? 'already_saved' : null)}
              completedAt={store.completedAt}
              practiceOnly={!isScoredRound}
              onRestart={() => {
                const seed = newCaseSeed();
                store.startCase(seed, generateCycleCase(seed).id);
                completionRan.current = false;
                setSaveOutcome(null);
                setCursor(0);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}
        </div>
        <aside className="xl:col-span-5">
          <div className="xl:sticky xl:top-24">
            <BooksPanel
              entries={posted}
              ledger={ledger}
              statements={statements}
              statementsUnlocked={CASE.statementQuestions.every((q) => store.statements[q.id]?.done)}
            />
          </div>
        </aside>
      </div>
    </div>
  );
}

// --------------------------------------------------------------- intro

function Intro({ onStart }: { onStart: () => void }) {
  const CASE = useCycleCase();
  const steps = [
    ['سجّل 11 عملية من مستنداتها', 'فواتير وسندات قبض وصرف حقيقية الشكل، بقيود بسيطة ومركّبة.'],
    ['أعدّ 5 قيود تسوية', 'مدفوعات مقدماً، لوازم، إهلاك وفق IAS 16، إيراد مقبوض مقدماً وفق IFRS 15، ومصروفات مستحقة.'],
    ['احسب القوائم المالية', 'من ميزان المراجعة بعد التسويات، وفق عرض IAS 1.'],
    ['قرار أخلاقي', 'موقف مهني حقيقي مبني على مبادئ ميثاق أخلاقيات المحاسبين.'],
  ];
  return (
    <section className="rounded-[24px] border border-[#E2E8F0] bg-white p-5 sm:p-8 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-xs font-bold text-[#2F6BFF]">
        <Scale className="h-3.5 w-3.5" aria-hidden="true" />
        محاكاة عملية · وفق IFRS
      </span>
      <h2 className="mt-4 text-2xl font-bold text-[#0A1630] sm:text-3xl dark:text-white">
        الدورة المحاسبية الكاملة: {CASE.companyAr}
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-[1.9] text-[#475569] dark:text-[#CBD5E1]">{CASE.introAr}</p>

      <ol className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {steps.map(([title, text], i) => (
          <li key={title} className="flex gap-3 rounded-[16px] border border-[#E2E8F0] p-4 dark:border-[#1E325C]">
            <span className="font-tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0A1630] text-sm font-bold text-white dark:bg-[#2F6BFF]">
              {i + 1}
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#0A1630] dark:text-white">{title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-6 rounded-[16px] bg-[#F8FAFC] p-4 text-xs leading-[1.9] text-[#475569] dark:bg-[#070D1F] dark:text-[#CBD5E1]">
        <p className="font-bold text-[#0A1630] dark:text-white">كيف تُحسب النقاط؟</p>
        <p>
          10 نقاط للقيد الصحيح من أول محاولة، و7 ثم 5 ثم 3 بعد المحاولات الخاطئة، وكل تلميح ينقص نقطة. بعد 3 محاولات يمكنك عرض الحل (نقطة واحدة). عند أول إكمال تُضاف حتى 150 نقطة خبرة لبروفايلك ونقاط لجامعتك. كل جولة جديدة بتجيب شركة وأرقام جديدة للتدريب.
        </p>
      </div>

      <button
        type="button"
        onClick={onStart}
        className="mt-6 inline-flex min-h-[52px] w-full items-center justify-center rounded-full bg-[#2F6BFF] px-8 text-base font-bold text-white hover:bg-[#1D4ED8] sm:w-auto"
      >
        ابدأ المحاكاة
      </button>
    </section>
  );
}

// ---------------------------------------------------------- statements

function StatementsStage({
  statements,
  onNext,
}: {
  statements: ReturnType<typeof buildStatements>;
  onNext: () => void;
}) {
  const store = useCycleSimStore();
  const CASE = useCycleCase();
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const allDone = CASE.statementQuestions.every((q) => store.statements[q.id]?.done);

  return (
    <section className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <h3 className="text-lg font-bold text-[#0A1630] dark:text-white">إعداد القوائم المالية</h3>
      <p className="mt-1.5 text-sm leading-[1.8] text-[#475569] dark:text-[#CBD5E1]">
        افتح «ميزان المراجعة» في الدفاتر (بعد التسويات)، واحسب الأرقام التالية بنفسك. تُفتح القوائم الكاملة بعد الإجابة.
      </p>

      <ul className="mt-4 space-y-3">
        {CASE.statementQuestions.map((q) => {
          const p = store.statements[q.id] ?? EMPTY;
          const answer = statementAnswer(statements, q.id);
          return (
            <li key={q.id} className="rounded-[14px] border border-[#E2E8F0] p-3.5 dark:border-[#1E325C]">
              <label htmlFor={`q-${q.id}`} className="text-sm font-bold text-[#0A1630] dark:text-white">
                {q.labelAr}
              </label>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{q.helpAr}</p>
              {p.done ? (
                <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-[#047857] dark:text-[#34D399]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <bdi dir="ltr" className="font-tabular">{formatJod(answer)} د.أ</bdi>
                  {p.revealed && <span className="text-xs font-normal text-[#64748B]">(عُرضت الإجابة)</span>}
                </p>
              ) : (
                <div className="mt-2 flex gap-2">
                  <input
                    id={`q-${q.id}`}
                    type="text"
                    inputMode="decimal"
                    dir="ltr"
                    placeholder="0"
                    value={inputs[q.id] ?? ''}
                    onChange={(e) => {
                      setInputs((s) => ({ ...s, [q.id]: e.target.value }));
                      setErrors((s) => ({ ...s, [q.id]: false }));
                    }}
                    className={cn(
                      'font-tabular h-[44px] min-w-0 flex-1 rounded-[10px] border bg-white px-3 text-base text-[#0A1630] focus:border-[#2F6BFF] focus:outline-none dark:bg-[#0A1630] dark:text-white',
                      errors[q.id] ? 'border-[#EF4444]' : 'border-[#E2E8F0] dark:border-[#1E325C]'
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const v = parseAmountToFils(inputs[q.id] ?? '');
                      const ok = v !== null && v === answer;
                      store.recordStatementAttempt(q.id, ok);
                      setErrors((s) => ({ ...s, [q.id]: !ok }));
                    }}
                    className="min-h-[44px] rounded-full bg-[#2F6BFF] px-5 text-sm font-bold text-white hover:bg-[#1D4ED8]"
                  >
                    تحقق
                  </button>
                  {p.wrong >= 2 && (
                    <button
                      type="button"
                      onClick={() => store.revealStatement(q.id)}
                      aria-label="اعرض الإجابة"
                      className="flex min-h-[44px] items-center rounded-full border border-[#E2E8F0] px-3 text-[#475569] dark:border-[#1E325C] dark:text-[#CBD5E1]"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
              {errors[q.id] && !p.done && (
                <p className="mt-1.5 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                  الرقم غير صحيح. تأكد أن الحسابات المقابلة (مجمع الإهلاك، المسحوبات) في مكانها الصحيح.
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {allDone && (
        <div className="mt-4 rounded-[14px] border border-[#10B981]/30 bg-[#F0FDF4] p-3.5 text-xs leading-[1.8] text-[#065F46] dark:bg-[#071F18] dark:text-[#A7F3D0]">
          <p className="font-bold">القوائم متوازنة: الأصول = الالتزامات + حقوق الملكية.</p>
          <p>افتح تبويب «القوائم المالية» لترى قائمة الربح أو الخسارة والتغيرات في حقوق الملكية والمركز المالي كاملة.</p>
        </div>
      )}

      {allDone && (
        <button
          type="button"
          onClick={onNext}
          className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#2F6BFF] px-6 text-sm font-bold text-white hover:bg-[#1D4ED8] sm:w-auto"
        >
          التالي: قرار مهني
        </button>
      )}
    </section>
  );
}

// -------------------------------------------------------------- ethics

function EthicsStage({ onNext }: { onNext: () => void }) {
  const store = useCycleSimStore();
  const CASE = useCycleCase();
  const e = CASE.ethics;
  return (
    <section className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B]/15 px-3 py-1 text-xs font-bold text-[#B45309] dark:text-[#FBBF24]">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
        موقف أخلاقي
      </span>
      <p className="mt-3 text-sm leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">{e.contextAr}</p>
      <h3 className="mt-3 text-base font-bold text-[#0A1630] dark:text-white">{e.promptAr}</h3>

      <ul className="mt-3 space-y-2.5">
        {e.options.map((o) => {
          const picked = store.ethics.picks.includes(o.id);
          return (
            <li key={o.id}>
              <button
                type="button"
                disabled={store.ethics.done}
                onClick={() => store.pickEthics(o.id, o.correct)}
                className={cn(
                  'w-full rounded-[14px] border p-3.5 text-start text-sm leading-[1.8] transition-colors',
                  picked && o.correct && 'border-[#10B981] bg-[#F0FDF4] dark:bg-[#071F18]',
                  picked && !o.correct && 'border-[#EF4444]/50 bg-[#FEF2F2] dark:bg-[#2A1215]',
                  !picked && 'border-[#E2E8F0] hover:border-[#2F6BFF] dark:border-[#1E325C]'
                )}
              >
                <span className="font-semibold text-[#0A1630] dark:text-white">{o.textAr}</span>
                {picked && (
                  <span
                    className={cn(
                      'mt-1.5 flex items-start gap-1.5 text-xs',
                      o.correct ? 'text-[#047857] dark:text-[#34D399]' : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                    )}
                  >
                    {o.correct ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    {o.feedbackAr}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {store.ethics.done && (
        <>
          <p className="mt-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
            المبادئ المرتبطة: {e.principlesAr.join(' · ')}
          </p>
          <button
            type="button"
            onClick={onNext}
            className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#2F6BFF] px-6 text-sm font-bold text-white hover:bg-[#1D4ED8] sm:w-auto"
          >
            عرض النتيجة
          </button>
        </>
      )}
    </section>
  );
}

// -------------------------------------------------------------- result

function ResultStage({
  score,
  max,
  xp,
  saveOutcome,
  completedAt,
  practiceOnly,
  onRestart,
}: {
  score: number;
  max: number;
  xp: number;
  saveOutcome: SaveOutcome | null;
  completedAt: string | null;
  /** a later round with new numbers: no XP, no profile write, no card */
  practiceOnly: boolean;
  onRestart: () => void;
}) {
  const CASE = useCycleCase();
  const pct = Math.round((score / max) * 100);
  const username = useAppStore((s) => s.currentStudent.username);
  const [cardOpen, setCardOpen] = useState(false);
  const verified = !practiceOnly && (saveOutcome === 'saved' || saveOutcome === 'already_saved');
  return (
    <section className="rounded-[20px] border border-[#E2E8F0] bg-white p-5 text-center sm:p-8 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <Award className="mx-auto h-10 w-10 text-[#2F6BFF]" aria-hidden="true" />
      <h3 className="mt-3 text-2xl font-bold text-[#0A1630] dark:text-white">أكملت الدورة المحاسبية الكاملة</h3>
      <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">{CASE.companyAr} · {CASE.periodAr}</p>

      <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-2">
        <div className="rounded-[14px] bg-[#F8FAFC] p-3 dark:bg-[#070D1F]">
          <bdi dir="ltr" className="font-tabular block text-2xl font-bold text-[#0A1630] dark:text-white">{pct}%</bdi>
          <span className="text-xs text-[#64748B]">الدقة</span>
        </div>
        <div className="rounded-[14px] bg-[#F8FAFC] p-3 dark:bg-[#070D1F]">
          <bdi dir="ltr" className="font-tabular block text-2xl font-bold text-[#0A1630] dark:text-white">{score}</bdi>
          <span className="text-xs text-[#64748B]">من {max} نقطة</span>
        </div>
        <div className="rounded-[14px] bg-[#EEF4FF] p-3 dark:bg-[#0F1E3E]">
          <bdi dir="ltr" className="font-tabular block text-2xl font-bold text-[#2F6BFF]">+{xp}</bdi>
          <span className="text-xs text-[#64748B]">XP محاسبة</span>
        </div>
      </div>

      {practiceOnly ? (
        <p
          role="status"
          className="mx-auto mt-5 max-w-md rounded-[12px] bg-[#F1F5F9] px-4 py-2.5 text-xs font-semibold text-[#475569] dark:bg-[#070D1F] dark:text-[#CBD5E1]"
        >
          جولة تدريبية بأرقام جديدة. نقاط الخبرة وترتيب الجامعة بينحسبوا من أول إكمال فقط.
        </p>
      ) : (
      <p
        role="status"
        className={cn(
          'mx-auto mt-5 max-w-md rounded-[12px] px-4 py-2.5 text-xs font-semibold',
          saveOutcome === 'saved' || saveOutcome === 'already_saved'
            ? 'bg-[#10B981]/12 text-[#047857] dark:text-[#34D399]'
            : saveOutcome === 'signed_out'
            ? 'bg-[#F59E0B]/15 text-[#B45309] dark:text-[#FBBF24]'
            : 'bg-[#F1F5F9] text-[#475569] dark:bg-[#070D1F] dark:text-[#CBD5E1]'
        )}
      >
        {saveOutcome === null && 'جاري حفظ النتيجة في بروفايلك…'}
        {saveOutcome === 'saved' && 'حُفظت النتيجة في بروفايلك العام وأُضيفت نقاط الخبرة.'}
        {saveOutcome === 'already_saved' && 'نتيجة هذه الحالة محفوظة في بروفايلك.'}
        {saveOutcome === 'signed_out' && 'سجّل الدخول ثم افتح المحاكاة مرة أخرى لحفظ النتيجة في بروفايلك.'}
        {saveOutcome === 'error' && 'تعذّر الحفظ الآن. افتح المحاكاة لاحقاً وسنحاول الحفظ من جديد.'}
      </p>
      )}

      {verified && (
        <div className="mx-auto mt-6 max-w-md rounded-[18px] border border-[#2F6BFF]/25 bg-[#EEF4FF] p-4 dark:bg-[#0F1E3E]">
          <p className="text-sm font-bold text-[#0A1630] dark:text-white">إنجازك صار موثّق وبيرفع ترتيب جامعتك</p>
          <p className="mt-1 text-xs leading-relaxed text-[#526077] dark:text-[#94A3B8]">
            خذ بطاقة إنجاز باسمك وجامعتك، وشاركها مع زملائك. أي حدا بيقدر يتحقق منها من بروفايلك.
          </p>
          <button
            type="button"
            onClick={() => setCardOpen(true)}
            className="mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#2F6BFF] px-6 text-sm font-bold text-white hover:bg-[#1D4ED8]"
          >
            <Trophy className="h-4 w-4" aria-hidden="true" />
            بطاقة إنجازي
          </button>
        </div>
      )}
      <AchievementCardDialog
        open={cardOpen}
        onOpenChange={setCardOpen}
        achievement={{
          achievementId: `accounting-cycle:${CASE.id}`,
          labId: 'accounting',
          labTitleAr: 'مختبر المحاسبة · الدورة المحاسبية الكاملة',
          achievementAr: `أكمل الدورة المحاسبية الكاملة لـ${CASE.companyAr}`,
          scoreLabel: `${pct}%`,
          scoreCaptionAr: 'دقة الحل',
          xp,
          completedAt,
        }}
      />

      <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">
        {saveOutcome === 'signed_out' ? (
          <Link
            href="/login"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#2F6BFF] px-6 text-sm font-bold text-white hover:bg-[#1D4ED8]"
          >
            تسجيل الدخول
          </Link>
        ) : (
          <Link
            href={`/students/${username}`}
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full bg-[#2F6BFF] px-6 text-sm font-bold text-white hover:bg-[#1D4ED8]"
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            عرض بروفايلي
          </Link>
        )}
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full border border-[#E2E8F0] px-5 text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9] dark:border-[#1E325C] dark:text-[#CBD5E1]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          جولة جديدة بأرقام جديدة
        </button>
      </div>
    </section>
  );
}
