'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Scale,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type {
  BiText,
  BucketLabConfig,
  CaseAuditLabConfig,
  CoaDocsLabConfig,
  EquationScaleLabConfig,
  GuidedLabConfig,
  NumericAndCasesLabConfig,
  TimelineLabConfig,
  TwoStepUsersLabConfig,
} from '@/lib/labs/accounting/unit1-guided-data';
import { triggerHaptic } from '@/lib/haptics';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

function parseFlexibleNumber(raw: string): number | null {
  const normalized = raw
    .trim()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[,\s،_]/g, '');
  if (!normalized) return null;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function calcScore(mistakes: number): number {
  return Math.max(65, Math.min(100, 100 - mistakes * 5));
}

function tBi(text: BiText, isEn: boolean): string {
  return isEn ? text.en : text.ar;
}

function LabMissionHeader({
  title,
  instruction,
  solvedCount,
  totalCount,
}: {
  title: string;
  instruction: string;
  solvedCount: number;
  totalCount: number;
}) {
  const pct = Math.round((solvedCount / Math.max(1, totalCount)) * 100);

  return (
    <div className="rounded-[20px] border border-[#2F6BFF]/25 bg-gradient-to-l from-[#EFF6FF] to-white p-4 sm:p-5 dark:border-[#2F6BFF]/35 dark:from-[#0F1E3E] dark:to-[#0A1630]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-[#0A1630] sm:text-lg dark:text-white">
          {title}
        </h3>
        <span className="font-tabular rounded-full bg-[#2F6BFF] px-3 py-1 text-xs font-bold text-white">
          {solvedCount} / {totalCount} ({pct}%)
        </span>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-[#475569] sm:text-sm dark:text-[#CBD5E1]">
        {instruction}
      </p>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#1E325C]">
        <div
          className="h-full rounded-full bg-[#10B981] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function LabSuccessFooter({
  mistakes,
  onReset,
}: {
  mistakes: number;
  onReset: () => void;
}) {
  const { pick } = useI18n();
  return (
    <div className="flex flex-col items-start justify-between gap-3 rounded-[20px] border border-[#10B981]/40 bg-[#F0FDF4] p-4 sm:flex-row sm:items-center dark:border-[#10B981]/30 dark:bg-[#071F18]">
      <div className="flex items-start gap-2.5">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#059669] dark:text-[#34D399]" />
        <div>
          <p className="text-sm font-bold text-[#065F46] dark:text-[#34D399]">
            {pick(
              'أحسنت! أتممت جميع مهام هذا المختبر بنجاح',
              'Well done! You completed all hands-on lab tasks'
            )}
          </p>
          <p className="text-xs text-[#047857] dark:text-[#A7F3D0]">
            {pick(
              `الدقة المحققة: ${calcScore(mistakes)}%`,
              `Accuracy score: ${calcScore(mistakes)}%`
            )}
          </p>
        </div>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onReset}
        className="shrink-0 gap-1.5 bg-white dark:bg-[#0A1630]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>{pick('إعادة المحاولة', 'Retry Lab')}</span>
      </Button>
    </div>
  );
}

// =============================================================================
// 1. BUCKET CLASSIFIER LAB (Lessons 1, 2, 5, 6)
// =============================================================================
function BucketClassifierLab({
  config,
  onComplete,
}: {
  config: BucketLabConfig;
  onComplete: (score: number) => void;
}) {
  const { isEn, pick } = useI18n();
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [wrongChoiceByItem, setWrongChoiceByItem] = useState<Record<string, string>>({});
  const [mistakes, setMistakes] = useState(0);
  const [completedFired, setCompletedFired] = useState(false);

  const handleChoose = (itemId: string, bucketId: string, correctId: string) => {
    if (solvedIds.includes(itemId)) return;

    if (bucketId === correctId) {
      triggerHaptic('success');
      const nextSolved = [...solvedIds, itemId];
      setSolvedIds(nextSolved);
      setWrongChoiceByItem((prev) => {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      });
      if (nextSolved.length === config.items.length && !completedFired) {
        setCompletedFired(true);
        onComplete(calcScore(mistakes));
      }
    } else {
      triggerHaptic('error');
      setMistakes((m) => m + 1);
      setWrongChoiceByItem((prev) => ({ ...prev, [itemId]: bucketId }));
    }
  };

  const reset = () => {
    setSolvedIds([]);
    setWrongChoiceByItem({});
    setMistakes(0);
    setCompletedFired(false);
  };

  return (
    <div className="space-y-4">
      <LabMissionHeader
        title={tBi(config.missionTitle, isEn)}
        instruction={tBi(config.missionInstruction, isEn)}
        solvedCount={solvedIds.length}
        totalCount={config.items.length}
      />

      <div className="space-y-3">
        {config.items.map((item, idx) => {
          const isSolved = solvedIds.includes(item.id);
          const wrongId = wrongChoiceByItem[item.id];
          return (
            <div
              key={item.id}
              className={cn(
                'rounded-[20px] border p-4 transition-all',
                isSolved
                  ? 'border-[#10B981]/45 bg-[#F0FDF4]/70 dark:border-[#10B981]/30 dark:bg-[#071F18]/60'
                  : 'border-[#E2E8F0] bg-white dark:border-[#1E325C] dark:bg-[#0A1630]'
              )}
            >
              <div className="flex items-start gap-2.5">
                <span className="font-tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2F6BFF]/10 text-xs font-bold text-[#2F6BFF]">
                  {idx + 1}
                </span>
                <p className="text-sm font-semibold leading-relaxed text-[#0A1630] dark:text-white">
                  {tBi(item.prompt, isEn)}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {config.buckets.map((bucket) => {
                  const isCorrectHere = isSolved && bucket.id === item.correctBucketId;
                  const isWrongHere = !isSolved && wrongId === bucket.id;
                  return (
                    <button
                      key={bucket.id}
                      type="button"
                      disabled={isSolved}
                      onClick={() => handleChoose(item.id, bucket.id, item.correctBucketId)}
                      className={cn(
                        'flex min-h-[44px] flex-col items-start justify-center rounded-[12px] border px-3.5 py-2 text-start text-xs font-bold transition-all active:scale-[0.98]',
                        isCorrectHere
                          ? 'border-[#10B981] bg-[#10B981] text-white shadow-xs'
                          : isWrongHere
                          ? 'border-rose-400 bg-rose-50 text-rose-700 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                          : isSolved
                          ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8] opacity-60 dark:border-[#1E325C] dark:bg-[#070D1F]'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0A1630] hover:border-[#2F6BFF] hover:bg-[#EFF6FF] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white dark:hover:border-[#2F6BFF]'
                      )}
                    >
                      <span>{tBi(bucket.label, isEn)}</span>
                      <span
                        className={cn(
                          'text-[10px] font-normal',
                          isCorrectHere ? 'text-white/90' : 'text-[#64748B] dark:text-[#94A3B8]'
                        )}
                      >
                        {tBi(bucket.hint, isEn)}
                      </span>
                    </button>
                  );
                })}
              </div>

              {wrongId && !isSolved && (
                <p className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  <XCircle className="h-4 w-4 shrink-0" />
                  <span>
                    {pick(
                      'هذه الخانة غير مطابقة للموقف — أعد القراءة وجرّب خياراً آخر!',
                      'Not quite a match — re-read the hint and try another bucket!'
                    )}
                  </span>
                </p>
              )}

              {isSolved && (
                <p className="mt-2.5 flex items-start gap-1.5 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{tBi(item.whyRight, isEn)}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>

      {solvedIds.length === config.items.length && (
        <LabSuccessFooter mistakes={mistakes} onReset={reset} />
      )}
    </div>
  );
}

// =============================================================================
// 2. TWO-STEP USERS LAB (Lesson 3)
// =============================================================================
function TwoStepUsersLab({
  config,
  onComplete,
}: {
  config: TwoStepUsersLabConfig;
  onComplete: (score: number) => void;
}) {
  const { isEn, pick } = useI18n();
  const [solvedUsers, setSolvedUsers] = useState<string[]>([]);
  const [wrongUsers, setWrongUsers] = useState<Record<string, 'internal' | 'external'>>({});
  const [solvedInquiries, setSolvedInquiries] = useState<string[]>([]);
  const [wrongInqOption, setWrongInqOption] = useState<Record<string, string>>({});
  const [mistakes, setMistakes] = useState(0);
  const [completedFired, setCompletedFired] = useState(false);

  const totalCount = config.usersToClassify.length + config.inquiries.length;
  const solvedCount = solvedUsers.length + solvedInquiries.length;

  const checkDone = (nextU: string[], nextI: string[], nextMistakes: number) => {
    if (nextU.length + nextI.length === totalCount && !completedFired) {
      setCompletedFired(true);
      onComplete(calcScore(nextMistakes));
    }
  };

  const pickGroup = (
    userId: string,
    chosen: 'internal' | 'external',
    correct: 'internal' | 'external'
  ) => {
    if (solvedUsers.includes(userId)) return;
    if (chosen === correct) {
      triggerHaptic('success');
      const nextU = [...solvedUsers, userId];
      setSolvedUsers(nextU);
      setWrongUsers((prev) => {
        const copy = { ...prev };
        delete copy[userId];
        return copy;
      });
      checkDone(nextU, solvedInquiries, mistakes);
    } else {
      triggerHaptic('error');
      const m = mistakes + 1;
      setMistakes(m);
      setWrongUsers((prev) => ({ ...prev, [userId]: chosen }));
    }
  };

  const pickInquiryOption = (inqId: string, chosenId: string, correctId: string) => {
    if (solvedInquiries.includes(inqId)) return;
    if (chosenId === correctId) {
      triggerHaptic('success');
      const nextI = [...solvedInquiries, inqId];
      setSolvedInquiries(nextI);
      setWrongInqOption((prev) => {
        const copy = { ...prev };
        delete copy[inqId];
        return copy;
      });
      checkDone(solvedUsers, nextI, mistakes);
    } else {
      triggerHaptic('error');
      const m = mistakes + 1;
      setMistakes(m);
      setWrongInqOption((prev) => ({ ...prev, [inqId]: chosenId }));
    }
  };

  const reset = () => {
    setSolvedUsers([]);
    setWrongUsers({});
    setSolvedInquiries([]);
    setWrongInqOption({});
    setMistakes(0);
    setCompletedFired(false);
  };

  return (
    <div className="space-y-5">
      <LabMissionHeader
        title={tBi(config.missionTitle, isEn)}
        instruction={tBi(config.missionInstruction, isEn)}
        solvedCount={solvedCount}
        totalCount={totalCount}
      />

      {/* Step A */}
      <div className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <h4 className="text-sm font-bold text-[#0A1630] dark:text-white">
          {pick(
            'المرحلة (أ): صنّف الأطراف التسعة إلى (داخلي) أم (خارجي)',
            'Part A: Classify All 9 Stakeholders as Internal or External'
          )}
        </h4>
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {config.usersToClassify.map((u) => {
            const isSolved = solvedUsers.includes(u.id);
            const wrong = wrongUsers[u.id];
            return (
              <div
                key={u.id}
                className={cn(
                  'flex flex-col justify-between rounded-[14px] border p-3',
                  isSolved
                    ? 'border-[#10B981]/40 bg-[#F0FDF4]/60 dark:bg-[#071F18]/50'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E325C] dark:bg-[#070D1F]'
                )}
              >
                <p className="text-xs font-bold text-[#0A1630] dark:text-white">
                  {tBi(u.label, isEn)}
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  {(['internal', 'external'] as const).map((grp) => {
                    const isRight = isSolved && u.correctGroup === grp;
                    const isWrong = !isSolved && wrong === grp;
                    return (
                      <button
                        key={grp}
                        type="button"
                        disabled={isSolved}
                        onClick={() => pickGroup(u.id, grp, u.correctGroup)}
                        className={cn(
                          'min-h-[40px] rounded-[10px] border px-2 text-xs font-bold transition-colors',
                          isRight
                            ? 'border-[#10B981] bg-[#10B981] text-white'
                            : isWrong
                            ? 'border-rose-400 bg-rose-50 text-rose-700'
                            : 'border-[#CBD5E1] bg-white text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-white'
                        )}
                      >
                        {grp === 'internal'
                          ? pick('داخلي', 'Internal')
                          : pick('خارجي', 'External')}
                      </button>
                    );
                  })}
                </div>
                {isSolved && (
                  <p className="mt-2 text-[11px] font-medium text-[#047857] dark:text-[#34D399]">
                    {tBi(u.whyRight, isEn)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Step B */}
      <div className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <h4 className="text-sm font-bold text-[#0A1630] dark:text-white">
          {pick(
            'المرحلة (ب): أي مستخدم يطرح كل سؤال؟',
            'Part B: Which Stakeholder Asks Each Question?'
          )}
        </h4>
        <div className="mt-3 space-y-3">
          {config.inquiries.map((inq) => {
            const isSolved = solvedInquiries.includes(inq.id);
            const wrongOpt = wrongInqOption[inq.id];
            return (
              <div
                key={inq.id}
                className={cn(
                  'rounded-[16px] border p-3.5',
                  isSolved
                    ? 'border-[#10B981]/40 bg-[#F0FDF4]/60 dark:bg-[#071F18]/50'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E325C] dark:bg-[#070D1F]'
                )}
              >
                <p className="text-xs font-bold leading-relaxed text-[#0A1630] sm:text-sm dark:text-white">
                  {tBi(inq.question, isEn)}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {inq.options.map((opt) => {
                    const isRight = isSolved && opt.id === inq.correctUserId;
                    const isWrong = !isSolved && wrongOpt === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={isSolved}
                        onClick={() => pickInquiryOption(inq.id, opt.id, inq.correctUserId)}
                        className={cn(
                          'min-h-[44px] rounded-[12px] border px-3.5 text-xs font-bold transition-colors',
                          isRight
                            ? 'border-[#10B981] bg-[#10B981] text-white'
                            : isWrong
                            ? 'border-rose-400 bg-rose-50 text-rose-700'
                            : 'border-[#CBD5E1] bg-white text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-white'
                        )}
                      >
                        {tBi(opt.label, isEn)}
                      </button>
                    );
                  })}
                </div>
                {isSolved && (
                  <p className="mt-2 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                    ✓ {tBi(inq.whyRight, isEn)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {solvedCount === totalCount && <LabSuccessFooter mistakes={mistakes} onReset={reset} />}
    </div>
  );
}

// =============================================================================
// 3. TIMELINE LAB (Lesson 4)
// =============================================================================
function TimelineBuilderLab({
  config,
  onComplete,
}: {
  config: TimelineLabConfig;
  onComplete: (score: number) => void;
}) {
  const { isEn, pick } = useI18n();
  const [solvedEras, setSolvedEras] = useState<string[]>([]);
  const [wrongOrderByEra, setWrongOrderByEra] = useState<Record<string, number>>({});
  const [solvedChecks, setSolvedChecks] = useState<string[]>([]);
  const [wrongCheckOpt, setWrongCheckOpt] = useState<Record<string, string>>({});
  const [mistakes, setMistakes] = useState(0);
  const [completedFired, setCompletedFired] = useState(false);

  const totalCount = config.eras.length + config.checks.length;
  const solvedCount = solvedEras.length + solvedChecks.length;

  const checkDone = (nextE: string[], nextC: string[], nextM: number) => {
    if (nextE.length + nextC.length === totalCount && !completedFired) {
      setCompletedFired(true);
      onComplete(calcScore(nextM));
    }
  };

  const assignEraOrder = (eraId: string, pickedOrder: number, correctOrder: number) => {
    if (solvedEras.includes(eraId)) return;
    if (pickedOrder === correctOrder) {
      triggerHaptic('success');
      const nextE = [...solvedEras, eraId];
      setSolvedEras(nextE);
      setWrongOrderByEra((prev) => {
        const copy = { ...prev };
        delete copy[eraId];
        return copy;
      });
      checkDone(nextE, solvedChecks, mistakes);
    } else {
      triggerHaptic('error');
      const m = mistakes + 1;
      setMistakes(m);
      setWrongOrderByEra((prev) => ({ ...prev, [eraId]: pickedOrder }));
    }
  };

  const pickCheck = (chkId: string, optId: string, correctId: string) => {
    if (solvedChecks.includes(chkId)) return;
    if (optId === correctId) {
      triggerHaptic('success');
      const nextC = [...solvedChecks, chkId];
      setSolvedChecks(nextC);
      setWrongCheckOpt((prev) => {
        const copy = { ...prev };
        delete copy[chkId];
        return copy;
      });
      checkDone(solvedEras, nextC, mistakes);
    } else {
      triggerHaptic('error');
      const m = mistakes + 1;
      setMistakes(m);
      setWrongCheckOpt((prev) => ({ ...prev, [chkId]: optId }));
    }
  };

  const reset = () => {
    setSolvedEras([]);
    setWrongOrderByEra({});
    setSolvedChecks([]);
    setWrongCheckOpt({});
    setMistakes(0);
    setCompletedFired(false);
  };

  // Display eras in mixed visual order so user actually orders them chronologically
  const displayOrderIds = ['islamic', 'assyrians', 'industrial', 'pharaohs', 'pacioli'];
  const orderedToShow = displayOrderIds
    .map((id) => config.eras.find((e) => e.id === id))
    .filter((e): e is NonNullable<typeof e> => Boolean(e));

  return (
    <div className="space-y-5">
      <LabMissionHeader
        title={tBi(config.missionTitle, isEn)}
        instruction={tBi(config.missionInstruction, isEn)}
        solvedCount={solvedCount}
        totalCount={totalCount}
      />

      <div className="space-y-3">
        {orderedToShow.map((era) => {
          const isSolved = solvedEras.includes(era.id);
          const wrongOrd = wrongOrderByEra[era.id];
          return (
            <div
              key={era.id}
              className={cn(
                'flex flex-col justify-between gap-3 rounded-[18px] border p-4 sm:flex-row sm:items-center',
                isSolved
                  ? 'border-[#10B981]/40 bg-[#F0FDF4]/60 dark:bg-[#071F18]/50'
                  : 'border-[#E2E8F0] bg-white dark:border-[#1E325C] dark:bg-[#0A1630]'
              )}
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#0A1630] dark:text-white">
                  {tBi(era.eraTitle, isEn)}
                </p>
                <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {tBi(era.achievementHint, isEn)}
                </p>
                {isSolved && (
                  <p className="mt-1.5 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                    ✓ #{era.correctOrder} — {tBi(era.whyOrder, isEn)}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((num) => {
                  const isRight = isSolved && era.correctOrder === num;
                  const isWrong = !isSolved && wrongOrd === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={isSolved}
                      onClick={() => assignEraOrder(era.id, num, era.correctOrder)}
                      className={cn(
                        'font-tabular flex h-11 w-11 items-center justify-center rounded-[12px] border text-sm font-bold transition-colors',
                        isRight
                          ? 'border-[#10B981] bg-[#10B981] text-white'
                          : isWrong
                          ? 'border-rose-400 bg-rose-50 text-rose-700'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white'
                      )}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Historical Concept Checks */}
      <div className="space-y-3">
        {config.checks.map((chk) => {
          const isSolved = solvedChecks.includes(chk.id);
          const wrongOpt = wrongCheckOpt[chk.id];
          return (
            <div
              key={chk.id}
              className={cn(
                'rounded-[18px] border p-4',
                isSolved
                  ? 'border-[#10B981]/40 bg-[#F0FDF4]/60 dark:bg-[#071F18]/50'
                  : 'border-[#E2E8F0] bg-white dark:border-[#1E325C] dark:bg-[#0A1630]'
              )}
            >
              <p className="text-sm font-bold text-[#0A1630] dark:text-white">
                {tBi(chk.prompt, isEn)}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {chk.options.map((opt) => {
                  const isRight = isSolved && opt.id === chk.correctOptionId;
                  const isWrong = !isSolved && wrongOpt === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isSolved}
                      onClick={() => pickCheck(chk.id, opt.id, chk.correctOptionId)}
                      className={cn(
                        'min-h-[44px] rounded-[12px] border px-3.5 py-2 text-start text-xs font-bold transition-colors',
                        isRight
                          ? 'border-[#10B981] bg-[#10B981] text-white'
                          : isWrong
                          ? 'border-rose-400 bg-rose-50 text-rose-700'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white'
                      )}
                    >
                      {tBi(opt.label, isEn)}
                    </button>
                  );
                })}
              </div>
              {isSolved && (
                <p className="mt-2 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                  ✓ {tBi(chk.whyRight, isEn)}
                </p>
              )}
              {wrongOpt && !isSolved && (
                <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {pick('إجابة غير دقيقة — راجع الشرح وجرّب خياراً آخر!', 'Try another option!')}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {solvedCount === totalCount && <LabSuccessFooter mistakes={mistakes} onReset={reset} />}
    </div>
  );
}

// =============================================================================
// 4. INTERACTIVE ACCOUNTING EQUATION BALANCE SCALE LAB (Lesson 7)
// =============================================================================
function EquationBalanceLab({
  config,
  onComplete,
}: {
  config: EquationScaleLabConfig;
  onComplete: (score: number) => void;
}) {
  const { isEn, pick } = useI18n();
  const [txIdx, setTxIdx] = useState(0);
  const [assetsInput, setAssetsInput] = useState('');
  const [liabInput, setLiabInput] = useState('');
  const [equityInput, setEquityInput] = useState('');
  const [solvedTxs, setSolvedTxs] = useState<string[]>([]);
  const [txError, setTxError] = useState<string | null>(null);

  const [challengeInput, setChallengeInput] = useState('');
  const [challengeSolved, setChallengeSolved] = useState(false);
  const [challengeError, setChallengeError] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [completedFired, setCompletedFired] = useState(false);

  const activeTx = config.transactions[txIdx];
  const parsedA = parseFlexibleNumber(assetsInput) ?? 0;
  const parsedL = parseFlexibleNumber(liabInput) ?? 0;
  const parsedE = parseFlexibleNumber(equityInput) ?? 0;
  const rightSide = parsedL + parsedE;
  const tiltDiff = Math.max(-10, Math.min(10, (rightSide - parsedA) / 2500));
  const visuallyBalanced = parsedA > 0 && parsedA === rightSide;

  const totalCount = config.transactions.length + 1;
  const solvedCount = solvedTxs.length + (challengeSolved ? 1 : 0);

  const verifyTx = () => {
    if (!activeTx) return;
    const a = parseFlexibleNumber(assetsInput);
    const l = parseFlexibleNumber(liabInput);
    const e = parseFlexibleNumber(equityInput);

    if (a === null || l === null || e === null) {
      setTxError(pick('اكتب الأرقام الثلاثة أولاً.', 'Please fill all three amounts first.'));
      triggerHaptic('error');
      return;
    }

    if (
      a === activeTx.expectedAssets &&
      l === activeTx.expectedLiabilities &&
      e === activeTx.expectedEquity
    ) {
      triggerHaptic('success');
      setTxError(null);
      const nextSolved = solvedTxs.includes(activeTx.id)
        ? solvedTxs
        : [...solvedTxs, activeTx.id];
      setSolvedTxs(nextSolved);

      if (txIdx < config.transactions.length - 1) {
        const nextIndex = txIdx + 1;
        setTxIdx(nextIndex);
        setAssetsInput('');
        setLiabInput('');
        setEquityInput('');
      }
      if (nextSolved.length === config.transactions.length && challengeSolved && !completedFired) {
        setCompletedFired(true);
        onComplete(calcScore(mistakes));
      }
    } else {
      triggerHaptic('error');
      setMistakes((m) => m + 1);
      setTxError(
        pick(
          `غير متوازن أو غير مطابق بعد (${a.toLocaleString('en-US')} ≠ ${l.toLocaleString('en-US')} + ${e.toLocaleString('en-US')}). التلميح: ${activeTx.hint.ar}`,
          `Not balanced/exact yet (${a.toLocaleString('en-US')} vs ${l.toLocaleString('en-US')} + ${e.toLocaleString('en-US')}). Hint: ${activeTx.hint.en}`
        )
      );
    }
  };

  const verifyChallenge = () => {
    const val = parseFlexibleNumber(challengeInput);
    if (val === config.solveChallenge.expectedEquity) {
      triggerHaptic('success');
      setChallengeSolved(true);
      setChallengeError(null);
      if (solvedTxs.length === config.transactions.length && !completedFired) {
        setCompletedFired(true);
        onComplete(calcScore(mistakes));
      }
    } else {
      triggerHaptic('error');
      setMistakes((m) => m + 1);
      setChallengeError(
        pick(
          'تذكر: حقوق الملكية = الأصول − الالتزامات. جرّب الطرح مجدداً!',
          'Remember: Equity = Assets − Liabilities. Subtract and try again!'
        )
      );
    }
  };

  const reset = () => {
    setTxIdx(0);
    setAssetsInput('');
    setLiabInput('');
    setEquityInput('');
    setSolvedTxs([]);
    setTxError(null);
    setChallengeInput('');
    setChallengeSolved(false);
    setChallengeError(null);
    setMistakes(0);
    setCompletedFired(false);
  };

  return (
    <div className="space-y-5">
      <LabMissionHeader
        title={tBi(config.missionTitle, isEn)}
        instruction={tBi(config.missionInstruction, isEn)}
        solvedCount={solvedCount}
        totalCount={totalCount}
      />

      {/* Interactive SVG Balance Scale */}
      <div className="rounded-[22px] border border-[#E2E8F0] bg-white p-4 sm:p-6 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3 dark:border-[#1E325C]">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2F6BFF]">
            <Scale className="h-4 w-4" />
            <span>{pick('ميزان معادلة الميزانية الحي', 'Live Accounting Equation Scale')}</span>
          </span>
          <span
            className={cn(
              'rounded-full px-3 py-1 text-xs font-bold',
              visuallyBalanced
                ? 'bg-[#10B981]/15 text-[#047857] dark:text-[#34D399]'
                : 'bg-[#F1F5F9] text-[#475569] dark:bg-[#070D1F] dark:text-[#CBD5E1]'
            )}
          >
            {visuallyBalanced
              ? pick('✓ المعادلة متزنة 100%', '✓ Equation 100% Balanced')
              : pick('أدخل القيم في المربعات بالأسفل', 'Enter values below to balance')}
          </span>
        </div>

        {/* SVG Beam Visualization */}
        <div className="mx-auto my-3 max-w-md">
          <svg viewBox="0 0 360 120" className="h-auto w-full" aria-hidden="true">
            <rect x="174" y="34" width="12" height="72" rx="6" fill="#94A3B8" opacity="0.5" />
            <rect x="125" y="102" width="110" height="10" rx="5" fill="#1E40AF" opacity="0.85" />
            <g
              style={{
                transformOrigin: '180px 38px',
                transform: `rotate(${tiltDiff}deg)`,
                transition: 'transform 300ms ease',
              }}
            >
              <line
                x1="45"
                y1="38"
                x2="315"
                y2="38"
                stroke={visuallyBalanced ? '#10B981' : '#2F6BFF'}
                strokeWidth="6"
                strokeLinecap="round"
              />
              <circle cx="180" cy="38" r="8" fill={visuallyBalanced ? '#10B981' : '#2F6BFF'} />
              {/* Left Pan (Assets or L+E) */}
              <rect
                x="15"
                y="54"
                width="95"
                height="34"
                rx="10"
                fill={visuallyBalanced ? '#ECFDF5' : '#EFF6FF'}
                stroke={visuallyBalanced ? '#10B981' : '#2F6BFF'}
                strokeWidth="2"
              />
              <text x="62" y="75" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0A1630">
                {(isEn ? parsedA : rightSide).toLocaleString('en-US')}
              </text>
              {/* Right Pan */}
              <rect
                x="250"
                y="54"
                width="95"
                height="34"
                rx="10"
                fill={visuallyBalanced ? '#ECFDF5' : '#EFF6FF'}
                stroke={visuallyBalanced ? '#10B981' : '#2F6BFF'}
                strokeWidth="2"
              />
              <text x="297" y="75" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0A1630">
                {(isEn ? rightSide : parsedA).toLocaleString('en-US')}
              </text>
            </g>
          </svg>
        </div>

        {/* Transaction Selector Pills */}
        <div className="mb-4 flex flex-wrap gap-2">
          {config.transactions.map((tx, idx) => {
            const done = solvedTxs.includes(tx.id);
            const active = txIdx === idx;
            return (
              <button
                key={tx.id}
                type="button"
                onClick={() => {
                  setTxIdx(idx);
                  setTxError(null);
                  if (done) {
                    setAssetsInput(String(tx.expectedAssets));
                    setLiabInput(String(tx.expectedLiabilities));
                    setEquityInput(String(tx.expectedEquity));
                  } else {
                    setAssetsInput('');
                    setLiabInput('');
                    setEquityInput('');
                  }
                }}
                className={cn(
                  'min-h-[42px] rounded-full border px-3.5 text-xs font-bold transition-all',
                  active
                    ? 'border-[#2F6BFF] bg-[#2F6BFF] text-white'
                    : done
                    ? 'border-[#10B981] bg-[#10B981]/12 text-[#047857] dark:text-[#34D399]'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#475569] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#CBD5E1]'
                )}
              >
                {done ? '✓ ' : ''}
                {tBi(tx.stepLabel, isEn)}
              </button>
            );
          })}
        </div>

        {activeTx && (
          <div className="rounded-[18px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-[#1E325C] dark:bg-[#070D1F]">
            <p className="text-sm font-bold leading-relaxed text-[#0A1630] dark:text-white">
              {tBi(activeTx.story, isEn)}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#047857] dark:text-[#34D399]">
                  {pick('الأصول (د.أ)', 'Assets (JOD)')}
                </label>
                <Input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={assetsInput}
                  onChange={(e) => setAssetsInput(e.target.value)}
                  placeholder={String(activeTx.expectedAssets)}
                  className="font-tabular min-h-[46px] text-base font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#B45309] dark:text-[#FBBF24]">
                  {pick('الالتزامات (د.أ)', 'Liabilities (JOD)')}
                </label>
                <Input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={liabInput}
                  onChange={(e) => setLiabInput(e.target.value)}
                  placeholder={String(activeTx.expectedLiabilities)}
                  className="font-tabular min-h-[46px] text-base font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#2F6BFF]">
                  {pick('حقوق الملكية (د.أ)', 'Owners’ Equity (JOD)')}
                </label>
                <Input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  value={equityInput}
                  onChange={(e) => setEquityInput(e.target.value)}
                  placeholder={String(activeTx.expectedEquity)}
                  className="font-tabular min-h-[46px] text-base font-bold"
                />
              </div>
            </div>

            {txError && (
              <p className="mt-3 rounded-[12px] bg-rose-50 p-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">
                {txError}
              </p>
            )}

            {solvedTxs.includes(activeTx.id) && !txError && (
              <p className="mt-3 rounded-[12px] bg-[#ECFDF5] p-2.5 text-xs font-semibold text-[#047857] dark:bg-[#071F18] dark:text-[#34D399]">
                ✓ {tBi(activeTx.whyBalanced, isEn)}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {pick('صيغة المعادلة:', 'Formula:')}{' '}
                <strong className="font-tabular">
                  {parsedA.toLocaleString('en-US')} = {parsedL.toLocaleString('en-US')} +{' '}
                  {parsedE.toLocaleString('en-US')}
                </strong>
              </p>
              <Button type="button" onClick={verifyTx} className="min-h-[44px] px-6 font-bold">
                {pick('فحص توازن المعادلة', 'Check Equation Balance')}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Solve-For-Equity Challenge */}
      <div
        className={cn(
          'rounded-[20px] border p-4 sm:p-5',
          challengeSolved
            ? 'border-[#10B981]/40 bg-[#F0FDF4]/60 dark:bg-[#071F18]/50'
            : 'border-[#E2E8F0] bg-white dark:border-[#1E325C] dark:bg-[#0A1630]'
        )}
      >
        <p className="text-sm font-bold text-[#0A1630] dark:text-white">
          {tBi(config.solveChallenge.prompt, isEn)}
        </p>
        <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <Input
            type="text"
            inputMode="numeric"
            dir="ltr"
            disabled={challengeSolved}
            value={challengeInput}
            onChange={(e) => setChallengeInput(e.target.value)}
            placeholder="32000"
            className="font-tabular min-h-[46px] text-base font-bold sm:max-w-[220px]"
          />
          <Button
            type="button"
            disabled={challengeSolved}
            onClick={verifyChallenge}
            className="min-h-[44px] font-bold"
          >
            {challengeSolved
              ? pick('✓ صحيح (32,000 د.أ)', '✓ Verified (32,000 JOD)')
              : pick('تحقق من صافي الأصول', 'Verify Equity')}
          </Button>
        </div>
        {challengeError && (
          <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
            {challengeError}
          </p>
        )}
        {challengeSolved && (
          <p className="mt-2 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
            ✓ {tBi(config.solveChallenge.explanation, isEn)}
          </p>
        )}
      </div>

      {solvedCount === totalCount && <LabSuccessFooter mistakes={mistakes} onReset={reset} />}
    </div>
  );
}

// =============================================================================
// 5. CASE AUDIT LAB (Lesson 8)
// =============================================================================
function CaseAuditLab({
  config,
  onComplete,
}: {
  config: CaseAuditLabConfig;
  onComplete: (score: number) => void;
}) {
  const { isEn, pick } = useI18n();
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [wrongOptionByCase, setWrongOptionByCase] = useState<Record<string, string>>({});
  const [mistakes, setMistakes] = useState(0);
  const [completedFired, setCompletedFired] = useState(false);

  const pickOption = (caseId: string, chosenId: string, correctId: string) => {
    if (solvedIds.includes(caseId)) return;
    if (chosenId === correctId) {
      triggerHaptic('success');
      const next = [...solvedIds, caseId];
      setSolvedIds(next);
      setWrongOptionByCase((prev) => {
        const copy = { ...prev };
        delete copy[caseId];
        return copy;
      });
      if (next.length === config.cases.length && !completedFired) {
        setCompletedFired(true);
        onComplete(calcScore(mistakes));
      }
    } else {
      triggerHaptic('error');
      setMistakes((m) => m + 1);
      setWrongOptionByCase((prev) => ({ ...prev, [caseId]: chosenId }));
    }
  };

  const reset = () => {
    setSolvedIds([]);
    setWrongOptionByCase({});
    setMistakes(0);
    setCompletedFired(false);
  };

  return (
    <div className="space-y-4">
      <LabMissionHeader
        title={tBi(config.missionTitle, isEn)}
        instruction={tBi(config.missionInstruction, isEn)}
        solvedCount={solvedIds.length}
        totalCount={config.cases.length}
      />

      <div className="space-y-3">
        {config.cases.map((c, i) => {
          const isSolved = solvedIds.includes(c.id);
          const wrongId = wrongOptionByCase[c.id];
          return (
            <div
              key={c.id}
              className={cn(
                'rounded-[20px] border p-4 sm:p-5',
                isSolved
                  ? 'border-[#10B981]/40 bg-[#F0FDF4]/60 dark:bg-[#071F18]/50'
                  : 'border-[#E2E8F0] bg-white dark:border-[#1E325C] dark:bg-[#0A1630]'
              )}
            >
              <span className="font-tabular rounded-full bg-[#2F6BFF]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#2F6BFF]">
                {pick(`الحالة ${i + 1}`, `Case ${i + 1}`)}
              </span>
              <p className="mt-2 text-sm font-bold leading-relaxed text-[#0A1630] dark:text-white">
                {tBi(c.scenario, isEn)}
              </p>
              <p className="mt-1 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                {tBi(c.question, isEn)}
              </p>

              <div className="mt-3 flex flex-col gap-2">
                {c.options.map((opt) => {
                  const isRight = isSolved && opt.id === c.correctOptionId;
                  const isWrong = !isSolved && wrongId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isSolved}
                      onClick={() => pickOption(c.id, opt.id, c.correctOptionId)}
                      className={cn(
                        'flex min-h-[46px] items-center justify-between gap-2 rounded-[12px] border px-3.5 py-2.5 text-start text-xs font-bold transition-colors sm:text-sm',
                        isRight
                          ? 'border-[#10B981] bg-[#10B981] text-white'
                          : isWrong
                          ? 'border-rose-400 bg-rose-50 text-rose-700'
                          : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white'
                      )}
                    >
                      <span>{tBi(opt.label, isEn)}</span>
                    </button>
                  );
                })}
              </div>

              {wrongId && !isSolved && (
                <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {pick('تعارض مع الفروض المحاسبية — اختر المعالجة السليمة!', 'Conflicts with accounting assumptions — try again!')}
                </p>
              )}
              {isSolved && (
                <p className="mt-2 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                  ✓ {tBi(c.whyRight, isEn)}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {solvedIds.length === config.cases.length && (
        <LabSuccessFooter mistakes={mistakes} onReset={reset} />
      )}
    </div>
  );
}

// =============================================================================
// 6. NUMERIC & DECISION CASES LAB (Lessons 9, 10)
// =============================================================================
function NumericDecisionLab({
  config,
  onComplete,
}: {
  config: NumericAndCasesLabConfig;
  onComplete: (score: number) => void;
}) {
  const { isEn, pick } = useI18n();
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [solvedNumeric, setSolvedNumeric] = useState<string[]>([]);
  const [numericErr, setNumericErr] = useState<Record<string, string>>({});
  const [solvedDecisions, setSolvedDecisions] = useState<string[]>([]);
  const [wrongDecOpt, setWrongDecOpt] = useState<Record<string, string>>({});
  const [mistakes, setMistakes] = useState(0);
  const [completedFired, setCompletedFired] = useState(false);

  const totalCount = config.numericTasks.length + config.decisionTasks.length;
  const solvedCount = solvedNumeric.length + solvedDecisions.length;

  const checkDone = (nextN: string[], nextD: string[], nextM: number) => {
    if (nextN.length + nextD.length === totalCount && !completedFired) {
      setCompletedFired(true);
      onComplete(calcScore(nextM));
    }
  };

  const checkNumeric = (taskId: string, expected: number, hint: BiText) => {
    if (solvedNumeric.includes(taskId)) return;
    const val = parseFlexibleNumber(inputs[taskId] || '');
    if (val === expected) {
      triggerHaptic('success');
      const nextN = [...solvedNumeric, taskId];
      setSolvedNumeric(nextN);
      setNumericErr((prev) => {
        const copy = { ...prev };
        delete copy[taskId];
        return copy;
      });
      checkDone(nextN, solvedDecisions, mistakes);
    } else {
      triggerHaptic('error');
      const m = mistakes + 1;
      setMistakes(m);
      setNumericErr((prev) => ({
        ...prev,
        [taskId]: `${pick('تلميح:', 'Hint:')} ${tBi(hint, isEn)}`,
      }));
    }
  };

  const pickDecision = (decId: string, optId: string, correctId: string) => {
    if (solvedDecisions.includes(decId)) return;
    if (optId === correctId) {
      triggerHaptic('success');
      const nextD = [...solvedDecisions, decId];
      setSolvedDecisions(nextD);
      setWrongDecOpt((prev) => {
        const copy = { ...prev };
        delete copy[decId];
        return copy;
      });
      checkDone(solvedNumeric, nextD, mistakes);
    } else {
      triggerHaptic('error');
      const m = mistakes + 1;
      setMistakes(m);
      setWrongDecOpt((prev) => ({ ...prev, [decId]: optId }));
    }
  };

  const reset = () => {
    setInputs({});
    setSolvedNumeric([]);
    setNumericErr({});
    setSolvedDecisions([]);
    setWrongDecOpt({});
    setMistakes(0);
    setCompletedFired(false);
  };

  return (
    <div className="space-y-4">
      <LabMissionHeader
        title={tBi(config.missionTitle, isEn)}
        instruction={tBi(config.missionInstruction, isEn)}
        solvedCount={solvedCount}
        totalCount={totalCount}
      />

      {config.numericTasks.map((task) => {
        const isSolved = solvedNumeric.includes(task.id);
        const err = numericErr[task.id];
        return (
          <div
            key={task.id}
            className={cn(
              'rounded-[20px] border p-4 sm:p-5',
              isSolved
                ? 'border-[#10B981]/40 bg-[#F0FDF4]/60 dark:bg-[#071F18]/50'
                : 'border-[#E2E8F0] bg-white dark:border-[#1E325C] dark:bg-[#0A1630]'
            )}
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-[#2F6BFF]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#2F6BFF]">
              {tBi(task.badge, isEn)}
            </span>
            <p className="mt-2 text-sm font-bold leading-relaxed text-[#0A1630] dark:text-white">
              {tBi(task.scenario, isEn)}
            </p>

            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-end">
              <div className="sm:w-56">
                <label className="mb-1 block text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                  {tBi(task.inputLabel, isEn)}
                </label>
                <Input
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  disabled={isSolved}
                  value={inputs[task.id] || ''}
                  onChange={(e) =>
                    setInputs((prev) => ({ ...prev, [task.id]: e.target.value }))
                  }
                  placeholder="0"
                  className="font-tabular min-h-[46px] text-base font-bold"
                />
              </div>
              <Button
                type="button"
                disabled={isSolved}
                onClick={() => checkNumeric(task.id, task.expectedValue, task.hint)}
                className="min-h-[46px] font-bold"
              >
                {isSolved
                  ? `✓ ${task.expectedValue.toLocaleString('en-US')} ${tBi(task.unitLabel, isEn)}`
                  : pick('اعتماد الرقم', 'Verify Amount')}
              </Button>
            </div>

            {err && (
              <p className="mt-2.5 flex items-start gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{err}</span>
              </p>
            )}
            {isSolved && (
              <p className="mt-2.5 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                ✓ {tBi(task.whyRight, isEn)}
              </p>
            )}
          </div>
        );
      })}

      {config.decisionTasks.map((dec) => {
        const isSolved = solvedDecisions.includes(dec.id);
        const wrongId = wrongDecOpt[dec.id];
        return (
          <div
            key={dec.id}
            className={cn(
              'rounded-[20px] border p-4 sm:p-5',
              isSolved
                ? 'border-[#10B981]/40 bg-[#F0FDF4]/60 dark:bg-[#071F18]/50'
                : 'border-[#E2E8F0] bg-white dark:border-[#1E325C] dark:bg-[#0A1630]'
            )}
          >
            <span className="inline-flex rounded-full bg-[#2F6BFF]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#2F6BFF]">
              {tBi(dec.badge, isEn)}
            </span>
            <p className="mt-2 text-sm font-bold leading-relaxed text-[#0A1630] dark:text-white">
              {tBi(dec.scenario, isEn)}
            </p>
            <div className="mt-3 flex flex-col gap-2">
              {dec.options.map((opt) => {
                const isRight = isSolved && opt.id === dec.correctOptionId;
                const isWrong = !isSolved && wrongId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isSolved}
                    onClick={() => pickDecision(dec.id, opt.id, dec.correctOptionId)}
                    className={cn(
                      'min-h-[46px] rounded-[12px] border px-3.5 py-2.5 text-start text-xs font-bold transition-colors sm:text-sm',
                      isRight
                        ? 'border-[#10B981] bg-[#10B981] text-white'
                        : isWrong
                        ? 'border-rose-400 bg-rose-50 text-rose-700'
                        : 'border-[#CBD5E1] bg-[#F8FAFC] text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white'
                    )}
                  >
                    {tBi(opt.label, isEn)}
                  </button>
                );
              })}
            </div>
            {wrongId && !isSolved && (
              <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                {pick('اختر المبدأ أو السياسة الصحيحة لحماية دقة القوائم!', 'Pick the option aligned with accounting rules!')}
              </p>
            )}
            {isSolved && (
              <p className="mt-2 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                ✓ {tBi(dec.whyRight, isEn)}
              </p>
            )}
          </div>
        );
      })}

      {solvedCount === totalCount && <LabSuccessFooter mistakes={mistakes} onReset={reset} />}
    </div>
  );
}

// =============================================================================
// 7. DOCS, LEDGERS & CHART OF ACCOUNTS 1-5 LAB (Lesson 11)
// =============================================================================
function CoaAndDocsBuilderLab({
  config,
  onComplete,
}: {
  config: CoaDocsLabConfig;
  onComplete: (score: number) => void;
}) {
  const { isEn, pick } = useI18n();
  const [solvedDocs, setSolvedDocs] = useState<string[]>([]);
  const [wrongDocCat, setWrongDocCat] = useState<Record<string, string>>({});

  const [rowGroup, setRowGroup] = useState<Record<string, '1' | '2' | '3' | '4' | '5'>>({});
  const [rowSide, setRowSide] = useState<Record<string, 'debit' | 'credit'>>({});
  const [solvedRows, setSolvedRows] = useState<string[]>([]);
  const [rowError, setRowError] = useState<Record<string, string>>({});

  const [mistakes, setMistakes] = useState(0);
  const [completedFired, setCompletedFired] = useState(false);

  const totalCount = config.docItems.length + config.coaRows.length;
  const solvedCount = solvedDocs.length + solvedRows.length;

  const docCategories: Array<{
    id: CoaDocsLabConfig['docItems'][number]['correctCategory'];
    label: BiText;
  }> = [
    { id: 'external-doc', label: { ar: 'مستند خارجي (أعلى حجية)', en: 'External Doc (Strongest)' } },
    { id: 'internal-doc', label: { ar: 'مستند داخلي', en: 'Internal Doc' } },
    { id: 'mandatory-book', label: { ar: 'دفتر إلزامي قانوناً', en: 'Mandatory Ledger' } },
    { id: 'auxiliary-book', label: { ar: 'دفتر مساعد (اختياري)', en: 'Auxiliary Book' } },
  ];

  const checkDone = (nextD: string[], nextR: string[], nextM: number) => {
    if (nextD.length + nextR.length === totalCount && !completedFired) {
      setCompletedFired(true);
      onComplete(calcScore(nextM));
    }
  };

  const pickDocCategory = (
    itemId: string,
    chosen: CoaDocsLabConfig['docItems'][number]['correctCategory'],
    correct: CoaDocsLabConfig['docItems'][number]['correctCategory']
  ) => {
    if (solvedDocs.includes(itemId)) return;
    if (chosen === correct) {
      triggerHaptic('success');
      const nextD = [...solvedDocs, itemId];
      setSolvedDocs(nextD);
      setWrongDocCat((prev) => {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      });
      checkDone(nextD, solvedRows, mistakes);
    } else {
      triggerHaptic('error');
      const m = mistakes + 1;
      setMistakes(m);
      setWrongDocCat((prev) => ({ ...prev, [itemId]: chosen }));
    }
  };

  const verifyCoaRow = (row: CoaDocsLabConfig['coaRows'][number]) => {
    if (solvedRows.includes(row.id)) return;
    const g = rowGroup[row.id];
    const s = rowSide[row.id];
    if (!g || !s) {
      setRowError((prev) => ({
        ...prev,
        [row.id]: pick('اختر رقم المجموعة (1-5) والطبيعة (مدين/دائن).', 'Select group (1-5) and normal balance.'),
      }));
      triggerHaptic('error');
      return;
    }
    if (g === row.expectedGroup && s === row.expectedNormalBalance) {
      triggerHaptic('success');
      const nextR = [...solvedRows, row.id];
      setSolvedRows(nextR);
      setRowError((prev) => {
        const copy = { ...prev };
        delete copy[row.id];
        return copy;
      });
      checkDone(solvedDocs, nextR, mistakes);
    } else {
      triggerHaptic('error');
      const m = mistakes + 1;
      setMistakes(m);
      setRowError((prev) => ({
        ...prev,
        [row.id]: pick(
          'راجع الدليل الخماسي: 1 أصول (مدينة) | 2 مطلوبات (دائنة) | 3 حقوق ملكية (دائنة) | 4 إيرادات (دائنة) | 5 مصروفات (مدينة).',
          'Check 1-5 order: 1 Assets (Dr) | 2 Liabilities (Cr) | 3 Equity (Cr) | 4 Revenues (Cr) | 5 Expenses (Dr).'
        ),
      }));
    }
  };

  const reset = () => {
    setSolvedDocs([]);
    setWrongDocCat({});
    setRowGroup({});
    setRowSide({});
    setSolvedRows([]);
    setRowError({});
    setMistakes(0);
    setCompletedFired(false);
  };

  return (
    <div className="space-y-5">
      <LabMissionHeader
        title={tBi(config.missionTitle, isEn)}
        instruction={tBi(config.missionInstruction, isEn)}
        solvedCount={solvedCount}
        totalCount={totalCount}
      />

      {/* Part A: Documents & Books */}
      <div className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <h4 className="text-sm font-bold text-[#0A1630] dark:text-white">
          {pick(
            'القسم (أ): صنّف المستندات والدفاتر القانونية والمساعدة',
            'Part A: Classify Documents & Mandatory/Auxiliary Books'
          )}
        </h4>
        <div className="mt-3 space-y-3">
          {config.docItems.map((item) => {
            const isSolved = solvedDocs.includes(item.id);
            const wrong = wrongDocCat[item.id];
            return (
              <div
                key={item.id}
                className={cn(
                  'rounded-[16px] border p-3.5',
                  isSolved
                    ? 'border-[#10B981]/40 bg-[#F0FDF4]/60 dark:bg-[#071F18]/50'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E325C] dark:bg-[#070D1F]'
                )}
              >
                <p className="text-xs font-bold text-[#0A1630] sm:text-sm dark:text-white">
                  {tBi(item.label, isEn)}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {docCategories.map((cat) => {
                    const isRight = isSolved && cat.id === item.correctCategory;
                    const isWrong = !isSolved && wrong === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        disabled={isSolved}
                        onClick={() => pickDocCategory(item.id, cat.id, item.correctCategory)}
                        className={cn(
                          'min-h-[42px] rounded-[11px] border px-3 text-xs font-bold transition-colors',
                          isRight
                            ? 'border-[#10B981] bg-[#10B981] text-white'
                            : isWrong
                            ? 'border-rose-400 bg-rose-50 text-rose-700'
                            : 'border-[#CBD5E1] bg-white text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-white'
                        )}
                      >
                        {tBi(cat.label, isEn)}
                      </button>
                    );
                  })}
                </div>
                {isSolved && (
                  <p className="mt-2 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                    ✓ {tBi(item.whyRight, isEn)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Part B: Interactive Chart of Accounts Coding Table (1-5) */}
      <div className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <h4 className="text-sm font-bold text-[#0A1630] dark:text-white">
          {pick(
            'القسم (ب): ترميز دليل الحسابات الخماسي (1 إلى 5) وطبيعة كل حساب',
            'Part B: Code Each Account Into Groups (1–5) & Normal Balance (Dr/Cr)'
          )}
        </h4>
        <div className="mt-3 space-y-3">
          {config.coaRows.map((row) => {
            const isSolved = solvedRows.includes(row.id);
            const gVal = rowGroup[row.id];
            const sVal = rowSide[row.id];
            const err = rowError[row.id];
            return (
              <div
                key={row.id}
                className={cn(
                  'rounded-[16px] border p-3.5',
                  isSolved
                    ? 'border-[#10B981]/40 bg-[#F0FDF4]/60 dark:bg-[#071F18]/50'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E325C] dark:bg-[#070D1F]'
                )}
              >
                <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0A1630] dark:text-white">
                      {tBi(row.accountName, isEn)}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {tBi(row.exampleHint, isEn)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={pick('رقم مجموعة الحساب', 'Account Group Number')}
                      disabled={isSolved}
                      value={gVal || ''}
                      onChange={(e) =>
                        setRowGroup((prev) => ({
                          ...prev,
                          [row.id]: e.target.value as '1' | '2' | '3' | '4' | '5',
                        }))
                      }
                      className="min-h-[44px] rounded-[11px] border border-[#CBD5E1] bg-white px-3 text-xs font-bold text-[#0A1630] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-white"
                    >
                      <option value="">{pick('اختر المجموعة (1–5)', 'Pick Group (1–5)')}</option>
                      <option value="1">{pick('1. الأصول', '1. Assets')}</option>
                      <option value="2">{pick('2. المطلوبات / الالتزامات', '2. Liabilities')}</option>
                      <option value="3">{pick('3. حقوق الملكية', '3. Owners’ Equity')}</option>
                      <option value="4">{pick('4. الإيرادات', '4. Revenues')}</option>
                      <option value="5">{pick('5. المصروفات', '5. Expenses')}</option>
                    </select>

                    <div className="grid grid-cols-2 gap-1 rounded-[11px] border border-[#CBD5E1] bg-white p-1 dark:border-[#1E325C] dark:bg-[#0A1630]">
                      {(['debit', 'credit'] as const).map((side) => (
                        <button
                          key={side}
                          type="button"
                          disabled={isSolved}
                          onClick={() =>
                            setRowSide((prev) => ({ ...prev, [row.id]: side }))
                          }
                          className={cn(
                            'min-h-[36px] rounded-[8px] px-2.5 text-xs font-bold transition-colors',
                            sVal === side
                              ? 'bg-[#2F6BFF] text-white'
                              : 'text-[#475569] hover:bg-[#F1F5F9] dark:text-[#CBD5E1]'
                          )}
                        >
                          {side === 'debit'
                            ? pick('مدين', 'Debit')
                            : pick('دائن', 'Credit')}
                        </button>
                      ))}
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      disabled={isSolved}
                      onClick={() => verifyCoaRow(row)}
                      className="min-h-[44px] font-bold"
                    >
                      {isSolved ? pick('✓ معتمد', '✓ Verified') : pick('تثبيت', 'Check')}
                    </Button>
                  </div>
                </div>

                {err && (
                  <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {err}
                  </p>
                )}
                {isSolved && (
                  <p className="mt-2 text-xs font-semibold text-[#047857] dark:text-[#34D399]">
                    ✓ {tBi(row.whyRight, isEn)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {solvedCount === totalCount && <LabSuccessFooter mistakes={mistakes} onReset={reset} />}
    </div>
  );
}

// =============================================================================
// MAIN DISPATCHER
// =============================================================================
export function InteractiveLabEngine({
  config,
  onComplete,
}: {
  config: GuidedLabConfig;
  onComplete: (scorePct: number) => void;
}) {
  switch (config.kind) {
    case 'buckets':
      return <BucketClassifierLab config={config} onComplete={onComplete} />;
    case 'two-step-users':
      return <TwoStepUsersLab config={config} onComplete={onComplete} />;
    case 'timeline':
      return <TimelineBuilderLab config={config} onComplete={onComplete} />;
    case 'equation-scale':
      return <EquationBalanceLab config={config} onComplete={onComplete} />;
    case 'case-audit':
      return <CaseAuditLab config={config} onComplete={onComplete} />;
    case 'numeric-and-cases':
      return <NumericDecisionLab config={config} onComplete={onComplete} />;
    case 'coa-docs':
      return <CoaAndDocsBuilderLab config={config} onComplete={onComplete} />;
  }
}
