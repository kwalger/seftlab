'use client';

import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Lock, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  STAGE_KEYS,
  countDone,
  courseXp,
  firstTryRate,
  stageDone,
  useAcc1Store,
  type StageId,
} from '@/lib/labs/acc1/store';
import { ACC1_RESULT_ID, saveAcc1Result, type SaveOutcome } from '@/lib/labs/acc1/sync';
import { useAppStore } from '@/store/use-app-store';
import { AchievementCardDialog } from '@/components/achievements/achievement-card-dialog';
import { NatureDrill, NatureRules } from './stage-nature';
import { EquationStage } from './stage-equation';
import { CycleStage } from './stage-cycle';
import { CompoundStage } from './stage-compound';
import { Panel, PrimaryButton } from './ui';

const STAGES: { id: StageId; titleAr: string; tagAr: string; sourceAr: string; descAr: string }[] = [
  {
    id: 1,
    titleAr: 'طبيعة الحسابات والقيد المزدوج',
    tagAr: 'التأسيس',
    sourceAr: 'طبيعة الحسابات',
    descAr: 'القاعدة الذهبية، وتدريب على مجموعة كل حساب وطرف زيادته ونقصانه.',
  },
  {
    id: 2,
    titleAr: 'تحليل العملية المالية ومعادلة الميزانية',
    tagAr: 'الفصل الثاني',
    sourceAr: 'أمثلة الفصل الثاني',
    descAr: '3 تطبيقات: الرواد، تكنولوجيا الواقع، الاستشارات الهندسية. جدول المعادلة والقوائم الثلاث.',
  },
  {
    id: 3,
    titleAr: 'الدورة المحاسبية الكاملة',
    tagAr: 'المشروع الرئيسي',
    sourceAr: 'سؤال محاسبة 1',
    descAr: 'منشأة الأفق: 10 عمليات عبر 8 خطوات، من التحليل لقائمة المركز المالي.',
  },
  {
    id: 4,
    titleAr: 'القيود المركبة',
    tagAr: 'الفصل الثالث',
    sourceAr: 'حل أسئلة الفصل الثالث',
    descAr: 'من مذكورين / إلى مذكورين، الترحيل بحرف T، وميزان المراجعة بالأرصدة.',
  },
];

const subscribeHydration = (cb: () => void) => useAcc1Store.persist.onFinishHydration(cb);
const getHydrated = () => useAcc1Store.persist.hasHydrated();
const getServerHydrated = () => false;

export function Acc1Course() {
  const hydrated = useSyncExternalStore(subscribeHydration, getHydrated, getServerHydrated);
  const items = useAcc1Store((s) => s.items);
  const completedAt = useAcc1Store((s) => s.completedAt);
  const savedToProfile = useAcc1Store((s) => s.savedToProfile);
  const xpAwarded = useAcc1Store((s) => s.xpAwarded);
  const awardLabXp = useAppStore((s) => s.awardLabXp);
  const [active, setActive] = useState<StageId | 'result' | null>(null);
  const [saveOutcome, setSaveOutcome] = useState<SaveOutcome | null>(null);
  const saving = useRef(false);

  // all stages are open: students can start from any chapter
  const unlocked = (_id: StageId) => true;
  const allDone = ([1, 2, 3, 4] as StageId[]).every((s) => stageDone(items, s));
  const rate = firstTryRate(items);

  // first completion: award XP once, then send only the final result to the profile
  useEffect(() => {
    if (!hydrated || !allDone) return;
    const st = useAcc1Store.getState();
    if (!st.completedAt) {
      const xp = courseXp(firstTryRate(st.items).pct);
      st.markCompleted(xp);
      awardLabXp('accounting', xp, 'أكمل مختبر محاسبة 1: من طبيعة الحسابات حتى القوائم المالية');
    }
    const fresh = useAcc1Store.getState();
    if (fresh.savedToProfile || saving.current) return;
    saving.current = true;
    saveAcc1Result({ percent: firstTryRate(fresh.items).pct, xp: fresh.xpAwarded }).then((o) => {
      saving.current = false;
      if (o === 'saved' || o === 'already_saved') useAcc1Store.getState().markSaved();
      setSaveOutcome(o);
    });
  }, [hydrated, allDone, awardLabXp]);

  if (!hydrated) {
    return <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-[#64748B]">جاري تحميل تقدّمك…</div>;
  }

  const open = (id: StageId | 'result') => {
    setActive(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (active !== null && active !== 'result' && unlocked(active)) {
    const s = STAGES[active - 1];
    return (
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-6 sm:px-6">
        <button
          type="button"
          onClick={() => setActive(null)}
          className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#475569] hover:text-[#2F6BFF] dark:text-[#CBD5E1]"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
          كل المراحل
        </button>
        <div className="mb-4 mt-2">
          <p className="text-xs font-bold text-[#2F6BFF]">
            المرحلة {s.id} · {s.tagAr}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#0A1630] dark:text-white">{s.titleAr}</h2>
        </div>
        {active === 1 && (
          <div className="grid gap-4 xl:grid-cols-2">
            <NatureRules />
            <NatureDrill onFinished={() => open(2)} />
          </div>
        )}
        {active === 2 && <EquationStage />}
        {active === 3 && <CycleStage />}
        {active === 4 && <CompoundStage />}
        {active !== 4 && stageDone(items, active) && (
          <div className="mt-6 flex justify-center">
            <PrimaryButton onClick={() => open((active + 1) as StageId)}>على المرحلة {active + 1}</PrimaryButton>
          </div>
        )}
        {active === 4 && allDone && (
          <div className="mt-6 flex justify-center">
            <PrimaryButton onClick={() => open('result')}>
              <Trophy className="h-4 w-4" aria-hidden="true" />
              شوف نتيجتك
            </PrimaryButton>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6">
      <p className="inline-flex rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-xs font-bold text-[#2F6BFF]">مختبر المحاسبة · محاسبة 1</p>
      <h1 className="mt-3 text-3xl font-extrabold leading-tight text-[#0A1630] sm:text-4xl dark:text-white">
        تعلّم محاسبة 1 من الصفر، خطوة بخطوة
      </h1>
      <p className="mt-2 max-w-3xl text-sm leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">
        نفس أمثلة وأسئلة ملخصات مدرّس المادة، بس تفاعلية: بتحل، وبتعرف فوراً وين غلطت وليش، مع القاعدة من الملف. كل المراحل مفتوحة،
        ابدأ من وين ما بدك، وتقدّمك محفوظ على جهازك.
      </p>

      {(allDone || active === 'result') && completedAt && (
        <ResultCard pct={rate.pct} xp={xpAwarded} completedAt={completedAt} saveOutcome={saveOutcome} saved={savedToProfile} />
      )}

      <ol className="mt-6 grid gap-3 sm:grid-cols-2">
        {STAGES.map((s) => {
          const keys = STAGE_KEYS[s.id];
          const done = countDone(items, keys);
          const isOpen = unlocked(s.id);
          const complete = done === keys.length;
          return (
            <li key={s.id}>
              <button
                type="button"
                disabled={!isOpen}
                onClick={() => open(s.id)}
                className={cn(
                  'flex h-full w-full flex-col rounded-[20px] border p-4 text-start transition-colors sm:p-5',
                  isOpen
                    ? 'border-[#E2E8F0] bg-white hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630]'
                    : 'border-dashed border-[#CBD5E1] bg-[#F8FAFC] opacity-70 dark:border-[#334155] dark:bg-[#070D1F]'
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-full text-sm font-extrabold',
                      complete ? 'bg-[#059669] text-white' : isOpen ? 'bg-[#2F6BFF] text-white' : 'bg-[#E2E8F0] text-[#64748B] dark:bg-[#1E325C]'
                    )}
                  >
                    {complete ? <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> : !isOpen ? <Lock className="h-4 w-4" aria-hidden="true" /> : s.id}
                  </span>
                  <span className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[11px] font-bold text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]">
                    {s.tagAr}
                  </span>
                </span>
                <span className="mt-3 text-lg font-bold text-[#0A1630] dark:text-white">{s.titleAr}</span>
                <span className="mt-1 text-xs leading-relaxed text-[#526077] dark:text-[#94A3B8]">{s.descAr}</span>
                <span className="mt-3 text-[11px] text-[#64748B] dark:text-[#94A3B8]">المصدر: ملف «{s.sourceAr}»</span>
                <span className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9] dark:bg-[#0F1E3E]">
                  <span
                    className={cn('block h-full rounded-full', complete ? 'bg-[#059669]' : 'bg-[#2F6BFF]')}
                    style={{ width: `${Math.round((done / keys.length) * 100)}%` }}
                  />
                </span>
                <span className="mt-1.5 text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                  {!isOpen ? `بتفتح بعد المرحلة ${s.id - 1}` : complete ? 'مكتملة' : done ? `${done} من ${keys.length}` : 'ابدأ'}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <Panel className="mt-6">
        <h2 className="text-sm font-bold text-[#0A1630] dark:text-white">كيف بتنحسب النتيجة؟</h2>
        <p className="mt-1 text-xs leading-[1.9] text-[#526077] dark:text-[#94A3B8]">
          كل سؤال بتحله صح من أول محاولة بيرفع دقتك. الغلط مش مشكلة: بيطلعلك شرح من الملف، وبعد 3 محاولات بتقدر تشوف الحل. لما
          تخلّص المراحل الأربع، بتنضاف نقاط الخبرة لبروفايلك ولترتيبك بقائمة المتصدرين، وبتاخد بطاقة إنجاز.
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
          <p className="text-sm font-bold text-[#047857] dark:text-[#34D399]">خلّصت مختبر محاسبة 1 كامل</p>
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
          achievementId: `accounting-cycle:${ACC1_RESULT_ID}`,
          labId: 'accounting',
          labTitleAr: 'مختبر المحاسبة · محاسبة 1',
          achievementAr: 'أكمل محاسبة 1: من طبيعة الحسابات حتى القوائم المالية',
          scoreLabel: `${pct}%`,
          scoreCaptionAr: 'دقة من أول محاولة',
          xp,
          completedAt,
        }}
      />
    </Panel>
  );
}
