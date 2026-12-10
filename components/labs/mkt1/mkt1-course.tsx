'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowRight, Briefcase, CheckCircle2, Megaphone, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CASE_INTRO, MKT_STAGES, type MktStageId } from '@/lib/labs/mkt1/content';
import { checkPlan } from '@/lib/labs/mkt1/grading';
import {
  ALL_KEYS,
  PLAN_KEY,
  STAGE_KEYS,
  countDone,
  courseXp,
  firstTryRate,
  stageDone,
  useMkt1Store,
} from '@/lib/labs/mkt1/store';
import { MKT1_RESULT_ID, saveMkt1Result, type SaveOutcome } from '@/lib/labs/mkt1/sync';
import { useAppStore } from '@/store/use-app-store';
import { AchievementCardDialog } from '@/components/achievements/achievement-card-dialog';
import { Panel, PrimaryButton } from '@/components/labs/acc1/ui';
import { DataTable, Lessons, TaskCard } from './tasks';
import { PlanBuilder } from './plan-builder';

type View = MktStageId | 'plan' | null;

const subscribeHydration = (cb: () => void) => useMkt1Store.persist.onFinishHydration(cb);
const getHydrated = () => useMkt1Store.persist.hasHydrated();
const getServerHydrated = () => false;

export function Mkt1Course() {
  const hydrated = useSyncExternalStore(subscribeHydration, getHydrated, getServerHydrated);
  const items = useMkt1Store((s) => s.items);
  const completedAt = useMkt1Store((s) => s.completedAt);
  const savedToProfile = useMkt1Store((s) => s.savedToProfile);
  const xpAwarded = useMkt1Store((s) => s.xpAwarded);
  const awardLabXp = useAppStore((s) => s.awardLabXp);
  const [view, setView] = useState<View>(null);
  const [saveOutcome, setSaveOutcome] = useState<SaveOutcome | null>(null);
  const saving = useRef(false);

  const allDone = ALL_KEYS.every((k) => items[k]?.done);
  const rate = firstTryRate(items);

  useEffect(() => {
    if (!hydrated || !allDone) return;
    const st = useMkt1Store.getState();
    if (!st.completedAt) {
      const xp = courseXp(firstTryRate(st.items).pct);
      st.markCompleted(xp);
      awardLabXp('marketing', xp, 'أكمل مختبر التسويق: خطة تسويق كاملة مبنية على بيانات');
    }
    const fresh = useMkt1Store.getState();
    if (fresh.savedToProfile || saving.current) return;
    saving.current = true;
    const roas = checkPlan(fresh.plan).forecast.roas;
    saveMkt1Result({ percent: firstTryRate(fresh.items).pct, xp: fresh.xpAwarded, roas }).then((o) => {
      saving.current = false;
      if (o === 'saved' || o === 'already_saved') useMkt1Store.getState().markSaved();
      setSaveOutcome(o);
    });
  }, [hydrated, allDone, awardLabXp]);

  if (!hydrated) {
    return <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-[#64748B]">جاري تحميل تقدّمك…</div>;
  }

  const open = (v: View) => {
    setView(v);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const back = (
    <button
      type="button"
      onClick={() => open(null)}
      className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#475569] hover:text-[#2F6BFF] dark:text-[#CBD5E1]"
    >
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
      كل المراحل
    </button>
  );

  if (view === 'plan') {
    return (
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
        {back}
        <div className="mb-4 mt-2">
          <p className="text-xs font-bold text-[#2F6BFF]">المشروع النهائي</p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#0A1630] dark:text-white">خطة التسويق الشهرية لمحمصة حبّة</h2>
        </div>
        <PlanBuilder />
        {allDone && completedAt && (
          <ResultCard pct={rate.pct} xp={xpAwarded} completedAt={completedAt} saveOutcome={saveOutcome} saved={savedToProfile} />
        )}
      </div>
    );
  }

  if (view !== null) {
    const s = MKT_STAGES[view - 1];
    return (
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
        {back}
        <div className="mb-4 mt-2">
          <p className="text-xs font-bold text-[#2F6BFF]">
            المرحلة {s.id} · {s.tag}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#0A1630] dark:text-white">{s.title}</h2>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
            <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
            المهارة المطلوبة بسوق العمل: {s.skill}
          </p>
        </div>
        <Lessons lessons={s.lessons} />
        <div className="mt-4 space-y-4">
          {s.tasks.map((t, i) => (
            <TaskCard key={t.id} stage={s.id} task={t} index={i} />
          ))}
        </div>
        {stageDone(items, s.id) && (
          <div className="mt-6 flex justify-center">
            <PrimaryButton onClick={() => open(s.id < 5 ? ((s.id + 1) as MktStageId) : 'plan')}>
              {s.id < 5 ? `على المرحلة ${s.id + 1}` : 'على المشروع النهائي'}
            </PrimaryButton>
          </div>
        )}
      </div>
    );
  }

  const planDone = !!items[PLAN_KEY]?.done;
  const cards: { id: Exclude<View, null>; n: string; title: string; tag: string; desc: string; done: number; total: number }[] = [
    ...MKT_STAGES.map((s) => ({
      id: s.id,
      n: String(s.id),
      title: s.title,
      tag: s.tag,
      desc: s.desc,
      done: countDone(items, STAGE_KEYS[s.id]),
      total: STAGE_KEYS[s.id].length,
    })),
    {
      id: 'plan',
      n: '★',
      title: 'المشروع النهائي: خطة تسويق',
      tag: 'ملف أعمالك',
      desc: 'هدف SMART، شريحة، سعر، توزيع ميزانية 600 د.أ، ومؤشرات أداء، مع توقّع بيراجعه النظام.',
      done: planDone ? 1 : 0,
      total: 1,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-xs font-bold text-[#2F6BFF]">
        <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
        مختبر التسويق · مبادئ التسويق تطبيقياً
      </p>
      <h1 className="mt-3 text-3xl font-extrabold leading-tight text-[#0A1630] sm:text-4xl dark:text-white">
        اشتغل مسوّق حقيقي، مش بس تحفظ تعريفات
      </h1>
      <p className="mt-2 max-w-3xl text-sm leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">
        مبادئ التسويق كلها، من المفهوم والبيئة لحد التسعير وقياس الحملات، مطبّقة على مشروع واحد. بتحلّل، بتحسب، وبتاخد قرارات بالأرقام زي ما
        بتطلب الشركات، وبالآخر بتطلع بخطة تسويق كاملة بتحطها بملف أعمالك.
      </p>

      <Panel className="mt-5">
        <h2 className="text-sm font-extrabold text-[#0A1630] dark:text-white">الحالة: {CASE_INTRO.name}</h2>
        <p className="mt-1 text-[13px] leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">{CASE_INTRO.summary}</p>
        <DataTable rows={CASE_INTRO.facts} />
      </Panel>

      {allDone && completedAt && (
        <ResultCard pct={rate.pct} xp={xpAwarded} completedAt={completedAt} saveOutcome={saveOutcome} saved={savedToProfile} />
      )}

      <ol className="mt-6 grid gap-3 sm:grid-cols-2">
        {cards.map((c) => {
          const complete = c.done === c.total;
          return (
            <li key={String(c.id)}>
              <button
                type="button"
                onClick={() => open(c.id)}
                className="flex h-full w-full flex-col rounded-[20px] border border-[#E2E8F0] bg-white p-4 text-start transition-colors hover:border-[#2F6BFF] sm:p-5 dark:border-[#1E325C] dark:bg-[#0A1630]"
              >
                <span className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-full text-sm font-extrabold text-white',
                      complete ? 'bg-[#059669]' : 'bg-[#2F6BFF]'
                    )}
                  >
                    {complete ? <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> : c.n}
                  </span>
                  <span className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-bold text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]">
                    {c.tag}
                  </span>
                </span>
                <span className="mt-3 text-lg font-bold text-[#0A1630] dark:text-white">{c.title}</span>
                <span className="mt-1 text-xs leading-relaxed text-[#526077] dark:text-[#94A3B8]">{c.desc}</span>
                <span className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9] dark:bg-[#0F1E3E]">
                  <span
                    className={cn('block h-full rounded-full', complete ? 'bg-[#059669]' : 'bg-[#2F6BFF]')}
                    style={{ width: `${Math.round((c.done / c.total) * 100)}%` }}
                  />
                </span>
                <span className="mt-1.5 text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  {complete ? 'مكتملة' : c.done ? `${c.done} من ${c.total}` : 'ابدأ'}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <Panel className="mt-6">
        <h2 className="text-sm font-bold text-[#0A1630] dark:text-white">ليش هاد المختبر بيفرق معك بسوق العمل؟</h2>
        <p className="mt-1 text-xs leading-[1.9] text-[#526077] dark:text-[#94A3B8]">
          الشركات اليوم بتدوّر على مسوّق بيفهم الأرقام: بيحسب العائد على الإعلان، بيسعّر بربح، بيختار جمهوره بالبيانات، وبيحترم خصوصية
          الزبائن. لما تخلّص كل المراحل والمشروع النهائي، بتنضاف نقاط الخبرة لبروفايلك ولترتيبك بقائمة المتصدرين، وبيظهر إنجازك للشركات. وإذا
          بدك تجرّب حملات بنفسك، في كمان{' '}
          <Link href="/labs/marketing" className="font-bold text-[#2F6BFF] underline underline-offset-4">
            محاكي الحملات
          </Link>
          .
        </p>
      </Panel>
    </div>
  );
}

function ResultCard({
  pct,
  xp,
  completedAt,
  saveOutcome,
  saved,
}: {
  pct: number;
  xp: number;
  completedAt: string;
  saveOutcome: SaveOutcome | null;
  saved: boolean;
}) {
  const [cardOpen, setCardOpen] = useState(false);
  const verified = saved || saveOutcome === 'saved' || saveOutcome === 'already_saved';
  return (
    <Panel className="mt-6 border-[#10B981]/40 bg-[#F0FDF4] dark:bg-[#071F18]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-[#047857] dark:text-[#34D399]">خلّصت مختبر التسويق كامل</p>
          <p className="mt-1 text-xs text-[#065F46] dark:text-[#A7F3D0]">
            دقتك من أول محاولة <bdi className="font-tabular font-bold">{pct}%</bdi> · نقاط الخبرة{' '}
            <bdi className="font-tabular font-bold">+{xp}</bdi>
          </p>
          <p className="mt-1 text-[11px] text-[#065F46] dark:text-[#A7F3D0]">
            {verified && 'النتيجة انحفظت ببروفايلك وبتنحسب بقائمة المتصدرين.'}
            {saveOutcome === 'signed_out' && (
              <>
                سجّل دخول عشان نحفظ النتيجة ببروفايلك.{' '}
                <Link href="/login" className="font-bold underline">
                  تسجيل الدخول
                </Link>
              </>
            )}
            {saveOutcome === 'error' && 'ما قدرنا نحفظ هلّق، رح نحاول لما تفتح المختبر مرة ثانية.'}
          </p>
        </div>
        {verified && (
          <PrimaryButton onClick={() => setCardOpen(true)}>
            <Trophy className="h-4 w-4" aria-hidden="true" />
            بطاقة إنجازي
          </PrimaryButton>
        )}
      </div>
      <AchievementCardDialog
        open={cardOpen}
        onOpenChange={setCardOpen}
        achievement={{
          achievementId: `marketing-lab:${MKT1_RESULT_ID}`,
          labId: 'marketing',
          labTitleAr: 'مختبر التسويق',
          achievementAr: 'أكمل مختبر التسويق: خطة تسويق كاملة مبنية على بيانات',
          scoreLabel: `${pct}%`,
          scoreCaptionAr: 'دقة من أول محاولة',
          xp,
          completedAt,
        }}
      />
    </Panel>
  );
}
