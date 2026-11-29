'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Tag, XCircle } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/use-app-store';
import { createRng, displayName, gradeLabelBoard, newlyMastered, roundXp, type QuizAnswer } from '@/lib/labs/anatomy/quiz';
import { useAnatomyProgress } from '@/lib/labs/anatomy/store';
import { saveAnatomyMastery, type AnatomySaveOutcome } from '@/lib/labs/anatomy/sync';
import type { AnatomyStructure } from '@/lib/labs/anatomy/types';
import { LABEL_DRAG_TYPE } from './viewer-types';
import type { QuizBridge } from './quiz-panel';

const btn =
  'inline-flex h-10 items-center justify-center gap-1.5 rounded-[12px] px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40 disabled:opacity-50';

/**
 * Labeling board: numbered pins sit on the model, and the student places each name on its pin,
 * by dragging (mouse) or by tapping a name and then a pin (touch and keyboard, also from the list here).
 */
export function LabelBoard({
  targets,
  mastered,
  bridge,
  onNewBoard,
  onExit,
}: {
  targets: AnatomyStructure[];
  /** Structures already mastered in label mode, captured when the board started. */
  mastered: ReadonlySet<string>;
  bridge: QuizBridge;
  onNewBoard: () => void;
  onExit: () => void;
}) {
  const { pick, locale } = useI18n();
  const lang: 'ar' | 'en' = locale === 'en' ? 'en' : 'ar';
  const awardLabXp = useAppStore((s) => s.awardLabXp);
  const progress = useAnatomyProgress();

  // Chips in a random order that does not match the pin numbers.
  const [chips] = useState(() => {
    const rng = createRng((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
    const a = [...targets];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  });
  /** pin structure id -> chip structure id */
  const [placed, setPlaced] = useState<Record<string, string | null>>({});
  const [armed, setArmed] = useState<string | null>(null);
  const [answers, setAnswers] = useState<QuizAnswer[] | null>(null);
  const [result, setResult] = useState<{ fresh: number; xp: number; save: AnatomySaveOutcome | 'saving' } | null>(null);

  const byId = new Map(targets.map((t) => [t.id, t]));
  const plain = (s: AnatomyStructure) => displayName(s, lang);
  const name = (s: AnatomyStructure) => (lang === 'ar' && !s.nameAr ? <bdi dir="ltr">{plain(s)}</bdi> : plain(s));
  const usedChips = new Set(Object.values(placed).filter(Boolean) as string[]);
  const allPlaced = targets.every((t) => placed[t.id]);
  const correctness = answers ? new Map(answers.map((a) => [a.targetId, a.correct])) : null;

  const assign = (n: number, chipId: string | null) => {
    if (answers) return;
    const target = targets[n - 1];
    if (!target) return;
    const id = chipId ?? armed;
    if (!id) {
      // Tapping a filled pin with no name selected takes its name back.
      if (placed[target.id]) setPlaced((p) => ({ ...p, [target.id]: null }));
      return;
    }
    setPlaced((p) => {
      const next: Record<string, string | null> = {};
      for (const [k, v] of Object.entries(p)) next[k] = v === id ? null : v;
      next[target.id] = id;
      return next;
    });
    setArmed(null);
  };

  // Board on the model.
  useEffect(() => {
    bridge.highlight(
      targets.map((t) => t.meshName!),
      true
    );
    bridge.setPrompt(pick('ضع كل اسم على رقمه في النموذج', 'Put each name on its number on the model'));
    return () => {
      bridge.showPins(null);
      bridge.setPinHandler(null);
      bridge.highlight(null, false);
      bridge.setPrompt(null);
    };
    // Once per board; bridge callbacks are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targets]);

  useEffect(() => {
    bridge.showPins(
      targets.map((t, i) => {
        const chip = placed[t.id] ? byId.get(placed[t.id]!) ?? null : null;
        const ok = correctness?.get(t.id);
        const text = answers ? plain(t) : chip ? plain(chip) : null;
        return {
          n: i + 1,
          mesh: t.meshName!,
          text,
          tone: ok === undefined ? 'idle' : ok ? 'correct' : 'wrong',
          label: answers
            ? pick(`الرقم ${i + 1}: ${plain(t)}، ${ok ? 'صحيح' : 'غير صحيح'}`, `Pin ${i + 1}: ${plain(t)}, ${ok ? 'correct' : 'wrong'}`)
            : pick(`الرقم ${i + 1}: ${text ?? 'فارغ'}`, `Pin ${i + 1}: ${text ?? 'empty'}`),
        };
      })
    );
    bridge.setPinHandler(assign);
    // assign and labels are recomputed from the state listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placed, armed, answers, lang]);

  const check = async () => {
    const graded = gradeLabelBoard(targets, placed);
    for (const a of graded) progress.recordAnswer(a);
    setAnswers(graded);
    progress.completeRound();
    const newIds = newlyMastered(graded, mastered);
    const fresh = progress.addMastered('label', newIds);
    const xp = roundXp('label', fresh);
    if (xp > 0) awardLabXp('anatomy', xp);
    setResult({ fresh: fresh.length, xp, save: 'saving' });
    const saved = await saveAnatomyMastery('label', newIds);
    setResult({ fresh: fresh.length, xp, save: saved.outcome });
  };

  const correctCount = answers?.filter((a) => a.correct).length ?? 0;

  return (
    <section aria-labelledby="label-title" className="space-y-4 rounded-[18px] border border-[#E2E8F0] bg-white p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <div className="flex items-center justify-between gap-2">
        <h2 id="label-title" className="flex items-center gap-1.5 text-base font-bold text-[#0A1630] dark:text-white">
          <Tag className="h-4 w-4 text-[#2F6BFF]" aria-hidden="true" />
          {pick('التسمية', 'Labeling')}
        </h2>
        {answers && (
          <bdi dir="ltr" className="font-tabular text-lg font-bold text-[#2F6BFF]">
            {correctCount} / {targets.length}
          </bdi>
        )}
      </div>

      {!answers && (
        <p className="text-xs leading-[1.8] text-[#64748B] dark:text-[#94A3B8]">
          {pick(
            'اسحب كل اسم إلى رقمه على النموذج. أو اضغط على الاسم، وبعدين على الرقم (في النموذج أو في القائمة تحت).',
            'Drag each name onto its number on the model. Or tap a name, then a number (on the model or in the list below).'
          )}
        </p>
      )}

      {!answers && (
        <div role="group" aria-label={pick('الأسماء', 'Names')} className="flex flex-wrap gap-2">
          {chips.map((c) => {
            const used = usedChips.has(c.id);
            return (
              <button
                key={c.id}
                type="button"
                draggable={!used}
                aria-pressed={armed === c.id}
                disabled={used}
                onClick={() => setArmed((a) => (a === c.id ? null : c.id))}
                onDragStart={(e) => {
                  e.dataTransfer.setData(LABEL_DRAG_TYPE, c.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40',
                  used && 'border-dashed border-[#CBD5E1] text-[#94A3B8] line-through dark:border-[#1E325C]',
                  !used && armed === c.id && 'border-[#2F6BFF] bg-[#2F6BFF] text-white',
                  !used && armed !== c.id && 'cursor-grab border-[#E2E8F0] text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:text-white'
                )}
              >
                {name(c)}
              </button>
            );
          })}
        </div>
      )}

      <ol className="space-y-1.5" aria-label={pick('الأرقام على النموذج', 'Numbers on the model')}>
        {targets.map((t, i) => {
          const chip = placed[t.id] ? byId.get(placed[t.id]!) ?? null : null;
          const ok = correctness?.get(t.id);
          return (
            <li key={t.id}>
              <button
                type="button"
                disabled={Boolean(answers)}
                onClick={() => assign(i + 1, null)}
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes(LABEL_DRAG_TYPE)) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  assign(i + 1, e.dataTransfer.getData(LABEL_DRAG_TYPE) || null);
                }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-[12px] border px-3 py-2 text-start text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40',
                  ok === undefined && 'border-[#E2E8F0] text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:text-white',
                  ok === true && 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300',
                  ok === false && 'border-red-400 bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'
                )}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2F6BFF] font-tabular text-xs text-white">
                  <bdi dir="ltr">{i + 1}</bdi>
                </span>
                <span className="min-w-0 flex-1">
                  {answers ? (
                    <>
                      {ok ? <CheckCircle2 className="me-1 inline h-4 w-4" aria-hidden="true" /> : <XCircle className="me-1 inline h-4 w-4" aria-hidden="true" />}
                      {name(t)}
                      {!ok && chip && (
                        <span className="block text-xs opacity-80">
                          {pick('وضعت:', 'You placed:')} {name(chip)}
                        </span>
                      )}
                    </>
                  ) : chip ? (
                    name(chip)
                  ) : (
                    <span className="text-[#94A3B8]">{armed ? pick('اضغط هنا لوضع الاسم', 'Tap to place the name') : pick('فارغ', 'Empty')}</span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {!answers && (
        <button type="button" onClick={check} disabled={!allPlaced} className={cn(btn, 'w-full bg-[#2F6BFF] text-white hover:bg-[#2459DB]')}>
          {allPlaced ? pick('تحقق', 'Check') : pick('ضع كل الأسماء أولاً', 'Place every name first')}
        </button>
      )}

      {answers && result && (
        <div aria-live="polite" className="space-y-1 text-sm text-[#475569] dark:text-[#CBD5E1]">
          <p>
            {result.fresh > 0
              ? pick(`أتقنت ${result.fresh} تركيباً جديداً.`, `You mastered ${result.fresh} new structure(s).`)
              : pick('ما في تراكيب جديدة أتقنتها بهاللوحة.', 'No newly mastered structures on this board.')}{' '}
            {result.xp > 0 && <bdi dir="ltr" className="font-tabular font-semibold text-[#2F6BFF]">+{result.xp} XP</bdi>}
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

      {answers && (
        <div className="flex gap-2">
          <button type="button" onClick={onNewBoard} autoFocus className={cn(btn, 'flex-1 bg-[#2F6BFF] text-white hover:bg-[#2459DB]')}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            {pick('لوحة جديدة', 'New board')}
          </button>
          <button type="button" onClick={onExit} className={cn(btn, 'border border-[#E2E8F0] text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:text-white')}>
            {pick('تغيير النوع', 'Change type')}
          </button>
        </div>
      )}
    </section>
  );
}
