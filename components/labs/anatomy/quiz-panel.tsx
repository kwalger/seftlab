'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Crosshair, History, ListChecks, Keyboard as KeyboardIcon, Play, RotateCcw, Tag, Trophy, XCircle } from 'lucide-react';
import { AchievementCardDialog } from '@/components/achievements/achievement-card-dialog';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/use-app-store';
import {
  QUIZ_MODES,
  ROUND_LENGTH,
  XP_PER_MASTERY,
  buildLabelBoard,
  buildReviewRound,
  buildRound,
  createRng,
  displayName,
  gradeAnswer,
  newlyMastered,
  quizPool,
  roundXp,
  type QuizAnswer,
  type QuizMode,
  type QuizQuestion,
} from '@/lib/labs/anatomy/quiz';
import { useAnatomyProgress } from '@/lib/labs/anatomy/store';
import { REVIEW_ROUND_LENGTH, reviewQueue } from '@/lib/labs/anatomy/review';
import { saveAnatomyMastery, type AnatomySaveOutcome } from '@/lib/labs/anatomy/sync';
import { ANATOMY_SYSTEMS, STRUCTURE_BY_ID } from '@/lib/labs/anatomy/structures';
import type { AnatomyStructure, AnatomySystemId } from '@/lib/labs/anatomy/types';
import type { PinSpec } from './viewer-types';
import { LabelBoard } from './label-board';

/** Quiz modes plus the XP-free spaced-repetition review. */
type PanelMode = QuizMode | 'review';
const PANEL_MODES: PanelMode[] = [...QUIZ_MODES, 'review'];

const MODE_INFO: Record<PanelMode, { ar: string; en: string; hintAr: string; hintEn: string; icon: typeof ListChecks }> = {
  'identify-mcq': {
    ar: 'تعرّف (اختيارات)',
    en: 'Identify (choices)',
    hintAr: 'نلوّن تركيباً على النموذج، واختر اسمه من أربعة خيارات.',
    hintEn: 'A structure is highlighted; pick its name from four options.',
    icon: ListChecks,
  },
  'identify-typed': {
    ar: 'تعرّف (كتابة)',
    en: 'Identify (typed)',
    hintAr: 'نلوّن تركيباً، واكتب اسمه بالعربية أو الإنجليزية أو اللاتينية.',
    hintEn: 'A structure is highlighted; type its name in Arabic, English or Latin.',
    icon: KeyboardIcon,
  },
  locate: {
    ar: 'حدّد المكان',
    en: 'Locate',
    hintAr: 'نعطيك اسم تركيب، واضغط عليه في النموذج.',
    hintEn: 'You get a name; click that structure on the model.',
    icon: Crosshair,
  },
  label: {
    ar: 'التسمية',
    en: 'Labeling',
    hintAr: 'نحط أرقاماً على خمسة تراكيب، وإنت بتضع كل اسم على رقمه (سحب، أو ضغط على الاسم ثم الرقم).',
    hintEn: 'Five structures get numbered pins; place each name on its pin (drag, or tap the name then the pin).',
    icon: Tag,
  },
  review: {
    ar: 'مراجعة الأخطاء',
    en: 'Review mistakes',
    hintAr: 'التراكيب اللي غلطت فيها بترجعلك على فترات متباعدة (اليوم، بعد يوم، 3 أيام، أسبوع…) لحد ما تثبت.',
    hintEn: 'Structures you missed come back at growing intervals (today, 1 day, 3 days, a week…) until they stick.',
    icon: History,
  },
};

const btn =
  'inline-flex h-10 items-center justify-center gap-1.5 rounded-[12px] px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40 disabled:opacity-50';

export interface QuizBridge {
  /** Highlight these meshes on the model (null clears) and optionally fly the camera to them. */
  highlight: (meshes: string[] | null, focus: boolean) => void;
  /** Fly the camera back to the whole-body view. */
  resetView: () => void;
  /** Show only this system with a clean view (no hiding, clipping or peeling). */
  prepareView: (system: AnatomySystemId) => void;
  /** Register the handler that receives clicks on the model while a Locate question is open. */
  setPickHandler: (fn: ((structureId: string | null) => void) | null) => void;
  /** Numbered label pins on the model (null removes them). */
  showPins: (pins: PinSpec[] | null) => void;
  /** Receives pin clicks and label drops on pins. */
  setPinHandler: (fn: ((n: number, droppedId: string | null) => void) | null) => void;
  /** Short prompt shown over the model, so the task stays visible next to it on small screens. */
  setPrompt: (text: string | null) => void;
}

type Phase =
  | { kind: 'setup' }
  | { kind: 'question'; index: number }
  | { kind: 'feedback'; index: number; answer: QuizAnswer }
  | { kind: 'done' }
  | { kind: 'board'; targets: AnatomyStructure[]; mastered: ReadonlySet<string>; nonce: number };

export function QuizPanel({
  structures,
  availableSystems,
  bridge,
}: {
  structures: AnatomyStructure[];
  /** Systems that are loaded and can be quizzed on. */
  availableSystems: AnatomySystemId[];
  bridge: QuizBridge;
}) {
  const { pick, locale } = useI18n();
  const lang: 'ar' | 'en' = locale === 'en' ? 'en' : 'ar';
  const awardLabXp = useAppStore((s) => s.awardLabXp);
  const progress = useAnatomyProgress();

  const [mode, setMode] = useState<PanelMode>('identify-mcq');
  /** True while the current round is a review round (no XP, several systems). */
  const [reviewing, setReviewing] = useState(false);
  const [system, setSystem] = useState<AnatomySystemId>(availableSystems[0] ?? 'skeleton');
  const [round, setRound] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [phase, setPhase] = useState<Phase>({ kind: 'setup' });
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState<{ fresh: number; xp: number; save: AnatomySaveOutcome | 'saving' } | null>(null);
  const typedRef = useRef<HTMLInputElement>(null);
  const [cardOpen, setCardOpen] = useState(false);

  const quizSystem = availableSystems.includes(system) ? system : availableSystems[0] ?? 'skeleton';
  const pool = useMemo(() => quizPool(structures.filter((s) => s.system === quizSystem)), [structures, quizSystem]);
  const xpMode: QuizMode = mode === 'review' ? 'identify-mcq' : mode;
  const masteredInMode = useMemo(() => new Set(Object.keys(progress.mastered[xpMode] ?? {})), [progress.mastered, xpMode]);
  const queue = useMemo(
    () => reviewQueue(progress.stats, new Date(), (id) => Boolean(STRUCTURE_BY_ID.get(id)?.meshName)),
    [progress.stats]
  );
  const masteredCount = pool.filter((s) => masteredInMode.has(s.id)).length;

  const current = phase.kind === 'question' || phase.kind === 'feedback' ? round[phase.index] : null;

  // Show the question on the model.
  useEffect(() => {
    if (phase.kind === 'question' && current) {
      // A review round can move between systems.
      if (reviewing && (phase.index === 0 || round[phase.index - 1]?.target.system !== current.target.system)) {
        bridge.prepareView(current.target.system);
      }
      bridge.setPrompt(
        current.mode === 'locate'
          ? pick(`اضغط على: ${displayName(current.target, lang)}`, `Click on: ${displayName(current.target, lang)}`)
          : pick('ما اسم التركيب الملوّن بالأزرق؟', 'What is the structure highlighted in blue?')
      );
      if (current.mode === 'locate') {
        bridge.highlight(null, false);
        bridge.resetView();
      }
      else bridge.highlight([current.target.meshName!], true);
      if (current.mode === 'identify-typed') typedRef.current?.focus();
    } else if (phase.kind === 'feedback' && current) {
      bridge.highlight([current.target.meshName!], current.mode === 'locate');
      bridge.setPrompt(`${phase.answer.correct ? '✓' : '✗'} ${displayName(current.target, lang)}`);
    } else if (phase.kind === 'setup' || phase.kind === 'done') {
      bridge.setPrompt(null);
    }
    // bridge functions are stable callbacks from the lab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, current]);

  const submit = useCallback(
    (given: string | null) => {
      if (phase.kind !== 'question' || !current) return;
      const answer = gradeAnswer(current, given);
      progress.recordAnswer(answer);
      setAnswers((a) => [...a, answer]);
      setPhase({ kind: 'feedback', index: phase.index, answer });
      setTyped('');
    },
    [phase, current, progress]
  );

  // Clicks on the model answer Locate questions.
  useEffect(() => {
    if (phase.kind === 'question' && current?.mode === 'locate') {
      bridge.setPickHandler((id) => {
        if (id) submit(id);
      });
    } else {
      bridge.setPickHandler(null);
    }
    return () => bridge.setPickHandler(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, current, submit]);

  // Leave the model clean when the panel closes.
  useEffect(
    () => () => {
      bridge.highlight(null, false);
      bridge.setPickHandler(null);
      bridge.setPrompt(null);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const start = () => {
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    const rng = createRng(seed);
    if (mode === 'label') {
      const targets = buildLabelBoard(pool, masteredInMode, rng, lang);
      if (targets.length < 2) return;
      bridge.prepareView(quizSystem);
      setReviewing(false);
      setPhase({ kind: 'board', targets, mastered: new Set(masteredInMode), nonce: seed });
      return;
    }
    const isReview = mode === 'review';
    const next = isReview
      ? buildReviewRound(queue.due.map((id) => STRUCTURE_BY_ID.get(id)!), structures, rng, lang, REVIEW_ROUND_LENGTH)
      : buildRound(mode, pool, masteredInMode, rng, lang);
    if (next.length === 0) return;
    if (!isReview) bridge.prepareView(quizSystem);
    setReviewing(isReview);
    setRound(next);
    setAnswers([]);
    setResult(null);
    setPhase({ kind: 'question', index: 0 });
  };

  const finish = async (all: QuizAnswer[]) => {
    setPhase({ kind: 'done' });
    bridge.highlight(null, false);
    progress.completeRound();
    // Review rounds only reschedule; points were counted when each structure was first mastered.
    if (reviewing || mode === 'review' || mode === 'label') return;
    const newIds = newlyMastered(all, masteredInMode);
    const fresh = progress.addMastered(mode, newIds);
    const xp = roundXp(mode, fresh);
    if (xp > 0) awardLabXp('anatomy', xp);
    setResult({ fresh: fresh.length, xp, save: 'saving' });
    // Firestore decides on its own what is new, so pass every structure answered correctly for the first time here.
    const saved = await saveAnatomyMastery(mode, newIds);
    setResult({ fresh: fresh.length, xp, save: saved.outcome });
  };

  const next = () => {
    if (phase.kind !== 'feedback') return;
    if (phase.index + 1 >= round.length) void finish(answers);
    else setPhase({ kind: 'question', index: phase.index + 1 });
  };

  const name = (s: AnatomyStructure) => {
    const n = displayName(s, lang);
    return lang === 'ar' && !s.nameAr ? <bdi dir="ltr">{n}</bdi> : n;
  };

  // ---------------------------------------------------------------- setup
  if (phase.kind === 'setup') {
    return (
      <section aria-labelledby="quiz-title" className="space-y-4 rounded-[18px] border border-[#E2E8F0] bg-white p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <h2 id="quiz-title" className="text-base font-bold text-[#0A1630] dark:text-white">
          {pick('اختبر نفسك', 'Test yourself')}
        </h2>
        <fieldset className="space-y-2">
          <legend className="mb-1 text-xs font-bold text-[#64748B]">{pick('نوع الاختبار', 'Quiz type')}</legend>
          {PANEL_MODES.map((m) => {
            const info = MODE_INFO[m];
            const Icon = info.icon;
            return (
              <label
                key={m}
                className={cn(
                  'flex cursor-pointer items-start gap-3 rounded-[14px] border p-3 text-sm transition-colors',
                  mode === m ? 'border-[#2F6BFF] bg-[#2F6BFF]/5' : 'border-[#E2E8F0] hover:border-[#2F6BFF]/50 dark:border-[#1E325C]'
                )}
              >
                <input type="radio" name="quiz-mode" value={m} checked={mode === m} onChange={() => setMode(m)} className="mt-1 accent-[#2F6BFF]" />
                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#2F6BFF]" aria-hidden="true" />
                <span>
                  <span className="block font-semibold text-[#0A1630] dark:text-white">
                    {pick(info.ar, info.en)}{' '}
                    {m === 'review' ? (
                      <span className="text-xs font-normal text-[#64748B]">
                        {queue.due.length > 0 ? (
                          <>
                            {pick('مستحق الآن:', 'Due now:')} <bdi dir="ltr" className="font-tabular">{queue.due.length}</bdi>
                          </>
                        ) : (
                          pick('ما في شي مستحق', 'Nothing due')
                        )}
                      </span>
                    ) : (
                      <bdi dir="ltr" className="font-tabular text-xs text-[#64748B]">+{XP_PER_MASTERY[m]} XP</bdi>
                    )}
                  </span>
                  <span className="block text-xs leading-[1.8] text-[#64748B] dark:text-[#94A3B8]">{pick(info.hintAr, info.hintEn)}</span>
                </span>
              </label>
            );
          })}
        </fieldset>

        {mode !== 'review' && (
        <label className="block text-xs font-bold text-[#64748B]">
          {pick('الجهاز', 'System')}
          <select
            value={quizSystem}
            onChange={(e) => setSystem(e.target.value as AnatomySystemId)}
            className="mt-1 block h-10 w-full rounded-[12px] border border-[#E2E8F0] bg-white px-3 text-sm font-normal text-[#0A1630] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40 dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white"
          >
            {availableSystems.map((id) => {
              const sys = ANATOMY_SYSTEMS.find((s) => s.id === id)!;
              return (
                <option key={id} value={id}>
                  {pick(sys.labelAr, sys.labelEn)}
                </option>
              );
            })}
          </select>
        </label>
        )}

        {mode === 'review' ? (
          <p className="text-xs leading-[1.8] text-[#64748B] dark:text-[#94A3B8]">
            {queue.due.length > 0
              ? pick(
                  'المراجعة بدون نقاط: هدفها تثبيت اللي غلطت فيه. كل إجابة صحيحة بتأجّل التركيب لفترة أطول، والغلط برجّعه لأول القائمة.',
                  'Review gives no XP: it is there to fix mistakes. A correct answer pushes the structure further out; a miss brings it back.'
                )
              : queue.upcoming.length > 0
                ? pick('ما في مراجعة مستحقة هلأ. أقرب مراجعة:', 'Nothing is due now. Next review:')
                : pick(
                    'لسا ما في أخطاء للمراجعة. التراكيب اللي بتغلط فيها بأي اختبار بتظهر هون.',
                    'No mistakes to review yet. Structures you miss in any quiz show up here.'
                  )}{' '}
            {queue.due.length === 0 && queue.upcoming.length > 0 && (
              <bdi dir="ltr" className="font-tabular font-semibold text-[#0A1630] dark:text-white">
                {new Date(queue.upcoming[0].dueAt).toLocaleString(lang === 'ar' ? 'ar-JO' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
              </bdi>
            )}
            {queue.upcoming.length > 0 && (
              <>
                <br />
                {pick('مجدول لاحقاً:', 'Scheduled later:')}{' '}
                <bdi dir="ltr" className="font-tabular">{queue.upcoming.length}</bdi>
              </>
            )}
          </p>
        ) : (
        <p className="text-xs leading-[1.8] text-[#64748B] dark:text-[#94A3B8]">
          {pick('أتقنت في هذا النوع:', 'Mastered in this mode:')}{' '}
          <bdi dir="ltr" className="font-tabular font-semibold text-[#0A1630] dark:text-white">
            {masteredCount} / {pool.length}
          </bdi>
          <br />
          {pick(
            'النقاط تُحتسب مرة واحدة لكل تركيب تجيبه صح لأول مرة، فإعادة نفس الأسئلة ما بتزيد النقاط.',
            'XP counts once per structure, the first time you answer it correctly. Repeating does not add XP.'
          )}
        </p>
        )}

        <button
          type="button"
          onClick={start}
          disabled={mode === 'review' ? queue.due.length === 0 : mode === 'label' ? pool.length < 2 : pool.length === 0}
          className={cn(btn, 'w-full bg-[#2F6BFF] text-white hover:bg-[#2459DB]')}
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          {mode === 'label'
            ? pick('ابدأ لوحة تسمية', 'Start a labeling board')
            : mode === 'review'
              ? pick(
                  `راجع ${Math.min(REVIEW_ROUND_LENGTH, queue.due.length)} تراكيب`,
                  `Review ${Math.min(REVIEW_ROUND_LENGTH, queue.due.length)} structure(s)`
                )
              : pick(`ابدأ جولة من ${Math.min(ROUND_LENGTH, pool.length)} أسئلة`, `Start a ${Math.min(ROUND_LENGTH, pool.length)}-question round`)}
        </button>
      </section>
    );
  }

  // ---------------------------------------------------------------- labeling board
  if (phase.kind === 'board') {
    return (
      <LabelBoard
        key={phase.nonce}
        targets={phase.targets}
        mastered={phase.mastered}
        bridge={bridge}
        onNewBoard={start}
        onExit={() => setPhase({ kind: 'setup' })}
      />
    );
  }

  // ---------------------------------------------------------------- done
  if (phase.kind === 'done') {
    const correct = answers.filter((a) => a.correct).length;
    const missed = answers.filter((a) => !a.correct).map((a) => STRUCTURE_BY_ID.get(a.targetId)!);
    return (
      <section aria-live="polite" className="space-y-4 rounded-[18px] border border-[#E2E8F0] bg-white p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <h2 className="text-base font-bold text-[#0A1630] dark:text-white">{pick('انتهت الجولة', 'Round complete')}</h2>
        <p className="text-3xl font-bold text-[#2F6BFF]">
          <bdi dir="ltr" className="font-tabular">
            {correct} / {answers.length}
          </bdi>
        </p>
        {reviewing && (
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
            {pick('انحدّثت مواعيد المراجعة. باقي مستحق الآن:', 'Review times updated. Still due now:')}{' '}
            <bdi dir="ltr" className="font-tabular font-semibold">{queue.due.length}</bdi>
          </p>
        )}
        {result && (
          <div className="space-y-1 text-sm text-[#475569] dark:text-[#CBD5E1]">
            <p>
              {result.fresh > 0
                ? pick(`أتقنت ${result.fresh} تركيباً جديداً.`, `You mastered ${result.fresh} new structure(s).`)
                : pick('ما في تراكيب جديدة أتقنتها بهالجولة.', 'No newly mastered structures this round.')}{' '}
              {result.xp > 0 && (
                <bdi dir="ltr" className="font-tabular font-semibold text-[#2F6BFF]">+{result.xp} XP</bdi>
              )}
            </p>
            <p className="text-xs text-[#64748B]">
              {result.save === 'saving' && pick('جارٍ الحفظ في ملفك…', 'Saving to your profile…')}
              {result.save === 'saved' && pick('انحفظت النقاط في ملفك الشخصي.', 'Saved to your profile.')}
              {result.save === 'nothing_new' && pick('ملفك الشخصي محدّث، ما في نقاط جديدة.', 'Your profile is up to date; nothing new to add.')}
              {result.save === 'signed_out' && pick('سجّل الدخول عشان تنحفظ النقاط في ملفك الشخصي.', 'Sign in to save XP to your profile.')}
              {result.save === 'error' && pick('تعذّر الحفظ في ملفك الآن، والتقدّم محفوظ على هذا الجهاز.', 'Could not save to your profile; progress is kept on this device.')}
            </p>
          </div>
        )}
        {result?.save === 'saved' && answers.length > 0 && correct / answers.length >= 0.8 && (
          <div className="rounded-[14px] border border-[#2F6BFF]/25 bg-[#EEF4FF] p-3.5 dark:bg-[#0F1E3E]">
            <p className="text-sm font-bold text-[#0A1630] dark:text-white">
              {pick('نتيجة موثّقة بترفع ترتيب جامعتك', 'A verified result that lifts your university')}
            </p>
            <button
              type="button"
              onClick={() => setCardOpen(true)}
              className={cn(btn, 'mt-2.5 w-full bg-[#2F6BFF] text-white hover:bg-[#2459DB]')}
            >
              <Trophy className="h-4 w-4" aria-hidden="true" />
              {pick('بطاقة إنجازي', 'My achievement card')}
            </button>
            <AchievementCardDialog
              open={cardOpen}
              onOpenChange={setCardOpen}
              achievement={{
                achievementId: `anatomy:${quizSystem}:${mode}`,
                labId: 'anatomy',
                labTitleAr: `مختبر التشريح · ${ANATOMY_SYSTEMS.find((x) => x.id === quizSystem)?.labelAr ?? ''}`,
                achievementAr: `أتقن ${result.fresh} تراكيب في ${ANATOMY_SYSTEMS.find((x) => x.id === quizSystem)?.labelAr ?? 'التشريح'} (${MODE_INFO[mode].ar})`,
                scoreLabel: `${correct} / ${answers.length}`,
                scoreCaptionAr: 'إجابات صحيحة',
                xp: result.xp,
              }}
            />
          </div>
        )}
        {missed.length > 0 && (
          <div>
            <h3 className="mb-1.5 text-xs font-bold text-[#0A1630] dark:text-white">{pick('راجع هذه التراكيب:', 'Review these:')}</h3>
            <ul className="flex flex-wrap gap-1.5">
              {missed.map((s, i) => (
                <li key={`${s.id}-${i}`} className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-xs text-[#0A1630] dark:bg-[#1E325C]/60 dark:text-[#CBD5E1]">
                  {name(s)}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex gap-2">
          <button type="button" onClick={start} className={cn(btn, 'flex-1 bg-[#2F6BFF] text-white hover:bg-[#2459DB]')}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {reviewing ? pick('راجع المزيد', 'Review more') : pick('جولة جديدة', 'New round')}
          </button>
          <button
            type="button"
            onClick={() => setPhase({ kind: 'setup' })}
            className={cn(btn, 'border border-[#E2E8F0] text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:text-white')}
          >
            {pick('تغيير النوع', 'Change type')}
          </button>
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------- question / feedback
  const q = current!;
  const feedback = phase.kind === 'feedback' ? phase.answer : null;
  const index = phase.index;

  return (
    <section aria-live="polite" className="space-y-4 rounded-[18px] border border-[#E2E8F0] bg-white p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <div className="flex items-center justify-between text-xs text-[#64748B]">
        <span className="font-semibold text-[#2F6BFF]">{pick(MODE_INFO[q.mode].ar, MODE_INFO[q.mode].en)}</span>
        <bdi dir="ltr" className="font-tabular">
          {index + 1} / {round.length}
        </bdi>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E325C]" aria-hidden="true">
        <div className="h-full bg-[#2F6BFF] transition-all" style={{ width: `${((index + (feedback ? 1 : 0)) / round.length) * 100}%` }} />
      </div>

      {q.mode === 'locate' ? (
        <p className="text-base font-bold text-[#0A1630] dark:text-white">
          {pick('اضغط على:', 'Click on:')} <span className="text-[#2F6BFF]">{name(q.target)}</span>
        </p>
      ) : (
        <p className="text-base font-bold text-[#0A1630] dark:text-white">{pick('ما اسم التركيب الملوّن بالأزرق؟', 'What is the structure highlighted in blue?')}</p>
      )}

      {q.mode === 'identify-mcq' && (
        <div role="group" aria-label={pick('الخيارات', 'Options')} className="grid gap-2">
          {q.options.map((o, i) => {
            const isAnswer = o.id === q.target.id;
            const chosen = feedback?.given === o.id;
            return (
              <button
                key={o.id}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => submit(o.id)}
                className={cn(
                  'flex items-center gap-2 rounded-[12px] border px-3 py-2.5 text-start text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40',
                  !feedback && 'border-[#E2E8F0] text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:text-white',
                  feedback && isAnswer && 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300',
                  feedback && chosen && !isAnswer && 'border-red-400 bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300',
                  feedback && !isAnswer && !chosen && 'border-[#E2E8F0] text-[#94A3B8] dark:border-[#1E325C]'
                )}
              >
                <bdi dir="ltr" className="font-tabular text-xs text-[#94A3B8]">{i + 1}</bdi>
                <span>{name(o)}</span>
              </button>
            );
          })}
        </div>
      )}

      {q.mode === 'identify-typed' && !feedback && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (typed.trim()) submit(typed);
          }}
          className="flex gap-2"
        >
          <label htmlFor="quiz-typed" className="sr-only">
            {pick('اكتب الاسم', 'Type the name')}
          </label>
          <input
            id="quiz-typed"
            ref={typedRef}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            placeholder={pick('مثلاً: عظم الفخذ الأيسر', 'e.g. Left femur')}
            className="h-10 min-w-0 flex-1 rounded-[12px] border border-[#E2E8F0] bg-white px-3 text-sm text-[#0A1630] outline-none focus-visible:border-[#2F6BFF] focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/30 dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white"
          />
          <button type="submit" className={cn(btn, 'bg-[#2F6BFF] text-white hover:bg-[#2459DB]')}>
            {pick('تحقق', 'Check')}
          </button>
        </form>
      )}

      {q.mode === 'locate' && !feedback && (
        <p className="text-xs leading-[1.8] text-[#64748B] dark:text-[#94A3B8]">
          {pick('دوّر النموذج وكبّره إذا احتجت، وبعدين اضغط على التركيب.', 'Rotate and zoom as needed, then click the structure.')}
        </p>
      )}

      {!feedback && (
        <button type="button" onClick={() => submit(null)} className="text-xs font-semibold text-[#64748B] underline hover:text-[#2F6BFF]">
          {pick('ما بعرف، أظهر الجواب', "I don't know, show me")}
        </button>
      )}

      {feedback && (
        <div
          className={cn(
            'flex items-start gap-2 rounded-[12px] p-3 text-sm',
            feedback.correct
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'
          )}
        >
          {feedback.correct ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
          <div>
            <p className="font-semibold">{feedback.correct ? pick('إجابة صحيحة', 'Correct') : pick('إجابة غير صحيحة', 'Not quite')}</p>
            <p>
              {pick('الجواب:', 'Answer:')} {name(q.target)}
              {lang === 'ar' && q.target.nameAr && (
                <bdi dir="ltr" className="ms-1 text-xs opacity-80">({q.target.nameEn})</bdi>
              )}
            </p>
            {q.mode === 'locate' && !feedback.correct && feedback.given && STRUCTURE_BY_ID.get(feedback.given) && (
              <p className="text-xs opacity-80">
                {pick('ضغطت على:', 'You clicked:')} {name(STRUCTURE_BY_ID.get(feedback.given)!)}
              </p>
            )}
          </div>
        </div>
      )}

      {feedback && (
        <button type="button" onClick={next} autoFocus className={cn(btn, 'w-full bg-[#0A1630] text-white hover:bg-[#13244A] dark:bg-[#2F6BFF]')}>
          {index + 1 >= round.length ? pick('عرض النتيجة', 'See result') : pick('السؤال التالي', 'Next question')}
        </button>
      )}
    </section>
  );
}
