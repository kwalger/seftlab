'use client';

import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  FileSpreadsheet,
  FlaskConical,
  ListChecks,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  BiText,
  UNIT1_GUIDED_MODULES,
} from '@/lib/labs/accounting/unit1-guided-data';
import { useGuidedUnit1Store } from '@/lib/labs/accounting/unit1-guided-store';
import { useAppStore } from '@/store/use-app-store';
import { useI18n } from '@/lib/i18n';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { InteractiveLabEngine } from '@/components/labs/accounting/guided-lab/interactive-lab-engines';
import { cn } from '@/lib/utils';

function tBi(text: BiText, isEn: boolean): string {
  return isEn ? text.en : text.ar;
}

export function Unit1GuidedLab({
  onOpenExcelSandbox,
}: {
  onOpenExcelSandbox?: () => void;
}) {
  const { isEn, pick } = useI18n();
  const { awardLabXp } = useAppStore();
  const {
    activeLessonId,
    activePhase,
    completedLessons,
    lessonScores,
    setActiveLesson,
    setActivePhase,
    markLessonCompleted,
    resetProgress,
  } = useGuidedUnit1Store();

  const [lessonDrawerOpen, setLessonDrawerOpen] = useState(false);
  const [academicExpanded, setAcademicExpanded] = useState(true);
  const topAnchorRef = useRef<HTMLDivElement | null>(null);

  const activeLesson =
    UNIT1_GUIDED_MODULES.find((m) => m.id === activeLessonId) ||
    UNIT1_GUIDED_MODULES[0];

  const isCompleted = completedLessons.includes(activeLesson.id);
  const nextLesson = UNIT1_GUIDED_MODULES.find(
    (m) => m.id === activeLesson.id + 1
  );

  const ForwardArrow = isEn ? ArrowRight : ArrowLeft;
  const completedCount = completedLessons.length;
  const totalLessons = UNIT1_GUIDED_MODULES.length;
  const progressPct = Math.round((completedCount / totalLessons) * 100);

  const scrollToTop = () => {
    if (topAnchorRef.current) {
      topAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectLesson = (id: number) => {
    setActiveLesson(id, 'explain');
    setLessonDrawerOpen(false);
    scrollToTop();
  };

  const handleGoToPractice = () => {
    setActivePhase('practice');
    scrollToTop();
  };

  const handleLessonComplete = (scorePct: number) => {
    const firstTime = !completedLessons.includes(activeLesson.id);
    markLessonCompleted(activeLesson.id, scorePct);
    if (firstTime) {
      awardLabXp(
        'accounting',
        activeLesson.xpReward,
        `إتمام الدرس ${activeLesson.id} في مختبر الوحدة 1 (${activeLesson.shortTitle.ar})`
      );
      toast.success(
        pick(
          `أحسنت! تم اجتياز المختبر بنجاح (+${activeLesson.xpReward} XP)`,
          `Great job! Lab completed (+${activeLesson.xpReward} XP)`
        )
      );
    } else {
      toast.success(
        pick(
          `تم تحديث نتيجتك في المختبر: ${scorePct}%`,
          `Updated lab accuracy score: ${scorePct}%`
        )
      );
    }
  };

  const renderLessonRailList = () => (
    <div className="space-y-1.5">
      {UNIT1_GUIDED_MODULES.map((mod) => {
        const done = completedLessons.includes(mod.id);
        const active = mod.id === activeLesson.id;
        const bestScore = lessonScores[mod.id];

        return (
          <button
            key={mod.id}
            type="button"
            onClick={() => handleSelectLesson(mod.id)}
            className={cn(
              'flex min-h-[48px] w-full items-center justify-between gap-2 rounded-[14px] border px-3 py-2 text-start transition-all',
              active
                ? 'border-[#2F6BFF] bg-[#EFF6FF] text-[#1E40AF] shadow-xs dark:border-[#2F6BFF] dark:bg-[#0F1E3E] dark:text-white'
                : done
                ? 'border-[#10B981]/30 bg-[#F0FDF4]/60 text-[#0A1630] hover:border-[#10B981] dark:bg-[#071F18]/40 dark:text-[#E2E8F0]'
                : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#2F6BFF]/40 dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#CBD5E1]'
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className={cn(
                  'font-tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                  active
                    ? 'bg-[#2F6BFF] text-white'
                    : done
                    ? 'bg-[#10B981] text-white'
                    : 'bg-[#F1F5F9] text-[#475569] dark:bg-[#070D1F] dark:text-[#CBD5E1]'
                )}
              >
                {done ? '✓' : mod.id}
              </span>
              <span className="truncate text-xs font-bold">
                {tBi(mod.shortTitle, isEn)}
              </span>
            </span>

            {bestScore !== undefined && (
              <span className="font-tabular shrink-0 rounded-full bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-bold text-[#047857] dark:text-[#34D399]">
                {bestScore}%
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div ref={topAnchorRef} className="space-y-4">
      {/* Unit 1 Progress Overview Banner */}
      <div className="rounded-[24px] border border-[#E2E8F0] bg-white p-4 shadow-xs sm:p-6 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-[11px] font-bold text-[#2F6BFF]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {pick(
                  'الوحدة 1 · اشرح لي ببساطة ثم طبّق عملياً',
                  'Unit 1 · Explain Simply, Then Practice Hands-On'
                )}
              </span>
            </span>
            <h1 className="mt-2 text-lg font-bold text-[#0A1630] sm:text-2xl dark:text-white">
              {pick(
                'مختبر الإطار النظري والمفاهيمي للمحاسبة (11 درساً وتطبيقاً)',
                'Unit 1 Guided Accounting Lab (11 Interactive Modules)'
              )}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLessonDrawerOpen(true)}
              className="min-h-[44px] gap-2 lg:hidden"
            >
              <ListChecks className="h-4 w-4 text-[#2F6BFF]" />
              <span>
                {pick(
                  `الدروس (${activeLesson.id}/${totalLessons})`,
                  `Modules (${activeLesson.id}/${totalLessons})`
                )}
              </span>
            </Button>

            {completedCount > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetProgress}
                className="min-h-[40px] gap-1.5 text-xs text-[#64748B] hover:text-[#0A1630] dark:text-[#94A3B8]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{pick('إعادة التقدم', 'Reset')}</span>
              </Button>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#F1F5F9] dark:bg-[#070D1F]">
            <div
              className="h-full rounded-full bg-gradient-to-l from-[#10B981] to-[#2F6BFF] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="font-tabular shrink-0 text-xs font-bold text-[#0A1630] dark:text-white">
            {completedCount} / {totalLessons} ({progressPct}%)
          </span>
        </div>
      </div>

      {/* Responsive 2-Column Main Workspace */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
        {/* Desktop Sticky Lesson Rail */}
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:w-72 lg:shrink-0">
          <div className="rounded-[24px] border border-[#E2E8F0] bg-white p-3.5 shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]">
            <p className="mb-2.5 px-1 text-xs font-bold text-[#64748B] dark:text-[#94A3B8]">
              {pick('محاور الوحدة 1 (11 درساً عملياً)', 'Unit 1 Curriculum (11 Labs)')}
            </p>
            {renderLessonRailList()}
          </div>
        </aside>

        {/* Active Lesson & Lab Stage */}
        <div className="min-w-0 flex-1 space-y-4">
          <div className="rounded-[24px] border border-[#E2E8F0] bg-white p-4 shadow-xs sm:p-6 dark:border-[#1E325C] dark:bg-[#0A1630]">
            {/* Lesson Title + XP Pill */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4 dark:border-[#1E325C]">
              <div className="flex items-start gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[#EFF6FF] text-2xl dark:bg-[#0F1E3E]">
                  {activeLesson.emoji}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-tabular rounded-full bg-[#2F6BFF]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#2F6BFF]">
                      {pick(`الدرس ${activeLesson.id} من ${totalLessons}`, `Module ${activeLesson.id} of ${totalLessons}`)}
                    </span>
                    <span className="font-tabular rounded-full bg-[#F59E0B]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#B45309] dark:text-[#FBBF24]">
                      +{activeLesson.xpReward} XP
                    </span>
                    {isCompleted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#047857] dark:text-[#34D399]">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>{pick('منجز', 'Completed')}</span>
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-lg font-bold text-[#0A1630] sm:text-2xl dark:text-white">
                    {tBi(activeLesson.title, isEn)}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B] sm:text-sm dark:text-[#94A3B8]">
                    {tBi(activeLesson.subtitle, isEn)}
                  </p>
                </div>
              </div>
            </div>

            {/* Clean 2-Step Phase Switcher */}
            <div
              role="tablist"
              aria-label={pick('مراحل الدرس', 'Lesson Phases')}
              data-testid="guided-phase-switcher"
              className="mt-4 grid grid-cols-2 gap-2 rounded-[16px] bg-[#F1F5F9] p-1.5 dark:bg-[#070D1F]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activePhase === 'explain'}
                onClick={() => setActivePhase('explain')}
                className={cn(
                  'flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] px-3 py-2 text-xs font-bold transition-all sm:text-sm',
                  activePhase === 'explain'
                    ? 'bg-white text-[#1E40AF] shadow-xs dark:bg-[#0A1630] dark:text-white'
                    : 'text-[#64748B] hover:text-[#0A1630] dark:text-[#94A3B8] dark:hover:text-white'
                )}
              >
                <BookOpen className="h-4 w-4 shrink-0 text-[#2F6BFF]" />
                <span className="truncate">
                  {pick('1. الشرح كأنك طفل', '1. Simple Story (ELI5)')}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activePhase === 'practice'}
                onClick={() => setActivePhase('practice')}
                className={cn(
                  'flex min-h-[46px] items-center justify-center gap-2 rounded-[12px] px-3 py-2 text-xs font-bold transition-all sm:text-sm',
                  activePhase === 'practice'
                    ? 'bg-[#2F6BFF] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#0A1630] dark:text-[#94A3B8] dark:hover:text-white'
                )}
              >
                <FlaskConical className="h-4 w-4 shrink-0" />
                <span className="truncate">
                  {pick('2. طبّق عملياً الآن', '2. Hands-On Practice')}
                </span>
              </button>
            </div>

            {/* PHASE 1: EXPLAIN LIKE A CHILD + ACADEMIC SUMMARY */}
            {activePhase === 'explain' ? (
              <div className="mt-5 space-y-5">
                {/* Kid-Friendly Story Section */}
                <div className="rounded-[22px] border border-[#BFDBFE] bg-gradient-to-b from-[#EFF6FF]/90 to-white p-4 sm:p-6 dark:border-[#1E3A8A] dark:from-[#0F1F42]/80 dark:to-[#070D1F]">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#1E40AF] shadow-xs dark:bg-[#0A1630] dark:text-[#93C5FD]">
                    <span>🧒</span>
                    <span>
                      {pick(
                        'شرح مبسّط — كأننا نشرح لطفل!',
                        'Plain-Language Story — Explained Simply!'
                      )}
                    </span>
                  </span>
                  <h3 className="mt-3 text-base font-bold text-[#0A1630] sm:text-xl dark:text-white">
                    {tBi(activeLesson.kidStoryTitle, isEn)}
                  </h3>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {activeLesson.kidStorySteps.map((step, i) => (
                      <div
                        key={i}
                        className="rounded-[18px] border border-[#E2E8F0] bg-white p-4 shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#EFF6FF] text-lg dark:bg-[#0F1F42]">
                            {step.icon}
                          </span>
                          <h4 className="text-sm font-bold text-[#0A1630] dark:text-white">
                            {tBi(step.heading, isEn)}
                          </h4>
                        </div>
                        <p className="mt-2.5 text-xs leading-[1.85] text-[#475569] sm:text-sm dark:text-[#CBD5E1]">
                          {tBi(step.text, isEn)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Golden Rule Box */}
                <div className="rounded-[18px] border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 dark:border-[#F59E0B]/30 dark:bg-[#1E1607]">
                  <p className="flex items-start gap-2.5 text-xs font-bold leading-[1.85] text-[#92400E] sm:text-sm dark:text-[#FDE68A]">
                    <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706] dark:text-[#FBBF24]" />
                    <span>{tBi(activeLesson.goldenRule, isEn)}</span>
                  </p>
                </div>

                {/* Full Academic Points (Matches University Syllabus 100%) */}
                <div className="rounded-[20px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5 dark:border-[#1E325C] dark:bg-[#070D1F]">
                  <button
                    type="button"
                    onClick={() => setAcademicExpanded((v) => !v)}
                    aria-expanded={academicExpanded}
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 text-start"
                  >
                    <span className="flex items-center gap-2 text-sm font-bold text-[#0A1630] sm:text-base dark:text-white">
                      <BookOpen className="h-4 w-4 text-[#2F6BFF]" />
                      <span>
                        {pick(
                          'التفصيل الأكاديمي الكامل للدرس (للمراجعة والامتحان)',
                          'Full Academic Notes (Complete Reference)'
                        )}
                      </span>
                    </span>
                    <ChevronDown
                      className={cn(
                        'h-4 w-4 shrink-0 text-[#64748B] transition-transform',
                        academicExpanded ? 'rotate-180' : ''
                      )}
                    />
                  </button>

                  {academicExpanded && (
                    <div className="mt-4 space-y-3">
                      {activeLesson.academicPoints.map((pt, idx) => (
                        <div
                          key={idx}
                          className="rounded-[16px] border border-[#E2E8F0] bg-white p-4 dark:border-[#1E325C] dark:bg-[#0A1630]"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            {pt.badge && (
                              <span className="font-tabular rounded-full bg-[#2F6BFF]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#2F6BFF]">
                                {tBi(pt.badge, isEn)}
                              </span>
                            )}
                            <h4 className="text-sm font-bold text-[#0A1630] dark:text-white">
                              {tBi(pt.heading, isEn)}
                            </h4>
                          </div>
                          <p className="mt-1.5 text-xs leading-[1.85] text-[#475569] sm:text-sm dark:text-[#CBD5E1]">
                            {tBi(pt.details, isEn)}
                          </p>
                          {pt.subPoints && pt.subPoints.length > 0 && (
                            <ul className="mt-2.5 space-y-1.5 border-t border-[#E2E8F0] pt-2.5 dark:border-[#1E325C]">
                              {pt.subPoints.map((sp, sIdx) => (
                                <li
                                  key={sIdx}
                                  className="flex items-start gap-2 text-xs leading-[1.75] text-[#334155] dark:text-[#CBD5E1]"
                                >
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2F6BFF]" />
                                  <span>{tBi(sp, isEn)}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Big Call-to-Action transitioning directly from Explain -> Practical Lab */}
                <div className="flex flex-col items-stretch justify-between gap-3 rounded-[20px] border border-[#2F6BFF]/30 bg-[#0A1630] p-4 text-white sm:flex-row sm:items-center sm:p-5">
                  <div>
                    <p className="text-xs font-semibold text-[#93C5FD]">
                      {pick('الخطوة التالية في المختبر', 'Next Step in Your Lab')}
                    </p>
                    <p className="mt-0.5 text-sm font-bold sm:text-base">
                      {pick(
                        'الآن دورك! طبّق هذا المفهوم بيدك داخل المختبر التفاعلي',
                        'Now it is your turn! Practice this concept hands-on'
                      )}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="lg"
                    onClick={handleGoToPractice}
                    className="min-h-[48px] shrink-0 gap-2 bg-[#2F6BFF] px-6 text-sm font-bold text-white hover:bg-[#1D4ED8]"
                  >
                    <FlaskConical className="h-4 w-4" />
                    <span>
                      {pick(
                        'فهمت الشرح! انتقل للمختبر العملي الآن',
                        'Got It! Start Hands-On Lab'
                      )}
                    </span>
                    <ForwardArrow className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : (
              /* PHASE 2: HANDS-ON INTERACTIVE LAB */
              <div className="mt-5 space-y-4">
                <InteractiveLabEngine
                  key={activeLesson.id}
                  config={activeLesson.lab}
                  onComplete={handleLessonComplete}
                />

                {/* Bottom Navigation Helper Bar */}
                <div className="flex flex-col items-stretch justify-between gap-2.5 border-t border-[#E2E8F0] pt-4 sm:flex-row sm:items-center dark:border-[#1E325C]">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setActivePhase('explain');
                      scrollToTop();
                    }}
                    className="min-h-[44px] gap-2"
                  >
                    <BookOpen className="h-4 w-4 text-[#2F6BFF]" />
                    <span>{pick('مراجعة الشرح المبسط', 'Review Simple Explanation')}</span>
                  </Button>

                  {nextLesson ? (
                    <Button
                      type="button"
                      onClick={() => handleSelectLesson(nextLesson.id)}
                      className="min-h-[44px] gap-2 font-bold"
                    >
                      <span>
                        {pick(
                          `الدرس التالي: ${nextLesson.shortTitle.ar}`,
                          `Next Module: ${nextLesson.shortTitle.en}`
                        )}
                      </span>
                      <ForwardArrow className="h-4 w-4" />
                    </Button>
                  ) : (
                    onOpenExcelSandbox && (
                      <Button
                        type="button"
                        onClick={onOpenExcelSandbox}
                        className="min-h-[44px] gap-2 bg-[#10B981] font-bold text-white hover:bg-[#059669]"
                      >
                        <FileSpreadsheet className="h-4 w-4" />
                        <span>
                          {pick(
                            'انتقل إلى مختبر الدفاتر الحر (Excel) لتطبيق القيود',
                            'Open Free Ledger Lab (Excel) to Practice Entries'
                          )}
                        </span>
                        <ForwardArrow className="h-4 w-4" />
                      </Button>
                    )
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Drawer for Selecting Any of the 11 Modules */}
      <BottomSheet
        open={lessonDrawerOpen}
        onOpenChange={setLessonDrawerOpen}
        title={pick('دروس الوحدة 1 (الشرح + المختبر)', 'Unit 1 Modules (Explain + Practice)')}
        description={pick(
          'اختر أي محور لقراءة شرحه المبسط ثم تطبيقه عملياً',
          'Pick any topic to review its simple explanation and practice hands-on'
        )}
      >
        {renderLessonRailList()}
      </BottomSheet>
    </div>
  );
}
