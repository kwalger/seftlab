'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight, FileText, Minus, Plus, Sparkles } from 'lucide-react';
import { PageHeader } from '@/components/dashboard/ui-kit';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { pageSrc, STUDY_FILES, type StudyFile } from '@/data/studyFiles';

const FILTERS = ['الكل', 'ملخص', 'ورقة عمل', 'أمثلة', 'حلول'] as const;
type Filter = (typeof FILTERS)[number];

const block = (e: React.SyntheticEvent) => e.preventDefault();

export default function SummariesPage() {
  const [filter, setFilter] = useState<Filter>('الكل');
  const [open, setOpen] = useState<StudyFile | null>(null);

  const openFile = (f: StudyFile | null) => {
    setOpen(f);
    window.scrollTo({ top: 0 });
  };

  if (open) return <Viewer file={open} onBack={() => openFile(null)} />;

  const files = filter === 'الكل' ? STUDY_FILES : STUDY_FILES.filter((f) => f.kind === filter);

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-20">
      <PageHeader
        title="الملخصات وأوراق العمل"
        description="ملخصات وأوراق عمل وحلول محاسبة 1، بتقرأها هون جوّا الموقع مباشرة بدون تحميل."
        actions={
          <Link href="/student/exam-bank">
            <Button size="sm" className="gap-1.5">
              <Sparkles className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>التدرب في بنك الأسئلة والامتحانات</span>
            </Button>
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-[20px] border border-[#E3E8F0] bg-white p-2.5 shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={cn(
              'rounded-[14px] px-3.5 py-1.5 text-xs font-semibold transition-all',
              filter === f ? 'bg-[#2F6BFF] text-white shadow-xs' : 'text-[#526077] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#1E325C]'
            )}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {files.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => openFile(f)}
            className="group flex flex-col overflow-hidden rounded-[20px] border border-[#E3E8F0] bg-white text-start shadow-xs transition-all hover:-translate-y-0.5 hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630]"
          >
            <span className="relative block aspect-[3/4] overflow-hidden border-b border-[#E3E8F0] bg-[#F8FAFC] dark:border-[#1E325C]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pageSrc(f.id, 1)}
                alt=""
                loading="lazy"
                draggable={false}
                onContextMenu={block}
                className="h-full w-full select-none object-cover object-top transition-transform group-hover:scale-[1.02]"
              />
              <span className="absolute end-2 top-2 rounded-full bg-[#0A1630]/80 px-2 py-0.5 text-[10px] font-bold text-white">{f.kind}</span>
            </span>
            <span className="flex flex-1 flex-col p-3">
              <span className="text-sm font-bold leading-snug text-[#0A1630] dark:text-white">{f.title}</span>
              <span className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#526077] dark:text-[#94A3B8]">{f.description}</span>
              <span className="mt-auto flex items-center gap-1 pt-2 text-[11px] font-bold text-[#2F6BFF]">
                <FileText className="h-3.5 w-3.5" />
                {f.pages} صفحة · اقرأ
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* عارض الملف: صفحات صور جوّا الموقع، بدون زر تحميل                       */
/* ------------------------------------------------------------------ */
const ZOOMS = [60, 75, 90, 100, 125, 150];

function Viewer({ file, onBack }: { file: StudyFile; onBack: () => void }) {
  const [zoom, setZoom] = useState(3);
  const [current, setCurrent] = useState(1);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setCurrent(Number((visible.target as HTMLElement).dataset.page));
      },
      { threshold: [0.25, 0.5, 0.75] }
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [file.id]);

  const goTo = useCallback(
    (p: number) => {
      const n = Math.min(file.pages, Math.max(1, p));
      refs.current[n - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [file.pages]
  );

  return (
    <div className="mx-auto max-w-5xl space-y-4 pb-24" onContextMenu={block}>
      <div className="sticky top-[calc(env(safe-area-inset-top)+64px)] z-20 sm:top-[88px] flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-[#E2E8F0] bg-white/95 px-3 py-2 shadow-sm backdrop-blur dark:border-[#1E325C] dark:bg-[#0A1630]/95">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-sm font-bold text-[#475569] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#0E1A38]"
        >
          <ArrowRight className="h-4 w-4" />
          كل الملفات
        </button>
        <p className="order-last w-full truncate text-center text-sm font-bold text-[#0A1630] sm:order-none sm:w-auto dark:text-white">{file.title}</p>
        <div className="flex items-center gap-1">
          <IconBtn label="الصفحة السابقة" onClick={() => goTo(current - 1)} disabled={current <= 1}>
            <ChevronRight className="h-4 w-4" />
          </IconBtn>
          <span className="min-w-[64px] text-center font-tabular text-xs font-bold text-[#334155] dark:text-[#CBD5E1]">
            {current} / {file.pages}
          </span>
          <IconBtn label="الصفحة التالية" onClick={() => goTo(current + 1)} disabled={current >= file.pages}>
            <ChevronLeft className="h-4 w-4" />
          </IconBtn>
          <span className="mx-1 h-5 w-px bg-[#E2E8F0] dark:bg-[#1E325C]" />
          <IconBtn label="تصغير" onClick={() => setZoom((z) => Math.max(0, z - 1))} disabled={zoom === 0}>
            <Minus className="h-4 w-4" />
          </IconBtn>
          <span className="hidden min-w-[44px] text-center font-tabular text-xs font-bold text-[#334155] sm:inline dark:text-[#CBD5E1]">{ZOOMS[zoom]}%</span>
          <IconBtn label="تكبير" onClick={() => setZoom((z) => Math.min(ZOOMS.length - 1, z + 1))} disabled={zoom === ZOOMS.length - 1}>
            <Plus className="h-4 w-4" />
          </IconBtn>
        </div>
      </div>

      {file.author && <p className="text-center text-xs text-[#64748B]">إعداد: {file.author}</p>}

      <div className="overflow-x-auto">
        <div className="mx-auto space-y-4" style={{ width: `${ZOOMS[zoom]}%`, minWidth: ZOOMS[zoom] > 100 ? `${ZOOMS[zoom]}%` : undefined }}>
          {Array.from({ length: file.pages }, (_, i) => (
            <div
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              data-page={i + 1}
              className="relative scroll-mt-36 sm:scroll-mt-44 overflow-hidden bg-white shadow-[0_10px_30px_-12px_rgba(15,23,42,0.35)]"
              style={{ aspectRatio: String(file.ratio) }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pageSrc(file.id, i + 1)}
                alt={`${file.title} · صفحة ${i + 1}`}
                loading={i < 2 ? 'eager' : 'lazy'}
                draggable={false}
                onContextMenu={block}
                onDragStart={block}
                className="pointer-events-none h-full w-full select-none"
              />
              <span className="absolute bottom-2 start-2 rounded-full bg-[#0A1630]/70 px-2 py-0.5 font-tabular text-[10px] font-bold text-white">
                {i + 1}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-9 w-9 items-center justify-center rounded-full text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-30 dark:text-[#CBD5E1] dark:hover:bg-[#0E1A38]"
    >
      {children}
    </button>
  );
}
