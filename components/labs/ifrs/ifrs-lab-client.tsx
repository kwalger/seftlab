'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  RotateCcw,
  ShieldCheck,
  Timer,
  Trophy,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { triggerHaptic } from '@/lib/haptics';
import { IFRS_DISCLAIMER, MODULES, getModule } from '@/lib/labs/ifrs/curriculum';
import { generateExam, generateExercise } from '@/lib/labs/ifrs/generators';
import { gradeAnswer } from '@/lib/labs/ifrs/grading';
import type { Exercise, GradeResult, ModuleId, StudentAnswer } from '@/lib/labs/ifrs/types';
import { ExercisePanel, blankAnswer } from './exercise-panel';
import { ToolsPanel, type ToolId } from './tools-panel';

/* ------------------------------------------------------------------ */
/* التقدم (محفوظ على جهاز المستخدم فقط)                                 */
/* ------------------------------------------------------------------ */
const STORAGE_KEY = 'seft-ifrs-lab-v1';

interface ModuleProgress {
  attempts: number;
  correct: number;
}
interface Progress {
  modules: Partial<Record<ModuleId, ModuleProgress>>;
  exam: { best: number; attempts: number } | null;
}
const EMPTY: Progress = { modules: {}, exam: null };

function useProgress() {
  const [progress, setProgress] = useState<Progress>(EMPTY);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Progress;
      if (parsed && typeof parsed === 'object' && parsed.modules) setProgress({ ...EMPTY, ...parsed });
    } catch {
      /* التخزين غير متاح: نكمل بدون حفظ */
    }
  }, []);

  const update = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((prev) => {
      const next = fn(prev);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* تجاهل */
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setProgress(EMPTY);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* تجاهل */
    }
  }, []);

  return { progress, update, reset };
}

function mastery(p: Progress, id: ModuleId) {
  const m = p.modules[id];
  if (!m || m.attempts === 0) return { pct: null as number | null, mastered: false, attempts: 0 };
  const pct = Math.round((m.correct / m.attempts) * 100);
  return { pct, mastered: m.attempts >= 5 && pct >= 80, attempts: m.attempts };
}

const MODULE_TOOLS: Partial<Record<ModuleId, ToolId[]>> = {
  inventory: ['inventory'],
  ppe: ['depreciation'],
  receivables: ['ecl'],
  leases: ['lease'],
  cvp: ['cvp'],
};

type View =
  | { t: 'home' }
  | { t: 'module'; id: ModuleId; tab: 'learn' | 'practice' | 'tools' }
  | { t: 'exam' }
  | { t: 'tools' };

const card =
  'rounded-[20px] border border-[#E3E8F0] bg-white p-4 dark:border-[#1E325C] dark:bg-[#0A1630] sm:p-6';

/* ------------------------------------------------------------------ */
/* المكوّن الرئيسي                                                      */
/* ------------------------------------------------------------------ */
export function IfrsLabClient() {
  const { progress, update, reset } = useProgress();
  const [view, setView] = useState<View>({ t: 'home' });
  const topRef = useRef<HTMLDivElement>(null);

  const go = useCallback((v: View) => {
    setView(v);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const masteredCount = MODULES.filter((m) => mastery(progress, m.id).mastered).length;

  return (
    <div ref={topRef} className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 pb-28 pt-20 sm:px-6 sm:pt-24 lg:px-8 lg:pb-12">
      <header className="mb-6 space-y-3">
        <Badge variant="default">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          متوافق مع IFRS / IAS
        </Badge>
        <h1 className="text-2xl font-extrabold leading-tight text-[#0A1630] dark:text-[#FAFBFC] sm:text-4xl">
          مختبر المحاسبة الدولية
        </h1>
        <p className="max-w-3xl text-sm leading-8 text-[#475569] dark:text-[#CBD5E1] sm:text-base">
          تدرّب على المحاسبة من القيد الأول حتى القوائم المالية والتدفقات النقدية، وفق معايير التقرير المالي الدولية.
          تمارين لا تنتهي بأرقام جديدة كل مرة، وتصحيح فوري يشرح الخطأ.
        </p>
      </header>

      <div className="lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
        <aside className="hidden lg:block">
          <nav aria-label="وحدات المختبر" className="sticky top-28 space-y-1">
            <SideLink active={view.t === 'home'} onClick={() => go({ t: 'home' })} label="الرئيسية" />
            {MODULES.map((m) => {
              const ms = mastery(progress, m.id);
              return (
                <SideLink
                  key={m.id}
                  active={view.t === 'module' && view.id === m.id}
                  onClick={() => go({ t: 'module', id: m.id, tab: 'learn' })}
                  label={`${m.order}. ${m.titleAr}`}
                  hint={ms.pct === null ? undefined : `${ms.pct}%`}
                  done={ms.mastered}
                />
              );
            })}
            <SideLink active={view.t === 'tools'} onClick={() => go({ t: 'tools' })} label="الحاسبات والأدوات" />
            <SideLink active={view.t === 'exam'} onClick={() => go({ t: 'exam' })} label="الاختبار الشامل" />
          </nav>
        </aside>

        <main className="min-w-0">
          {view.t === 'home' && (
            <HomeView progress={progress} masteredCount={masteredCount} go={go} onReset={reset} />
          )}
          {view.t === 'module' && (
            <ModuleView
              key={view.id}
              id={view.id}
              tab={view.tab}
              progress={progress}
              go={go}
              onResult={(correct) =>
                update((p) => {
                  const cur = p.modules[view.id] ?? { attempts: 0, correct: 0 };
                  return {
                    ...p,
                    modules: {
                      ...p.modules,
                      [view.id]: { attempts: cur.attempts + 1, correct: cur.correct + (correct ? 1 : 0) },
                    },
                  };
                })
              }
            />
          )}
          {view.t === 'tools' && (
            <section className={card}>
              <BackButton onClick={() => go({ t: 'home' })} />
              <h2 className="mb-4 text-xl font-bold">الحاسبات والأدوات</h2>
              <p className="mb-4 text-sm leading-7 text-[#475569] dark:text-[#CBD5E1]">
                أدوات تحسب على جهازك مباشرة. جرّب أرقامك لترى كيف تتغير النتائج.
              </p>
              <ToolsPanel />
            </section>
          )}
          {view.t === 'exam' && (
            <ExamView
              onBack={() => go({ t: 'home' })}
              best={progress.exam?.best ?? null}
              onFinish={(score) =>
                update((p) => ({
                  ...p,
                  exam: { best: Math.max(p.exam?.best ?? 0, score), attempts: (p.exam?.attempts ?? 0) + 1 },
                }))
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}

function SideLink({
  label,
  active,
  onClick,
  hint,
  done,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  hint?: string;
  done?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[12px] px-3 text-start text-sm transition-colors',
        active
          ? 'bg-[#2F6BFF]/10 font-bold text-[#2F6BFF]'
          : 'text-[#0A1630] hover:bg-[#F1F4F9] dark:text-[#FAFBFC] dark:hover:bg-[#0A1630]'
      )}
    >
      <span className="leading-6">{label}</span>
      {done ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-label="متقن" />
      ) : (
        hint && <span className="font-tabular shrink-0 text-xs text-[#526077] dark:text-[#94A3B8]">{hint}</span>
      )}
    </button>
  );
}

function BackButton({ onClick, label = 'كل الوحدات' }: { onClick: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-4 inline-flex min-h-[44px] items-center gap-2 rounded-full px-2 text-sm font-semibold text-[#2F6BFF] hover:bg-[#2F6BFF]/10"
    >
      <ArrowRight className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* الصفحة الرئيسية                                                      */
/* ------------------------------------------------------------------ */
function HomeView({
  progress,
  masteredCount,
  go,
  onReset,
}: {
  progress: Progress;
  masteredCount: number;
  go: (v: View) => void;
  onReset: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Stat icon={<GraduationCap className="h-5 w-5" aria-hidden />} label="وحدات متقنة" value={`${masteredCount} من ${MODULES.length}`} />
        <Stat
          icon={<Trophy className="h-5 w-5" aria-hidden />}
          label="أفضل نتيجة في الاختبار"
          value={progress.exam ? `${progress.exam.best}%` : '—'}
        />
        <Stat
          icon={<ClipboardCheck className="h-5 w-5" aria-hidden />}
          label="تمارين محلولة"
          value={String(Object.values(progress.modules).reduce((s, m) => s + (m?.attempts ?? 0), 0))}
        />
      </div>

      <div className="rounded-[16px] border border-[#2F6BFF]/25 bg-[#2F6BFF]/5 p-4 text-sm leading-7 text-[#0A1630] dark:text-[#FAFBFC]">
        <p className="font-bold">خصوصيتك:</p>
        <p>
          توليد التمارين والتصحيح والحاسبات تتم كلها على جهازك. لا تُرسل إجاباتك لأي خادم، ويُحفظ تقدمك في متصفحك فقط.
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {MODULES.map((m) => {
          const ms = mastery(progress, m.id);
          return (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => go({ t: 'module', id: m.id, tab: 'learn' })}
                className="group flex h-full w-full flex-col gap-3 rounded-[20px] border border-[#E3E8F0] bg-white p-4 text-start transition-all hover:-translate-y-0.5 hover:border-[#2F6BFF]/60 dark:border-[#1E325C] dark:bg-[#0A1630]"
              >
                <div className="flex items-start gap-3">
                  <span className="font-tabular flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#2F6BFF]/10 text-sm font-bold text-[#2F6BFF]">
                    {m.order}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold leading-6 text-[#0A1630] dark:text-[#FAFBFC]">{m.titleAr}</h3>
                    <p className="text-xs text-[#526077] dark:text-[#94A3B8]" dir="ltr">
                      {m.titleEn}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {m.standards.slice(0, 3).map((s) => (
                    <Badge key={s.code} variant="neutral">
                      {s.code}
                    </Badge>
                  ))}
                </div>
                <div className="mt-auto space-y-1">
                  <div className="h-1.5 overflow-hidden rounded-full bg-[#E3E8F0] dark:bg-[#1E325C]">
                    <div
                      className={cn('h-full rounded-full', ms.mastered ? 'bg-emerald-500' : 'bg-[#2F6BFF]')}
                      style={{ width: `${ms.pct ?? 0}%` }}
                    />
                  </div>
                  <p className="text-xs text-[#526077] dark:text-[#94A3B8]">
                    {ms.pct === null ? 'لم تبدأ بعد' : `${ms.attempts} محاولة · دقة ${ms.pct}%${ms.mastered ? ' · متقن' : ''}`}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="grid gap-3 sm:grid-cols-2">
        <button type="button" onClick={() => go({ t: 'exam' })} className={cn(card, 'text-start hover:border-[#2F6BFF]/60')}>
          <Timer className="mb-2 h-6 w-6 text-[#2F6BFF]" aria-hidden />
          <h3 className="font-bold">الاختبار الشامل</h3>
          <p className="mt-1 text-sm leading-7 text-[#475569] dark:text-[#CBD5E1]">
            15 سؤالاً من كل الوحدات خلال 30 دقيقة. درجة النجاح 60%.
          </p>
        </button>
        <button type="button" onClick={() => go({ t: 'tools' })} className={cn(card, 'text-start hover:border-[#2F6BFF]/60')}>
          <Calculator className="mb-2 h-6 w-6 text-[#2F6BFF]" aria-hidden />
          <h3 className="font-bold">الحاسبات والأدوات</h3>
          <p className="mt-1 text-sm leading-7 text-[#475569] dark:text-[#CBD5E1]">
            إهلاك، مخزون، إيجار، خسائر ائتمانية، ونقطة تعادل.
          </p>
        </button>
      </div>

      <p className="text-xs leading-6 text-[#526077] dark:text-[#94A3B8]">{IFRS_DISCLAIMER}</p>

      <button
        type="button"
        onClick={() => {
          if (window.confirm('سيُمسح تقدمك المحفوظ على هذا الجهاز. هل أنت متأكد؟')) onReset();
        }}
        className="text-xs text-[#526077] underline dark:text-[#94A3B8]"
      >
        مسح التقدم المحفوظ
      </button>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex flex-col items-start gap-1 rounded-[16px] border border-[#E3E8F0] bg-white p-3 dark:border-[#1E325C] dark:bg-[#0A1630] sm:flex-row sm:items-center sm:gap-3 sm:p-4">
      <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#2F6BFF]/10 text-[#2F6BFF] sm:flex">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] leading-5 text-[#526077] dark:text-[#94A3B8] sm:text-xs">{label}</p>
        <p className="font-tabular text-base font-bold text-[#0A1630] dark:text-[#FAFBFC] sm:text-lg">{value}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* عرض الوحدة (شرح / تدريب / أدوات)                                     */
/* ------------------------------------------------------------------ */
function ModuleView({
  id,
  tab,
  progress,
  go,
  onResult,
}: {
  id: ModuleId;
  tab: 'learn' | 'practice' | 'tools';
  progress: Progress;
  go: (v: View) => void;
  onResult: (correct: boolean) => void;
}) {
  const mod = getModule(id);
  const tools = MODULE_TOOLS[id];
  const tabs: { id: 'learn' | 'practice' | 'tools'; label: string }[] = [
    { id: 'learn', label: 'الشرح' },
    { id: 'practice', label: 'تدريب' },
    ...(tools ? [{ id: 'tools' as const, label: 'حاسبة' }] : []),
  ];
  const idx = MODULES.findIndex((m) => m.id === id);
  const prev = MODULES[idx - 1];
  const next = MODULES[idx + 1];
  const ms = mastery(progress, id);

  return (
    <section className="space-y-4">
      <div className={card}>
        <BackButton onClick={() => go({ t: 'home' })} />
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#2F6BFF]">الوحدة {mod.order}</p>
            <h2 className="text-xl font-extrabold leading-8 text-[#0A1630] dark:text-[#FAFBFC] sm:text-2xl">{mod.titleAr}</h2>
            <p className="text-xs text-[#526077] dark:text-[#94A3B8]" dir="ltr">
              {mod.titleEn}
            </p>
          </div>
          {ms.pct !== null && (
            <Badge variant={ms.mastered ? 'success' : 'neutral'}>
              دقة {ms.pct}% · {ms.attempts} محاولة
            </Badge>
          )}
        </div>

        <div role="tablist" className="mt-4 flex gap-2 overflow-x-auto no-scrollbar">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => go({ t: 'module', id, tab: t.id })}
              className={cn(
                'min-h-[44px] shrink-0 rounded-full border px-5 text-sm transition-colors',
                tab === t.id
                  ? 'border-[#2F6BFF] bg-[#2F6BFF] font-semibold text-white'
                  : 'border-[#E3E8F0] text-[#0A1630] hover:border-[#2F6BFF]/60 dark:border-[#1E325C] dark:text-[#FAFBFC]'
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className={card}>
        {tab === 'learn' && <LessonView id={id} onPractice={() => go({ t: 'module', id, tab: 'practice' })} />}
        {tab === 'practice' && <PracticeView moduleId={id} onResult={onResult} />}
        {tab === 'tools' && tools && <ToolsPanel only={tools} />}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
        {prev ? (
          <Button
            variant="secondary"
            size="sm"
            className="h-auto w-full whitespace-normal py-2 sm:w-auto"
            onClick={() => go({ t: 'module', id: prev.id, tab: 'learn' })}
          >
            السابق: {prev.titleAr}
          </Button>
        ) : (
          <span />
        )}
        {next && (
          <Button
            variant="secondary"
            size="sm"
            className="h-auto w-full whitespace-normal py-2 sm:w-auto"
            onClick={() => go({ t: 'module', id: next.id, tab: 'learn' })}
          >
            التالي: {next.titleAr}
          </Button>
        )}
      </div>
    </section>
  );
}

function LessonView({ id, onPractice }: { id: ModuleId; onPractice: () => void }) {
  const mod = getModule(id);
  return (
    <div className="space-y-5">
      <p className="text-base leading-8 text-[#0A1630] dark:text-[#FAFBFC]">{mod.summary}</p>

      <div className="flex flex-wrap gap-2">
        {mod.standards.map((s) => (
          <span
            key={s.code}
            className="rounded-[12px] border border-[#2F6BFF]/25 bg-[#2F6BFF]/5 px-3 py-1.5 text-xs leading-5"
          >
            <b dir="ltr">{s.code}</b> — {s.title}
          </span>
        ))}
      </div>

      <div>
        <h3 className="mb-2 text-base font-bold">أهم النقاط</h3>
        <ul className="list-disc space-y-2 pe-1 ps-5 text-sm leading-7 text-[#0A1630] dark:text-[#FAFBFC]">
          {mod.keyPoints.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-2 text-base font-bold">القوانين</h3>
        <ul className="space-y-2">
          {mod.formulas.map((f) => (
            <li
              key={f}
              dir="auto"
              className="rounded-[12px] border border-[#E3E8F0] bg-[#F1F4F9] px-3 py-2 text-sm leading-7 dark:border-[#1E325C] dark:bg-[#070D1F]"
            >
              {f}
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-[16px] border border-[#E3E8F0] p-4 dark:border-[#1E325C]">
        <h3 className="mb-2 flex items-center gap-2 text-base font-bold">
          <BookOpen className="h-4 w-4 text-[#2F6BFF]" aria-hidden />
          مثال: {mod.example.title}
        </h3>
        <ol className="list-decimal space-y-1.5 pe-1 ps-5 text-sm leading-7">
          {mod.example.lines.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ol>
      </div>

      {mod.note && (
        <p className="rounded-[12px] border border-amber-500/30 bg-amber-500/10 p-3 text-sm leading-7">{mod.note}</p>
      )}

      <Button onClick={onPractice} size="lg" className="w-full sm:w-auto">
        ابدأ التدريب على هذه الوحدة
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* التدريب                                                              */
/* ------------------------------------------------------------------ */
function PracticeView({ moduleId, onResult }: { moduleId: ModuleId; onResult: (correct: boolean) => void }) {
  const [seed, setSeed] = useState(1);
  const [difficulty, setDifficulty] = useState<1 | 2 | 3>(1);
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [streak, setStreak] = useState(0);
  const exercise = useMemo(() => generateExercise(moduleId, seed, difficulty), [moduleId, seed, difficulty]);
  const answerRef = useRef<StudentAnswer>(blankAnswer(exercise));
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (result) resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [result]);

  const newExercise = (nextDifficulty?: 1 | 2 | 3) => {
    if (nextDifficulty) setDifficulty(nextDifficulty);
    setSeed(Math.floor(Math.random() * 1_000_000) + 1);
    setRound((r) => r + 1);
    setResult(null);
  };

  const check = () => {
    if (result) return;
    const res = gradeAnswer(exercise, answerRef.current);
    setResult(res);
    onResult(res.correct);
    setStreak((s) => (res.correct ? s + 1 : 0));
    triggerHaptic(res.correct ? 'success' : 'error');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="مستوى الصعوبة" className="flex gap-2">
          {([1, 2, 3] as const).map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={difficulty === d}
              onClick={() => newExercise(d)}
              className={cn(
                'min-h-[44px] rounded-full border px-4 text-sm',
                difficulty === d
                  ? 'border-[#2F6BFF] bg-[#2F6BFF]/10 font-semibold'
                  : 'border-[#E3E8F0] dark:border-[#1E325C]'
              )}
            >
              {d === 1 ? 'مبتدئ' : d === 2 ? 'متوسط' : 'متقدم'}
            </button>
          ))}
        </div>
        {streak >= 2 && <Badge variant="success">{streak} إجابات صحيحة متتالية</Badge>}
      </div>

      <ExercisePanel
        key={`${exercise.id}-${difficulty}-${round}`}
        exercise={exercise}
        result={result}
        onChange={(a) => {
          answerRef.current = a;
        }}
      />

      <div ref={resultRef} className="flex flex-col gap-2 sm:flex-row">
        {!result ? (
          <>
            <Button size="lg" onClick={check} className="w-full sm:w-auto">
              تحقق من الإجابة
            </Button>
            <Button size="lg" variant="secondary" onClick={() => newExercise()} className="w-full sm:w-auto">
              <RotateCcw className="h-4 w-4" aria-hidden />
              تخطّ إلى تمرين آخر
            </Button>
          </>
        ) : (
          <Button size="lg" onClick={() => newExercise()} className="w-full sm:w-auto">
            <RotateCcw className="h-4 w-4" aria-hidden />
            تمرين جديد بأرقام جديدة
          </Button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* الاختبار الشامل                                                      */
/* ------------------------------------------------------------------ */
const EXAM_SECONDS = 30 * 60;
const PASS_PCT = 60;

function formatTime(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function ExamView({ onBack, best, onFinish }: { onBack: () => void; best: number | null; onFinish: (score: number) => void }) {
  const [phase, setPhase] = useState<'intro' | 'running' | 'done'>('intro');
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, StudentAnswer>>({});
  const [remaining, setRemaining] = useState(EXAM_SECONDS);
  const [results, setResults] = useState<GradeResult[]>([]);
  const endAtRef = useRef(0);
  const finishedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const finish = useCallback(
    (list: Exercise[]) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const res = list.map((ex) => gradeAnswer(ex, answersRef.current[ex.id] ?? blankAnswer(ex)));
      setResults(res);
      setPhase('done');
      const score = Math.round((res.reduce((s, r) => s + r.score, 0) / res.length) * 100);
      onFinish(score);
    },
    [onFinish]
  );

  useEffect(() => {
    if (phase !== 'running') return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) finish(exercises);
    };
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [phase, exercises, finish]);

  const start = () => {
    const list = generateExam(Math.floor(Math.random() * 1_000_000) + 1);
    setExercises(list);
    setAnswers({});
    setIdx(0);
    setResults([]);
    finishedRef.current = false;
    endAtRef.current = Date.now() + EXAM_SECONDS * 1000;
    setRemaining(EXAM_SECONDS);
    setPhase('running');
  };

  if (phase === 'intro') {
    return (
      <section className={card}>
        <BackButton onClick={onBack} label="الرئيسية" />
        <h2 className="mb-2 text-xl font-bold">الاختبار الشامل</h2>
        <ul className="mb-4 list-disc space-y-1 pe-1 ps-5 text-sm leading-7">
          <li>15 تمريناً من جميع الوحدات (قيود، تسويات، مخزون، إيجار، قوائم، نسب…).</li>
          <li>المدة 30 دقيقة، ويمكنك التنقل بين الأسئلة وتعديل إجاباتك قبل التسليم.</li>
          <li>درجة النجاح {PASS_PCT}%. النتيجة تظهر بعد التسليم مع شرح كل سؤال.</li>
          <li>يُحتسب الجواب الجزئي (مثلاً 3 من 4 حقول صحيحة).</li>
        </ul>
        {best !== null && <p className="mb-4 text-sm">أفضل نتيجة سابقة لك: <b className="font-tabular">{best}%</b></p>}
        <Button size="lg" onClick={start} className="w-full sm:w-auto">
          ابدأ الاختبار
        </Button>
      </section>
    );
  }

  if (phase === 'done') {
    const score = Math.round((results.reduce((s, r) => s + r.score, 0) / results.length) * 100);
    const passed = score >= PASS_PCT;
    return (
      <section className="space-y-4">
        <div className={card}>
          <Trophy className={cn('mb-2 h-8 w-8', passed ? 'text-emerald-600' : 'text-amber-600')} aria-hidden />
          <h2 className="text-2xl font-extrabold">
            نتيجتك <span className="font-tabular">{score}%</span> — {passed ? 'ناجح' : 'لم تصل لدرجة النجاح بعد'}
          </h2>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#CBD5E1]">
            {passed ? 'أحسنت! راجع الأسئلة الخاطئة لتثبيت المعلومة.' : 'راجع الشرح في الوحدات الضعيفة ثم أعد المحاولة بأرقام جديدة.'}
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button size="lg" onClick={start}>
              <RotateCcw className="h-4 w-4" aria-hidden />
              اختبار جديد
            </Button>
            <Button size="lg" variant="secondary" onClick={onBack}>
              الرئيسية
            </Button>
          </div>
        </div>

        <div className={card}>
          <h3 className="mb-3 font-bold">مراجعة الأسئلة</h3>
          <ul className="space-y-2">
            {exercises.map((ex, i) => (
              <li key={ex.id}>
                <details className="rounded-[12px] border border-[#E3E8F0] dark:border-[#1E325C]">
                  <summary className="flex min-h-[48px] cursor-pointer items-center gap-2 px-3 text-sm font-semibold">
                    {results[i].correct ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-label="صحيح" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-red-600" aria-label="خاطئ أو ناقص" />
                    )}
                    <span>
                      {i + 1}. {getModule(ex.moduleId).titleAr}
                    </span>
                    <span className="font-tabular ms-auto text-xs text-[#526077] dark:text-[#94A3B8]">
                      {Math.round(results[i].score * 100)}%
                    </span>
                  </summary>
                  <div className="border-t border-[#E3E8F0] p-3 dark:border-[#1E325C]">
                    <ExercisePanel exercise={ex} initialAnswer={answers[ex.id]} result={results[i]} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </div>
      </section>
    );
  }

  const ex = exercises[idx];
  const answered = exercises.filter((e) => answers[e.id] && hasContent(answers[e.id])).length;

  return (
    <section className="space-y-4">
      <div className="sticky top-20 z-10 flex items-center justify-between gap-3 rounded-[16px] border border-[#E3E8F0] bg-white/95 p-3 backdrop-blur dark:border-[#1E325C] dark:bg-[#0A1630]/95">
        <p className="text-sm font-semibold">
          سؤال <span className="font-tabular">{idx + 1}</span> من {exercises.length}
          <span className="ms-2 text-xs font-normal text-[#526077] dark:text-[#94A3B8]">
            (أُجيب {answered})
          </span>
        </p>
        <p
          className={cn('font-tabular flex items-center gap-1.5 text-sm font-bold', remaining < 300 && 'text-red-600')}
          aria-label="الوقت المتبقي"
        >
          <Timer className="h-4 w-4" aria-hidden />
          {formatTime(remaining)}
        </p>
      </div>

      <div className={card}>
        <p className="mb-3 text-xs font-semibold text-[#2F6BFF]">{getModule(ex.moduleId).titleAr}</p>
        <ExercisePanel
          key={ex.id}
          exercise={ex}
          initialAnswer={answers[ex.id]}
          showExplanation={false}
          onChange={(a) => setAnswers((prev) => (prev[ex.id] === a ? prev : { ...prev, [ex.id]: a }))}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
          السابق
        </Button>
        <div className="no-scrollbar order-last flex w-full justify-center gap-1.5 overflow-x-auto py-1 sm:order-none sm:w-auto">
          {exercises.map((e, i) => (
            <button
              key={e.id}
              type="button"
              aria-label={`الانتقال إلى السؤال ${i + 1}`}
              aria-current={i === idx}
              onClick={() => setIdx(i)}
              className={cn(
                'h-3 w-3 shrink-0 rounded-full border',
                i === idx ? 'border-[#2F6BFF] bg-[#2F6BFF]' : answers[e.id] && hasContent(answers[e.id]) ? 'border-emerald-500 bg-emerald-500' : 'border-[#CBD5E1] bg-transparent'
              )}
            />
          ))}
        </div>
        {idx < exercises.length - 1 ? (
          <Button onClick={() => setIdx(idx + 1)}>التالي</Button>
        ) : (
          <Button
            variant="success"
            onClick={() => {
              if (answered < exercises.length && !window.confirm(`أجبت عن ${answered} من ${exercises.length} فقط. هل تريد التسليم الآن؟`)) return;
              finish(exercises);
            }}
          >
            تسليم الاختبار
          </Button>
        )}
      </div>
    </section>
  );
}

function hasContent(a: StudentAnswer): boolean {
  switch (a.kind) {
    case 'classify':
      return a.values.some((v) => v !== '');
    case 'journal':
      return a.lines.some((l) => l.account && (l.debit || l.credit));
    case 'numeric':
      return Object.values(a.values).some((v) => v.trim() !== '');
    case 'mcq':
      return a.index !== null;
  }
}
