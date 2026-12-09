'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ShieldCheck, Trophy, Users } from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { findStudentRank, LAUNCH_UNIVERSITY_AR } from '@/lib/achievements/student-ranking';
import { useStudentRanking } from '@/lib/achievements/use-student-ranking';
import { cn } from '@/lib/utils';

const MEDALS = ['#F59E0B', '#94A3B8', '#B45309'];
const PAGE = 30;

export function StudentRankingBoard() {
  const ranking = useStudentRanking();
  const me = useAppStore((s) => s.currentStudent.username);
  const mine = findStudentRank(ranking.rows, me);
  const [shown, setShown] = useState(PAGE);
  const rows = ranking.rows.slice(0, shown);

  return (
    <section
      id="students"
      aria-labelledby="students-title"
      className="mb-10 scroll-mt-24 rounded-[24px] border border-[#E2E8F0] bg-white p-5 sm:p-7 dark:border-[#1E325C] dark:bg-[#0A1630]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/12 px-3 py-1 text-xs font-bold text-[#047857] dark:text-[#34D399]">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            بيانات حقيقية · نتائج موثّقة فقط
          </span>
          <h2 id="students-title" className="mt-3 text-xl font-bold text-[#0A1630] sm:text-2xl dark:text-white">
            طلاب {LAUNCH_UNIVERSITY_AR}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-[1.8] text-[#526077] dark:text-[#94A3B8]">
            الترتيب حسب النقاط اللي انحفظت من المختبرات نفسها. اضغط على أي طالب لتشوف بروفايله.
          </p>
        </div>
        {ranking.status === 'ready' && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F5F9] px-3 py-1.5 text-xs font-bold text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            <bdi className="font-tabular">{ranking.rows.length}</bdi> طالب مسجّل
          </span>
        )}
      </div>

      {mine && (
        <Link
          href={`/students/${mine.username}`}
          className="mt-4 flex items-center justify-between gap-3 rounded-[16px] border border-[#2F6BFF]/30 bg-[#EEF4FF] px-4 py-3 text-sm dark:bg-[#0F1E3E]"
        >
          <span className="font-bold text-[#0A1630] dark:text-white">
            ترتيبك: <bdi dir="ltr" className="font-tabular text-[#2F6BFF]">#{mine.rank}</bdi>
          </span>
          <span className="font-tabular text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">{mine.points} نقطة</span>
        </Link>
      )}

      <div className="mt-5">
        {ranking.status === 'loading' && ranking.rows.length === 0 && (
          <ul className="space-y-2" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="h-16 animate-pulse rounded-[16px] bg-[#F1F5F9] dark:bg-[#0F1E3E]" />
            ))}
          </ul>
        )}
        {ranking.status === 'error' && ranking.rows.length === 0 && (
          <p className="rounded-[16px] bg-[#F8FAFC] px-4 py-5 text-sm text-[#526077] dark:bg-[#070D1F] dark:text-[#94A3B8]">
            ما قدرنا نحمّل الترتيب هلّق.{' '}
            <Link href="/login" className="font-bold text-[#2563EB] underline-offset-4 hover:underline">
              سجّل دخول
            </Link>{' '}
            وبتشوف ترتيب الطلاب، أو جرّب بعد شوي.
          </p>
        )}
        {ranking.status === 'ready' && ranking.rows.length === 0 && (
          <div className="rounded-[16px] bg-[#F8FAFC] px-4 py-6 text-center dark:bg-[#070D1F]">
            <Trophy className="mx-auto h-7 w-7 text-[#F59E0B]" aria-hidden="true" />
            <p className="mt-2 text-sm font-bold text-[#0A1630] dark:text-white">كن أول طالب بالقائمة</p>
            <p className="mt-1 text-xs text-[#526077] dark:text-[#94A3B8]">سجّل وخلّص أول مختبر، واسمك بيطلع هون.</p>
          </div>
        )}
        {rows.length > 0 && (
          <ol className="space-y-2">
            {rows.map((r) => {
              const isMe = me && r.username.toLowerCase() === me.toLowerCase();
              return (
                <li key={r.username}>
                  <Link
                    href={`/students/${r.username}`}
                    className={cn(
                      'flex items-center gap-3 rounded-[16px] border px-3 py-2.5 transition-colors hover:border-[#2F6BFF] sm:px-4',
                      isMe ? 'border-[#2F6BFF] bg-[#EEF4FF] dark:bg-[#0F1E3E]' : 'border-[#E2E8F0] dark:border-[#1E325C]'
                    )}
                  >
                    <span
                      className="font-tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold"
                      style={
                        r.rank <= 3 && r.points > 0
                          ? { backgroundColor: MEDALS[r.rank - 1], color: '#fff' }
                          : { backgroundColor: 'rgba(148,163,184,.15)', color: '#475569' }
                      }
                    >
                      {r.rank}
                    </span>
                    {r.photoURL ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.photoURL} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2F6BFF] to-[#06B6D4] text-sm font-bold text-white">
                        {r.initials}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-[#0A1630] dark:text-white">{r.fullName}</span>
                      <span className="block truncate text-xs text-[#64748B] dark:text-[#94A3B8]">{r.major}</span>
                    </span>
                    <span className="shrink-0 text-end">
                      <span className="font-tabular block text-sm font-extrabold text-[#0A1630] dark:text-white">{r.points}</span>
                      <span className="block text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                        {r.points > 0 ? 'نقطة' : 'لسا ما بلّش'}
                      </span>
                    </span>
                    <ChevronLeft className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
        {ranking.rows.length > shown && (
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE)}
            className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#E2E8F0] text-sm font-semibold text-[#475569] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:text-[#CBD5E1]"
          >
            اعرض المزيد
          </button>
        )}
      </div>
    </section>
  );
}
