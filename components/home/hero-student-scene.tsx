'use client';

import React from 'react';
import Image from 'next/image';
import { BarChart3, Calculator, CheckCircle2, Code2 } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export function HeroStudentScene() {
  const { pick } = useI18n();

  return (
    <div className="rounded-[28px] border border-[#DBEAFE] bg-white/90 p-3 shadow-[0_24px_60px_-28px_rgba(47,107,255,0.22)] backdrop-blur-sm sm:p-4 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <div className="overflow-hidden rounded-[20px] bg-[#EEF4FF]">
        <Image
          src="/images/hero-student-scene.png"
          alt={pick(
            'طالب يطبّق عملياً في مختبرات SEFT Lab لبناء بروفايل أعمال حقيقي',
            'Student practicing hands-on inside SEFT Lab to build a verified practical portfolio'
          )}
          width={1200}
          height={900}
          priority
          className="h-auto w-full object-cover"
        />
      </div>

      <div
        aria-hidden="true"
        className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1"
      >
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#1E40AF] dark:bg-[#1E325C]/70 dark:text-[#93C5FD]">
            <Code2 className="h-3.5 w-3.5 text-[#2F6BFF]" />
            <span>{pick('كود ومشاريع', 'Code & Projects')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#1E40AF] dark:bg-[#1E325C]/70 dark:text-[#93C5FD]">
            <Calculator className="h-3.5 w-3.5 text-[#2F6BFF]" />
            <span>{pick('قيود وقوائم', 'Journals & Ledgers')}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#1E40AF] dark:bg-[#1E325C]/70 dark:text-[#93C5FD]">
            <BarChart3 className="h-3.5 w-3.5 text-[#2F6BFF]" />
            <span>{pick('تحليلات وقرارات', 'Analytics & Strategy')}</span>
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/12 px-3 py-1 text-[11px] font-bold text-[#047857] dark:text-[#34D399]">
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>{pick('بروفايل أعمال حقيقي', 'Verified Work Portfolio')}</span>
        </span>
      </div>
    </div>
  );
}
