'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Download, Link2, Share2, Trophy } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useAppStore } from '@/store/use-app-store';
import { getCertificateId } from '@/components/shared/certificate-modal';
import { canvasToBlob, drawAchievementCard, type AchievementCardData } from '@/lib/achievements/draw-card';
import { findUniversityRank } from '@/lib/achievements/university-ranking';
import { useUniversityRanking } from '@/lib/achievements/use-university-ranking';
import { cn } from '@/lib/utils';

export interface AchievementInput {
  /** stable id for this achievement, used in the verification code */
  achievementId: string;
  labId: string;
  labTitleAr: string;
  achievementAr: string;
  scoreLabel: string;
  scoreCaptionAr: string;
  xp: number;
  completedAt?: string | null;
}

const btn =
  'inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40';

export function AchievementCardDialog({
  open,
  onOpenChange,
  achievement,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  achievement: AchievementInput;
}) {
  const student = useAppStore((s) => s.currentStudent);
  // re-read the ranking each time the dialog opens so the freshly saved result is counted
  const ranking = useUniversityRanking(open ? 'open' : 0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);
  const [openedAt] = useState(() => new Date().toISOString());
  const [note, setNote] = useState<string | null>(null);

  const uniRow = useMemo(() => findUniversityRank(ranking.rows, student.university), [ranking.rows, student.university]);
  const verifyUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://seftlab.com';
    return `${origin}/students/${student.username}`;
  }, [student.username]);

  const data: AchievementCardData = useMemo(
    () => ({
      studentName: student.fullName,
      university: student.university || 'طالب في SEFT Lab',
      labTitleAr: achievement.labTitleAr,
      achievementAr: achievement.achievementAr,
      scoreLabel: achievement.scoreLabel,
      scoreCaptionAr: achievement.scoreCaptionAr,
      xp: achievement.xp,
      universityRank: uniRow?.rank ?? null,
      dateLabel: new Date(achievement.completedAt ?? openedAt).toLocaleDateString('ar-JO-u-nu-latn', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }),
      verifyId: getCertificateId(student.username, achievement.achievementId),
      verifyUrl: verifyUrl.replace(/^https?:\/\//, ''),
    }),
    [student, achievement, uniRow, verifyUrl, openedAt]
  );

  // draw whenever a canvas mounts (desktop dialog and mobile drawer mount different nodes) or the data changes
  const setCanvas = useCallback(
    (node: HTMLCanvasElement | null) => {
      canvasRef.current = node;
      if (node) void drawAchievementCard(node, data);
    },
    [data]
  );

  const fileName = `seft-lab-${achievement.labId}-${student.username}.png`;

  const download = async () => {
    if (!canvasRef.current) return;
    const blob = await canvasToBlob(canvasRef.current);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const shareText = `${achievement.achievementAr} في ${achievement.labTitleAr} على SEFT Lab. تحقّق من إنجازي: ${verifyUrl}`;

  const share = async () => {
    setNote(null);
    if (!canvasRef.current) return;
    const blob = await canvasToBlob(canvasRef.current);
    const file = blob ? new File([blob], fileName, { type: 'image/png' }) : null;
    try {
      if (file && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: shareText, title: 'SEFT Lab' });
        return;
      }
      if (navigator.share) {
        await navigator.share({ text: shareText, url: verifyUrl, title: 'SEFT Lab' });
        return;
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
    }
    await download();
    setNote('حمّلنا البطاقة كصورة، ارفعها على المنصة اللي بدك إياها.');
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNote(verifyUrl);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[520px]">
        <DialogTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-[#2F6BFF]" aria-hidden="true" />
          بطاقة إنجازك
        </DialogTitle>
        <DialogDescription>
          شاركها مع زملائك. كل إنجاز موثّق يرفع ترتيب جامعتك، وأي حد بيقدر يتحقّق منه من بروفايلك.
        </DialogDescription>

        <canvas
          ref={setCanvas}
          width={1080}
          height={1350}
          role="img"
          aria-label={`${data.studentName}، ${data.university}: ${data.achievementAr}`}
          className="mx-auto mt-3 block aspect-[4/5] w-full max-w-[400px] rounded-[18px] bg-[#0A1630] shadow-lg"
        />

        <p className="mt-3 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
          {ranking.status === 'loading' && 'جاري حساب ترتيب جامعتك…'}
          {ranking.status === 'ready' &&
            (uniRow ? (
              <>
                {data.university} الآن بالمرتبة{' '}
                <bdi dir="ltr" className="font-tabular font-bold text-[#047857] dark:text-[#34D399]">#{uniRow.rank}</bdi>{' '}
                من بين <bdi dir="ltr" className="font-tabular">{ranking.rows.length}</bdi> جامعة.{' '}
                <Link href="/leaderboard#universities" className="font-semibold text-[#2F6BFF] underline-offset-2 hover:underline">
                  شوف الترتيب
                </Link>
              </>
            ) : (
              'سجّل الدخول وحدّد جامعتك في البروفايل حتى تنحسب إنجازاتك لجامعتك.'
            ))}
          {ranking.status === 'error' && 'ما قدرنا نجيب ترتيب الجامعات هلّق.'}
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={share} className={cn(btn, 'bg-[#2F6BFF] text-white hover:bg-[#1D4ED8]')}>
            <Share2 className="h-4 w-4" aria-hidden="true" />
            مشاركة
          </button>
          <button
            type="button"
            onClick={download}
            className={cn(btn, 'border border-[#E2E8F0] text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:text-white')}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            تحميل الصورة
          </button>
          <button
            type="button"
            onClick={copyLink}
            className={cn(btn, 'border border-[#E2E8F0] text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:text-white')}
          >
            {copied ? <Check className="h-4 w-4 text-[#10B981]" aria-hidden="true" /> : <Link2 className="h-4 w-4" aria-hidden="true" />}
            {copied ? 'انتسخ الرابط' : 'نسخ رابط التحقّق'}
          </button>
        </div>
        {note && (
          <p role="status" className="mt-2 text-center text-xs break-all text-[#475569] dark:text-[#CBD5E1]">
            {note}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
