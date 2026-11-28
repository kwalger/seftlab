'use client';

import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  FileSpreadsheet,
  GraduationCap,
  Lock,
  X,
} from 'lucide-react';
import {
  ACCOUNTING_CURRICULUM_MODULES,
  type CurriculumModule,
} from '@/lib/labs/excel-lab/curriculum-modules';
import {
  loadModuleProgressFromIdb,
  saveModuleProgressToIdb,
  type ModulesProgressRecord,
} from '@/lib/labs/excel-lab/idb-storage';
import type { TemplatePresetId } from '@/lib/labs/excel-lab/types';
import { cn } from '@/lib/utils';

interface ModulesCurriculumDrawerProps {
  open: boolean;
  onClose: () => void;
  onLoadTemplate: (presetId: TemplatePresetId) => void;
}

export function ModulesCurriculumDrawer({
  open,
  onClose,
  onLoadTemplate,
}: ModulesCurriculumDrawerProps) {
  const [selectedModuleId, setSelectedModuleId] = useState<string>('mod-1-basics');
  const [innerTab, setInnerTab] = useState<
    'explain' | 'examples' | 'exercise' | 'quiz'
  >('explain');
  const [progress, setProgress] = useState<ModulesProgressRecord>({
    id: 'student_progress',
    completedExercises: {},
    quizScores: {},
    updatedAt: '',
  });

  // حالات التمرين المصحح تلقائياً والاختبار القصير
  const [exerciseAnswers, setExerciseAnswers] = useState<Record<string, string>>(
    {}
  );
  const [exerciseFeedback, setExerciseFeedback] = useState<{
    correct: boolean;
    messageAr: string;
  } | null>(null);
  const [quizChoices, setQuizChoices] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    loadModuleProgressFromIdb().then((rec) => {
      if (active) setProgress(rec);
    });
    return () => {
      active = false;
    };
  }, [open]);

  if (!open) return null;

  const currentModule: CurriculumModule =
    ACCOUNTING_CURRICULUM_MODULES.find((m) => m.id === selectedModuleId) ||
    ACCOUNTING_CURRICULUM_MODULES[0];

  const activeModulesCount = ACCOUNTING_CURRICULUM_MODULES.filter(
    (m) => m.status === 'active'
  ).length;
  const completedCount = Object.keys(progress.completedExercises).filter(
    (k) => progress.completedExercises[k]
  ).length;

  const handleSelectModule = (modId: string) => {
    setSelectedModuleId(modId);
    setInnerTab('explain');
    setExerciseAnswers({});
    setExerciseFeedback(null);
    setQuizChoices({});
    setQuizSubmitted(false);
  };

  const handleCheckExercise = () => {
    const ex = currentModule.exercise;
    if (!ex) return;

    let allCorrect = true;
    for (const f of ex.fields) {
      const userVal = (exerciseAnswers[f.key] || '').trim();
      if (f.expectedNumber !== undefined) {
        const parsed = Number(userVal);
        if (!Number.isFinite(parsed) || Math.abs(parsed - f.expectedNumber) > 0.01) {
          allCorrect = false;
        }
      } else if (f.expectedChoice !== undefined) {
        if (userVal !== f.expectedChoice) {
          allCorrect = false;
        }
      }
    }

    setExerciseFeedback({
      correct: allCorrect,
      messageAr: allCorrect
        ? `إجابة صحيحة 100% — ${ex.solutionHintAr}`
        : `تحتاج مراجعة — التلميح: ${ex.solutionHintAr}`,
    });

    if (allCorrect) {
      const nextProgress: ModulesProgressRecord = {
        ...progress,
        completedExercises: {
          ...progress.completedExercises,
          [currentModule.id]: true,
        },
        updatedAt: new Date().toISOString(),
      };
      setProgress(nextProgress);
      void saveModuleProgressToIdb(nextProgress);
    }
  };

  const handleSubmitQuiz = () => {
    const questions = currentModule.quiz || [];
    if (questions.length === 0) return;

    let correctCount = 0;
    for (const q of questions) {
      if (quizChoices[q.id] === q.correctIndex) {
        correctCount += 1;
      }
    }
    const pct = Math.round((correctCount / questions.length) * 100);
    setQuizSubmitted(true);

    const nextProgress: ModulesProgressRecord = {
      ...progress,
      quizScores: {
        ...progress.quizScores,
        [currentModule.id]: pct,
      },
      updatedAt: new Date().toISOString(),
    };
    setProgress(nextProgress);
    void saveModuleProgressToIdb(nextProgress);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="نظام الوحدات التعليمية (1 إلى 16)"
      className="fixed inset-0 z-[80] flex justify-start bg-[#0f172a]/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-3xl flex-col overflow-hidden border-l border-[#cbd5e1] bg-[#f8fafc] shadow-2xl dark:border-[#1e325c] dark:bg-[#070D1F]"
      >
        {/* ترويسة نظام الوحدات */}
        <div className="bg-gradient-to-l from-[#0f172a] via-[#1e3a8a] to-[#1e40af] px-4 py-3.5 text-white">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white/15">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold">
                  خطة المنهج الشاملة — نظام الوحدات التدريجي (1 إلى 16)
                </h2>
                <p className="text-xs text-blue-100">
                  الوحدات المفعلة بالكامل الآن: {activeModulesCount} من 16 · المنجز: {completedCount}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الوحدات"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] bg-white/15 hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* قائمة الوحدات الـ 16 */}
          <div className="no-scrollbar max-h-48 shrink-0 overflow-y-auto border-b border-[#cbd5e1] bg-white p-2.5 md:max-h-none md:w-72 md:border-b-0 md:border-l dark:border-[#1e325c] dark:bg-[#0A1630]">
            <p className="mb-2 px-2 text-xs font-bold text-[#64748b]">
              الوحدات الدراسية (1 – 16)
            </p>
            <div className="space-y-1.5">
              {ACCOUNTING_CURRICULUM_MODULES.map((mod) => {
                const isSelected = mod.id === currentModule.id;
                const done = Boolean(progress.completedExercises[mod.id]);
                const score = progress.quizScores[mod.id];

                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleSelectModule(mod.id)}
                    className={cn(
                      'flex min-h-[48px] w-full items-start justify-between gap-2 rounded-[12px] border px-3 py-2 text-right transition-colors',
                      isSelected
                        ? 'border-[#1e40af] bg-[#eff6ff] dark:border-[#3b82f6] dark:bg-[#0f1f42]'
                        : 'border-transparent hover:bg-[#f1f5f9] dark:hover:bg-[#16274d]'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-tabular text-xs font-bold text-[#1e40af] dark:text-[#93c5fd]">
                          {mod.number}.
                        </span>
                        <span className="truncate text-xs font-bold text-[#0f172a] dark:text-white">
                          {mod.titleAr}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#64748b]">
                        {mod.status === 'active'
                          ? score !== undefined
                            ? `الاختبار: ${score}%`
                            : 'مفعلة بالكامل'
                          : 'قيد التفعيل التدريجي'}
                      </p>
                    </div>
                    <span className="mt-0.5 shrink-0">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : mod.status === 'staged' ? (
                        <Lock className="h-3.5 w-3.5 text-[#94a3b8]" />
                      ) : (
                        <BookOpen className="h-4 w-4 text-[#2563eb]" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* محتوى الوحدة المختارة */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="mb-3 rounded-[16px] border border-[#cbd5e1] bg-white p-4 dark:border-[#1e325c] dark:bg-[#0A1630]">
              <span className="inline-block rounded-full bg-[#dbeafe] px-2.5 py-0.5 text-xs font-bold text-[#1e40af]">
                الوحدة {currentModule.number} من 16
              </span>
              <h3 className="mt-1.5 text-base font-bold text-[#0f172a] dark:text-white">
                {currentModule.titleAr}
              </h3>
              <p className="mt-1 text-xs text-[#475569] dark:text-[#cbd5e1]">
                {currentModule.subtitleAr}
              </p>
            </div>

            {currentModule.status === 'staged' ? (
              <div className="space-y-3 rounded-[16px] border border-dashed border-[#cbd5e1] bg-white p-5 dark:border-[#1e325c] dark:bg-[#0A1630]">
                <h4 className="text-sm font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
                  المحاور المعتمدة لهذه الوحدة (تُفعّل في الدفعة القادمة):
                </h4>
                <ul className="space-y-2">
                  {currentModule.topicsAr.map((t) => (
                    <li
                      key={t}
                      className="flex items-start gap-2 text-xs text-[#334155] dark:text-[#cbd5e1]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563eb]" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
                <p className="rounded-[10px] bg-[#eff6ff] p-3 text-xs text-[#1e40af] dark:bg-[#0f1f42] dark:text-[#93c5fd]">
                  {currentModule.simplifiedExplanationAr[0]}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* تبويبات الوحدة المفعلة */}
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {[
                    { id: 'explain' as const, label: 'الشرح المبسط' },
                    { id: 'examples' as const, label: 'أمثلة تفاعلية' },
                    { id: 'exercise' as const, label: 'تمرين مصحح' },
                    { id: 'quiz' as const, label: 'اختبار قصير' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setInnerTab(tab.id)}
                      className={cn(
                        'min-h-[44px] rounded-[11px] border px-2 text-xs font-bold transition-colors',
                        innerTab === tab.id
                          ? 'border-[#1e40af] bg-[#1e40af] text-white'
                          : 'border-[#cbd5e1] bg-white text-[#334155] hover:bg-[#eff6ff] dark:border-[#1e325c] dark:bg-[#0A1630] dark:text-white'
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* 1. الشرح المبسط */}
                {innerTab === 'explain' && (
                  <div className="space-y-2.5 rounded-[16px] border border-[#cbd5e1] bg-white p-4 dark:border-[#1e325c] dark:bg-[#0A1630]">
                    {currentModule.simplifiedExplanationAr.map((p, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 rounded-[12px] bg-[#f8fafc] p-3 text-sm leading-relaxed dark:bg-[#070D1F]"
                      >
                        <span className="font-tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1e40af] text-xs font-bold text-white">
                          {idx + 1}
                        </span>
                        <p className="text-[#1e293b] dark:text-[#e2e8f0]">{p}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* 2. أمثلة تفاعلية */}
                {innerTab === 'examples' && (
                  <div className="space-y-3">
                    {currentModule.examples.map((ex) => (
                      <div
                        key={ex.id}
                        className="rounded-[16px] border border-[#cbd5e1] bg-white p-4 dark:border-[#1e325c] dark:bg-[#0A1630]"
                      >
                        <h4 className="text-sm font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
                          {ex.titleAr}
                        </h4>
                        <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#cbd5e1]">
                          {ex.explanationAr}
                        </p>
                        <div className="mt-2.5 space-y-1 rounded-[12px] bg-[#eff6ff] p-3 text-xs font-bold text-[#0f172a] dark:bg-[#0f1f42] dark:text-white">
                          {ex.journalLines.map((ln) => (
                            <p key={ln}>{ln}</p>
                          ))}
                        </div>
                        {ex.loadPresetId && (
                          <button
                            type="button"
                            onClick={() => {
                              onLoadTemplate(ex.loadPresetId as TemplatePresetId);
                              onClose();
                            }}
                            className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-[11px] bg-[#1e40af] px-4 text-xs font-bold text-white hover:bg-[#1e3a8a]"
                          >
                            <FileSpreadsheet className="h-4 w-4" />
                            <span>طبّق المثال داخل المختبر فوراً</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* 3. تمرين مصحح تلقائياً */}
                {innerTab === 'exercise' && currentModule.exercise && (
                  <div className="space-y-3 rounded-[16px] border border-[#cbd5e1] bg-white p-4 dark:border-[#1e325c] dark:bg-[#0A1630]">
                    <p className="text-sm font-bold leading-relaxed text-[#0f172a] dark:text-white">
                      {currentModule.exercise.promptAr}
                    </p>

                    <div className="space-y-3">
                      {currentModule.exercise.fields.map((f) => (
                        <div key={f.key}>
                          <label className="mb-1 block text-xs font-bold text-[#334155] dark:text-[#cbd5e1]">
                            {f.labelAr}
                          </label>
                          {f.choices ? (
                            <div className="flex flex-wrap gap-2">
                              {f.choices.map((ch) => (
                                <button
                                  key={ch}
                                  type="button"
                                  onClick={() =>
                                    setExerciseAnswers((prev) => ({
                                      ...prev,
                                      [f.key]: ch,
                                    }))
                                  }
                                  className={cn(
                                    'min-h-[44px] rounded-[11px] border px-4 text-sm font-bold',
                                    exerciseAnswers[f.key] === ch
                                      ? 'border-[#1e40af] bg-[#1e40af] text-white'
                                      : 'border-[#cbd5e1] bg-[#f8fafc] text-[#0f172a] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white'
                                  )}
                                >
                                  {ch}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <input
                              type="text"
                              inputMode="decimal"
                              dir="ltr"
                              value={exerciseAnswers[f.key] || ''}
                              onChange={(e) =>
                                setExerciseAnswers((prev) => ({
                                  ...prev,
                                  [f.key]: e.target.value,
                                }))
                              }
                              placeholder={f.placeholder}
                              className="font-tabular min-h-[44px] w-full rounded-[11px] border border-[#cbd5e1] bg-[#f8fafc] px-3 text-base font-bold text-[#0f172a] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
                            />
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={handleCheckExercise}
                      className="min-h-[44px] w-full rounded-[12px] bg-[#1e40af] px-4 text-sm font-bold text-white hover:bg-[#1e3a8a]"
                    >
                      تصحيح التمرين تلقائياً
                    </button>

                    {exerciseFeedback && (
                      <div
                        className={cn(
                          'rounded-[12px] p-3 text-xs font-bold',
                          exerciseFeedback.correct
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-amber-50 text-amber-900'
                        )}
                      >
                        {exerciseFeedback.messageAr}
                      </div>
                    )}
                  </div>
                )}

                {/* 4. اختبار قصير */}
                {innerTab === 'quiz' && currentModule.quiz && (
                  <div className="space-y-3">
                    {currentModule.quiz.map((q, qIdx) => (
                      <div
                        key={q.id}
                        className="rounded-[16px] border border-[#cbd5e1] bg-white p-4 dark:border-[#1e325c] dark:bg-[#0A1630]"
                      >
                        <p className="text-sm font-bold text-[#0f172a] dark:text-white">
                          {qIdx + 1}. {q.questionAr}
                        </p>
                        <div className="mt-2.5 space-y-1.5">
                          {q.options.map((opt, oIdx) => {
                            const picked = quizChoices[q.id] === oIdx;
                            const isCorrect = oIdx === q.correctIndex;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  setQuizChoices((prev) => ({
                                    ...prev,
                                    [q.id]: oIdx,
                                  }))
                                }
                                className={cn(
                                  'flex min-h-[44px] w-full items-center justify-between rounded-[11px] border px-3 text-right text-xs font-bold',
                                  quizSubmitted && isCorrect
                                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                                    : quizSubmitted && picked && !isCorrect
                                    ? 'border-rose-400 bg-rose-50 text-rose-800'
                                    : picked
                                    ? 'border-[#1e40af] bg-[#eff6ff] text-[#1e40af]'
                                    : 'border-[#e2e8f0] bg-[#f8fafc] text-[#334155] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white'
                                )}
                              >
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                        {quizSubmitted && (
                          <p className="mt-2 text-xs font-semibold text-[#1e3a8a] dark:text-[#93c5fd]">
                            التوضيح: {q.explanationAr}
                          </p>
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={handleSubmitQuiz}
                      className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#1e40af] px-4 text-sm font-bold text-white hover:bg-[#1e3a8a]"
                    >
                      <Award className="h-4 w-4" />
                      <span>اعتماد إجابات الاختبار القصير</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
