'use client';

import React, { useEffect, useRef, useState } from 'react';
import { BookOpenCheck, Brain, ChevronDown, Loader2, SearchX, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { StudyAnswer, StudyResult } from '@/lib/study-ai/search';

interface Turn {
  id: number;
  q: string;
  loading: boolean;
  error?: string;
  result?: StudyResult;
}

const EXAMPLES = [
  'ليش المسحوبات بتنقص رأس المال؟',
  'شو الفرق بين الذمم الدائنة وأوراق الدفع؟',
  'شو طبيعة الالتزامات، مدين ولا دائن؟',
  'شو يعني ميزان المراجعة؟',
  'ما هو مبدأ الحيطة والحذر؟',
  'شو يعني القيد المزدوج؟',
];

export default function StudyAiPage() {
  const [q, setQ] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const busy = turns.some((t) => t.loading);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nextId = useRef(1);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns]);

  const ask = async (text: string) => {
    const question = text.trim();
    if (!question || busy) return;
    const id = nextId.current++;
    setTurns((t) => [...t, { id, q: question, loading: true }]);
    setQ('');
    try {
      const res = await fetch('/api/study-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q: question }),
      });
      const data = (await res.json()) as { ok: boolean } & StudyResult;
      if (!res.ok || !data.ok) throw new Error('failed');
      setTurns((t) => t.map((x) => (x.id === id ? { ...x, loading: false, result: data } : x)));
    } catch {
      setTurns((t) => t.map((x) => (x.id === id ? { ...x, loading: false, error: 'صار خلل بالاتصال. جرّب كمان مرة.' } : x)));
    }
    inputRef.current?.focus();
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col pb-40">
      <header className="space-y-1">
        <div className="flex items-center gap-2 text-xs font-bold text-[#2F6BFF]">
          <Brain className="h-4 w-4" />
          <span>محاسبة 1 · من منهجك</span>
        </div>
        <h1 className="text-2xl font-bold text-[#0A1630] sm:text-3xl dark:text-white">الذكاء الدراسي</h1>
        <p className="text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
          اسأل أي سؤال بالمحاسبة بكلامك. بندوّر بنصوص المنهج على المعنى، وبنطلّعلك الجملة اللي فيها الجواب مع مصدرها. ما في تأليف: كل جواب من المنهج نفسه.
        </p>
      </header>

      {turns.length === 0 && (
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          {EXAMPLES.map((e) => (
            <button
              key={e}
              type="button"
              onClick={() => ask(e)}
              className="flex items-center gap-2 rounded-[16px] border border-[#E2E8F0] bg-white px-4 py-3 text-start text-sm font-medium text-[#334155] transition-colors hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#CBD5E1]"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[#2F6BFF]" />
              {e}
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 space-y-6">
        {turns.map((t) => (
          <div key={t.id} className="space-y-3">
            <div className="flex justify-start">
              <p className="max-w-[85%] rounded-[18px] rounded-ss-md bg-[#2F6BFF] px-4 py-2.5 text-sm font-medium text-white">{t.q}</p>
            </div>
            {t.loading && (
              <p className="flex items-center gap-2 text-sm text-[#64748B]">
                <Loader2 className="h-4 w-4 animate-spin" />
                بدوّر بالمنهج...
              </p>
            )}
            {t.error && <p className="text-sm text-red-600">{t.error}</p>}
            {t.result && <ResultView result={t.result} />}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(q);
        }}
        className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+76px)] z-30 mx-auto w-full max-w-3xl px-3 lg:bottom-6"
      >
        <div className="flex items-end gap-2 rounded-[22px] border border-[#CBD5E1] bg-white p-2 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.25)] dark:border-[#334155] dark:bg-[#0A1630]">
          <textarea
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                ask(q);
              }
            }}
            rows={1}
            maxLength={300}
            placeholder="اكتب سؤالك... مثلاً: شو يعني الذمم المدينة؟"
            className="max-h-32 min-h-[44px] flex-1 resize-none bg-transparent px-3 py-2.5 text-[15px] outline-none dark:text-white"
          />
          <Button type="submit" size="icon" disabled={!q.trim() || busy} className="h-11 w-11 shrink-0 rounded-full" aria-label="اسأل">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4 rtl:-scale-x-100" />}
          </Button>
        </div>
      </form>
    </div>
  );
}

function ResultView({ result }: { result: StudyResult }) {
  const [main, ...more] = result.answers;
  const [open, setOpen] = useState(false);

  if (!main) {
    return <NoAnswer />;
  }

  return (
    <div className="space-y-3">
      {!result.confident && (
        <p className="flex items-start gap-2 rounded-[14px] bg-[#FFFBEB] p-3 text-xs leading-relaxed text-[#92400E] dark:bg-[#2A1F05] dark:text-[#FCD34D]">
          <SearchX className="mt-0.5 h-4 w-4 shrink-0" />
          ما لقيت جواب دقيق لسؤالك بالمنهج. هاد أقرب إشي لقيته، وجرّب تصيغ السؤال بكلمات ثانية.
        </p>
      )}
      <AnswerCard a={main} primary />
      {more.length > 0 && (
        <div>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#2F6BFF]"
          >
            <ChevronDown className={cn('h-4 w-4 transition-transform', open && 'rotate-180')} />
            {open ? 'خبّي' : `مصادر ثانية مرتبطة (${more.length})`}
          </button>
          {open && (
            <div className="mt-2 space-y-2">
              {more.map((a) => (
                <AnswerCard key={a.id} a={a} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function NoAnswer() {
  return (
    <p className="flex items-start gap-2 rounded-[14px] bg-[#F1F5F9] p-3 text-sm text-[#475569] dark:bg-[#0E1A38] dark:text-[#94A3B8]">
      <SearchX className="mt-0.5 h-4 w-4 shrink-0" />
      ما لقيت إشي بالمنهج عن هالسؤال. جرّب تكتبه بكلمات ثانية، أو اسأل عن مصطلح محاسبي معيّن.
    </p>
  );
}

function AnswerCard({ a, primary }: { a: StudyAnswer; primary?: boolean }) {
  const [full, setFull] = useState(false);
  const hl = a.sentences[a.highlight];
  const others = a.sentences.length > 1;
  return (
    <div
      className={cn(
        'rounded-[20px] border bg-white p-4 dark:bg-[#0A1630]',
        primary ? 'border-[#2F6BFF]/40 shadow-[0_8px_24px_-14px_rgba(47,107,255,0.45)]' : 'border-[#E2E8F0] dark:border-[#1E325C]'
      )}
    >
      <p className="text-xs font-bold text-[#64748B]">{a.title}</p>
      <p className={cn('mt-2 leading-[1.9] text-[#0A1630] dark:text-white', primary ? 'text-[16px] font-semibold' : 'text-sm font-medium')}>
        <mark className="rounded bg-[#FEF08A] px-1 text-inherit dark:bg-[#854D0E]/60">{hl}</mark>
      </p>
      {others && (
        <>
          {full && (
            <p className="mt-3 text-sm leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">
              {a.sentences.map((s, i) =>
                i === a.highlight ? (
                  <mark key={i} className="rounded bg-[#FEF08A]/70 px-0.5 text-inherit dark:bg-[#854D0E]/50">
                    {s}{' '}
                  </mark>
                ) : (
                  <span key={i}>{s} </span>
                )
              )}
            </p>
          )}
          <button type="button" onClick={() => setFull((f) => !f)} className="mt-2 text-xs font-bold text-[#2F6BFF]">
            {full ? 'خبّي النص الكامل' : 'اعرض الفقرة كاملة'}
          </button>
        </>
      )}
      <p className="mt-3 flex items-center gap-1.5 border-t border-[#E2E8F0] pt-2 text-[11px] font-bold text-[#64748B] dark:border-[#1E325C]">
        <BookOpenCheck className="h-3.5 w-3.5 text-[#10B981]" />
        المصدر: {a.source}
      </p>
    </div>
  );
}
