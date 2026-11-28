'use client';

import React, { useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Lightbulb,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BEGINNER_CONCEPT_CARDS,
  WALKTHROUGH_STEPS,
} from '@/lib/labs/excel-lab/knowledge-hub';
import { cn } from '@/lib/utils';

interface SmartWalkthroughOverlayProps {
  open: boolean;
  stepIndex: number;
  onChangeStep: (nextIndex: number) => void;
  onClose: () => void;
}

export function SmartWalkthroughOverlay({
  open,
  stepIndex,
  onChangeStep,
  onClose,
}: SmartWalkthroughOverlayProps) {
  const step = WALKTHROUGH_STEPS[stepIndex] ?? WALKTHROUGH_STEPS[0];

  useEffect(() => {
    if (!open || !step) return;
    const el = document.querySelector(
      `[data-lab-tour="${step.targetTourAttr}"]`
    );
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }, [open, step]);

  if (!open || !step) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === WALKTHROUGH_STEPS.length - 1;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-label="دليل استخدام المختبر التفاعلي"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-[65] mx-auto w-full max-w-lg px-3 lg:bottom-6"
    >
      <div className="pointer-events-auto overflow-hidden rounded-[16px] border border-[#2563eb]/40 bg-white shadow-[0_20px_50px_rgba(15,23,42,0.28)] ring-2 ring-[#2563eb]/20 dark:border-[#3b82f6]/40 dark:bg-[#0A1630]">
        <div className="flex items-center justify-between bg-gradient-to-l from-[#0f172a] to-[#1e40af] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-blue-200" />
            <span className="text-xs font-extrabold">
              دليل استخدام المختبر الذكي ({stepIndex + 1} / {WALKTHROUGH_STEPS.length})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إنهاء الدليل"
            className="flex h-6 w-6 items-center justify-center rounded-md hover:bg-white/20"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="p-4">
          <h3 className="text-sm font-extrabold text-[#1e3a8a] dark:text-[#93c5fd]">
            {step.title}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#334155] dark:text-[#cbd5e1]">
            {step.description}
          </p>
          <div className="mt-2.5 flex items-start gap-1.5 rounded-[8px] bg-[#eff6ff] px-2.5 py-2 text-[11px] font-semibold text-[#1e40af] dark:bg-[#0f1f42] dark:text-[#93c5fd]">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{step.tip}</span>
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              {WALKTHROUGH_STEPS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`انتقل للخطوة ${idx + 1}`}
                  onClick={() => onChangeStep(idx)}
                  className={cn(
                    'h-2 rounded-full transition-all',
                    idx === stepIndex
                      ? 'w-5 bg-[#1e40af]'
                      : 'w-2 bg-slate-300 hover:bg-slate-400 dark:bg-slate-600'
                  )}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isFirst}
                onClick={() => onChangeStep(Math.max(0, stepIndex - 1))}
                className="inline-flex h-8 items-center gap-1 rounded-[8px] border border-[#cbd5e1] px-2.5 text-xs font-bold text-[#334155] hover:bg-slate-100 disabled:opacity-40 dark:border-[#1e325c] dark:text-[#cbd5e1]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
                <span>السابق</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isLast) onClose();
                  else onChangeStep(stepIndex + 1);
                }}
                className="inline-flex h-8 items-center gap-1 rounded-[8px] bg-[#1e40af] px-3 text-xs font-bold text-white hover:bg-[#1e3a8a]"
              >
                <span>{isLast ? 'إنهاء الدليل' : 'التالي'}</span>
                {!isLast && <ChevronLeft className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface BeginnerConceptsModalProps {
  open: boolean;
  onClose: () => void;
}

export function BeginnerConceptsModal({
  open,
  onClose,
}: BeginnerConceptsModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="بطاقات المفاهيم المحاسبية السريعة"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0f172a]/50 p-3 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85dvh] w-full max-w-2xl overflow-hidden rounded-[16px] border border-[#cbd5e1] bg-white shadow-2xl dark:border-[#1e325c] dark:bg-[#0A1630]"
      >
        <div className="flex items-center justify-between bg-gradient-to-l from-[#0f172a] to-[#1e40af] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-amber-300" />
            <h2 className="text-sm font-extrabold">
              مفاهيم سريعة للمبتدئين — فهم المحاسبة ببساطة
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق المفاهيم"
            className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid max-h-[70dvh] gap-3 overflow-y-auto p-4 sm:grid-cols-2">
          {BEGINNER_CONCEPT_CARDS.map((card) => (
            <div
              key={card.id}
              className="rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] p-3.5 dark:border-[#1e325c] dark:bg-[#070D1F]"
            >
              <span className="inline-block rounded-full bg-[#dbeafe] px-2.5 py-0.5 text-[10px] font-extrabold text-[#1e40af] dark:bg-[#1e3a8a]/50 dark:text-[#93c5fd]">
                {card.shortRule}
              </span>
              <h3 className="mt-1.5 text-sm font-extrabold text-[#0f172a] dark:text-white">
                {card.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#cbd5e1]">
                {card.explanation}
              </p>
              <div className="mt-2.5 rounded-[8px] border border-[#bfdbfe] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#1e3a8a] dark:border-[#1e3a8a] dark:bg-[#0A1630] dark:text-[#93c5fd]">
                {card.miniExample}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
