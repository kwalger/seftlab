'use client';

import React, { useRef, useState } from 'react';
import { DoorOpen, Hash, Loader2, RotateCcw, Search, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Result =
  | { status: 'found'; firstName: string; serial: number; hall: string }
  | { status: 'ambiguous' }
  | { status: 'not_found' };

type Step = 'first' | 'full';

export default function MidSeatPage() {
  const [step, setStep] = useState<Step>('first');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [found, setFound] = useState<Extract<Result, { status: 'found' }> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = name.trim();
    if (!q) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/public/mid-seat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: q }),
      });
      const data = (await res.json()) as { ok: boolean } & Result;
      if (!res.ok || !data.ok) throw new Error('failed');
      if (data.status === 'found') {
        setFound(data);
      } else if (data.status === 'ambiguous') {
        if (step === 'first') {
          setStep('full');
          setName((n) => `${n.trim()} `);
          setTimeout(() => inputRef.current?.focus(), 0);
        } else {
          setError('في أكثر من طالب بنفس الاسم واسم العيلة. اكتب اسمك الكامل زي ما هو بالكشف (الاسم الرباعي).');
        }
      } else {
        setError(
          step === 'first'
            ? 'ما لقينا هالاسم بالكشف. تأكد من الكتابة واكتب اسمك الأول بس.'
            : 'ما لقينا هالاسم بالكشف. اكتب اسمك الأول واسم العيلة زي ما هم مكتوبين بالكشف.'
        );
      }
    } catch {
      setError('صار خلل بالاتصال. جرّب كمان مرة.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setStep('first');
    setName('');
    setFound(null);
    setError(null);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:py-16">
      <div className="text-center">
        <span className="font-tabular text-xs font-bold tracking-widest text-[#2F6BFF] uppercase">امتحان الميد · محاسبة 1 · شعبة 1</span>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0A1630] sm:text-4xl dark:text-white">وين قاعتي؟</h1>
        <p className="mt-2 text-sm text-[#526077] dark:text-[#94A3B8]">اكتب اسمك وبتطلعلك قاعتك ورقمك التسلسلي.</p>
      </div>

      <div className="mt-8 rounded-[28px] border border-[#E3E8F0] bg-white p-5 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.1)] sm:p-7 dark:border-[#1E325C] dark:bg-[#0A1630]">
        {found ? (
          <div className="text-center">
            <p className="text-sm font-bold text-[#526077] dark:text-[#94A3B8]">
              أهلاً {found.firstName} <span aria-hidden="true">👋</span>
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-[22px] bg-[#2F6BFF] p-5 text-white">
                <DoorOpen className="mx-auto h-6 w-6 opacity-90" />
                <p className="mt-2 text-xs font-bold opacity-90">القاعة</p>
                <p className="font-tabular text-5xl font-extrabold">{found.hall}</p>
              </div>
              <div className="rounded-[22px] bg-[#0A1630] p-5 text-white dark:bg-[#1E325C]">
                <Hash className="mx-auto h-6 w-6 opacity-90" />
                <p className="mt-2 text-xs font-bold opacity-90">رقمك التسلسلي</p>
                <p className="font-tabular text-5xl font-extrabold">{found.serial}</p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-[#64748B]">
              قاعة 201 للتسلسلات من 1 لـ 32، وقاعة 202 من 33 لـ 63. وقّع جنب اسمك بالكشف داخل القاعة. بالتوفيق!
            </p>
            <Button type="button" variant="outline" className="mt-5 gap-1.5" onClick={reset}>
              <RotateCcw className="h-4 w-4" />
              بحث عن اسم ثاني
            </Button>
          </div>
        ) : (
          <form onSubmit={search} className="space-y-4">
            {step === 'full' && (
              <p className="rounded-[16px] bg-[#FFFBEB] p-3 text-sm leading-relaxed text-[#92400E] dark:bg-[#2A1F05] dark:text-[#FCD34D]">
                في أكثر من طالب بهالاسم. اكتب <b>اسمك الأول واسم العيلة</b> (مثلاً: محمد الطوباسي).
              </p>
            )}
            <label className="block">
              <span className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-[#0A1630] dark:text-white">
                <UserRound className="h-4 w-4 text-[#2F6BFF]" />
                {step === 'first' ? 'اسمك الأول' : 'اسمك الأول واسم العيلة'}
              </span>
              <input
                ref={inputRef}
                autoFocus
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                placeholder={step === 'first' ? 'مثلاً: فهد' : 'مثلاً: محمد الطوباسي'}
                autoComplete="off"
                maxLength={80}
                className="h-12 w-full rounded-[16px] border border-[#CBD5E1] bg-white px-4 text-base outline-none focus:border-[#2F6BFF] focus:ring-4 focus:ring-[#2F6BFF]/15 dark:border-[#334155] dark:bg-[#070D1F] dark:text-white"
              />
            </label>
            {error && <p className="text-sm font-medium text-red-600">{error}</p>}
            <div className={cn('flex gap-2', step === 'full' ? 'justify-between' : 'justify-stretch')}>
              {step === 'full' && (
                <Button type="button" variant="outline" onClick={reset}>
                  من جديد
                </Button>
              )}
              <Button type="submit" disabled={loading || !name.trim()} className={cn('h-12 gap-2 font-bold', step === 'first' && 'w-full')}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                طلّعلي قاعتي
              </Button>
            </div>
          </form>
        )}
      </div>
      <p className="mt-4 text-center text-[11px] text-[#94A3B8]">ما بنعرض أسماء الطلاب، بس رقمك وقاعتك.</p>
    </div>
  );
}
