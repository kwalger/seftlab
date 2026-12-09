'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpLeft, ArrowUpRight } from 'lucide-react';
import { getBreadcrumbJsonLd, safeJsonLdStringify } from '@/lib/seo/json-ld';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';
import { StudentRankingBoard } from '@/components/achievements/student-ranking-board';

/**
 * Leaderboard of registered students. The launch starts with Zarqa University
 * only; other universities come in a later phase.
 */
export default function LeaderboardPage() {
  const { pick, isEn } = useI18n();
  const DirectionArrow = isEn ? ArrowUpRight : ArrowUpLeft;
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: pick('الرئيسية', 'Home'), path: '/' },
    { name: pick('المتصدرون', 'Leaderboard'), path: '/leaderboard' },
  ]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(breadcrumbJsonLd) }} />

      <header className="mb-6 flex flex-col justify-between gap-4 border-b border-[#E3E8F0] pb-6 sm:mb-8 sm:flex-row sm:items-end sm:pb-8 dark:border-[#1E325C]">
        <div>
          <span className="font-tabular text-xs font-medium tracking-widest text-[#2F6BFF] uppercase">
            {pick('LIVE RANKING · جامعة الزرقاء', 'LIVE RANKING · ZARQA UNIVERSITY')}
          </span>
          <h1
            className="mt-2 font-medium tracking-tight text-[#0A1630] dark:text-[#FAFBFC]"
            style={{ fontSize: 'clamp(28px, 4vw, 52px)', lineHeight: 1.15 }}
          >
            {pick('المتصدرون: طلاب جامعة الزرقاء.', 'Leaderboard: Zarqa University students.')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#526077] sm:text-base dark:text-[#94A3B8]">
            {pick(
              'كل مختبر بتخلّصه بنجاح بيضيفلك نقاط. الترتيب محسوب من نتائج حقيقية محفوظة فقط.',
              'Every lab you complete adds points, computed from real saved results only.'
            )}
          </p>
        </div>

        <Link href="/labs" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto">
            <span>{pick('انتقل إلى المختبرات', 'Open Labs Catalog')}</span>
            <DirectionArrow className="h-4 w-4 stroke-[1.5]" />
          </Button>
        </Link>
      </header>

      <StudentRankingBoard />
    </div>
  );
}
