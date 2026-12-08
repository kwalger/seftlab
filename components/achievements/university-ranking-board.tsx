'use client';

import React from 'react';
import Link from 'next/link';
import { Building2, ShieldCheck, Trophy } from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { findUniversityRank, normalizeUniversity } from '@/lib/achievements/university-ranking';
import { useUniversityRanking } from '@/lib/achievements/use-university-ranking';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const MEDALS = ['#F59E0B', '#94A3B8', '#B45309'];

export function UniversityRankingBoard() {
  const { pick } = useI18n();
  const ranking = useUniversityRanking();
  const myUniversity = useAppStore((s) => s.currentStudent.university);
  const mine = findUniversityRank(ranking.rows, myUniversity);
  const myKey = normalizeUniversity(myUniversity);

  return (
    <section
      id="universities"
      aria-labelledby="universities-title"
      className="mb-10 scroll-mt-24 rounded-[24px] border border-[#E2E8F0] bg-white p-5 sm:p-7 dark:border-[#1E325C] dark:bg-[#0A1630]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/12 px-3 py-1 text-xs font-bold text-[#047857] dark:text-[#34D399]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {pick('بيانات حقيقية · نتائج موثّقة فقط', 'Live data · verified results only')}
          </span>
          <h2 id="universities-title" className="mt-3 text-xl font-bold text-[#0A1630] sm:text-2xl dark:text-white">
            {pick('ترتيب الجامعات', 'University Ranking')}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-[1.8] text-[#526077] dark:text-[#94A3B8]">
            {pick(
              'كل مختبر عملي بيخلّصه طالب بنجاح بيضيف نقاط لجامعته. ما بننحسب إلا النتائج المحفوظة من المختبرات نفسها.',
              'Every practical lab a student completes adds points to their university. Only results recorded by the labs themselves count.'
            )}
          </p>
        </div>
        {mine && (
          <div className="rounded-[16px] bg-[#EEF4FF] px-4 py-3 text-sm dark:bg-[#0F1E3E]">
            <p className="text-xs text-[#526077] dark:text-[#94A3B8]">{pick('جامعتك', 'Your university')}</p>
            <p className="font-bold text-[#0A1630] dark:text-white">
              <bdi dir="ltr" className="font-tabular text-[#2F6BFF]">#{mine.rank}</bdi> · {mine.university}
            </p>
          </div>
        )}
      </div>

      {ranking.status === 'loading' && ranking.rows.length === 0 && (
        <ul className="mt-5 space-y-2" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="h-[60px] animate-pulse rounded-[14px] bg-[#F1F5F9] dark:bg-[#070D1F]" />
          ))}
        </ul>
      )}

      {ranking.status === 'error' && ranking.rows.length === 0 && (
        <p className="mt-5 rounded-[14px] bg-[#F8FAFC] p-4 text-sm text-[#526077] dark:bg-[#070D1F] dark:text-[#94A3B8]">
          {pick('ما قدرنا نحمّل ترتيب الجامعات هلّق. جرّب بعد شوي.', 'Could not load the university ranking right now.')}
        </p>
      )}

      {ranking.status === 'ready' && ranking.rows.length === 0 && (
        <div className="mt-5 rounded-[16px] border border-dashed border-[#CBD5E1] p-6 text-center dark:border-[#1E325C]">
          <Trophy className="mx-auto h-8 w-8 text-[#2F6BFF]" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-[#0A1630] dark:text-white">
            {pick('الترتيب لسا فاضي. أول إنجاز بيحط جامعتك بالمرتبة الأولى.', 'No results yet. The first completion puts your university at #1.')}
          </p>
          <Link
            href="/lab/accounting"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-full bg-[#2F6BFF] px-5 text-sm font-bold text-white hover:bg-[#1D4ED8]"
          >
            {pick('ابدأ مختبر المحاسبة', 'Start the accounting lab')}
          </Link>
        </div>
      )}

      {ranking.rows.length > 0 && (
        <ol className="mt-5 space-y-2">
          {ranking.rows.slice(0, 20).map((r) => {
            const isMine = myKey !== null && normalizeUniversity(r.university) === myKey;
            return (
              <li
                key={r.university}
                className={cn(
                  'flex items-center gap-3 rounded-[14px] border px-3 py-3 sm:px-4',
                  isMine
                    ? 'border-[#2F6BFF]/50 bg-[#EEF4FF] dark:bg-[#0F1E3E]'
                    : 'border-[#E2E8F0] dark:border-[#1E325C]'
                )}
              >
                <span
                  className="font-tabular flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                  style={{ backgroundColor: MEDALS[r.rank - 1] ?? '#0A1630' }}
                >
                  {r.rank}
                </span>
                <Building2 className="hidden h-4 w-4 shrink-0 text-[#64748B] sm:block" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[#0A1630] dark:text-white">{r.university}</p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    <bdi dir="ltr" className="font-tabular">{r.students}</bdi> {pick('طالب', 'students')} ·{' '}
                    <bdi dir="ltr" className="font-tabular">{r.completions}</bdi> {pick('مختبر مكتمل', 'labs completed')}
                  </p>
                </div>
                <div className="text-end">
                  <bdi dir="ltr" className="font-tabular block text-base font-bold text-[#2F6BFF]">
                    {r.points.toLocaleString('en-US')}
                  </bdi>
                  <span className="text-[11px] text-[#64748B]">{pick('نقطة موثّقة', 'verified pts')}</span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
