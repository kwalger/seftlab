'use client';

/**
 * امتحانات الميد (سنوات سابقة) بشكل الورقة الأصلية: نفس الترويسة والترقيم
 * وترتيب الصفحات والجداول. الطالب بيكتب اسمه، بيضع دائرة على الإجابة،
 * وبيعبّي القيود والقوائم داخل الورقة. ظروف امتحان حقيقية: مؤقت وما في
 * تصحيح قبل التسليم.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, FileText, Landmark, RotateCcw, Send, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { examTotal, letterOf, MID_EXAMS, type Block, type JCol, type MidExam } from '@/data/midExams';

/* ------------------------------------------------------------------ */
/* حالة المحاولة (محفوظة على الجهاز)                                   */
/* ------------------------------------------------------------------ */
interface Attempt {
  startedAt: number;
  submittedAt: number | null;
  mcq: Record<string, number>;
  text: Record<string, string>;
  self: Record<string, number>;
}

const storageKey = (id: string) => `seft-mid-exam-v1:${id}`;
const freshAttempt = (): Attempt => ({ startedAt: Date.now(), submittedAt: null, mcq: {}, text: {}, self: {} });

function loadAttempt(id: string): Attempt | null {
  try {
    const raw = window.localStorage.getItem(storageKey(id));
    return raw ? (JSON.parse(raw) as Attempt) : null;
  } catch {
    return null;
  }
}

const num = (s: string | undefined) => {
  if (!s) return NaN;
  const western = s.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[,،\s]/g, '');
  return western === '' ? NaN : Number(western);
};

const INK = 'text-[#1a3fb8]';

/* ------------------------------------------------------------------ */
/* التصحيح                                                              */
/* ------------------------------------------------------------------ */
interface QuestionScore {
  id: string;
  label: string;
  marks: number;
  grading: 'auto' | 'self';
  estimated?: boolean;
  score: number | null;
  hint?: { ok: number; of: number };
}

function scoreExam(exam: MidExam, a: Attempt): { rows: QuestionScore[]; total: number; max: number; pending: number } {
  const all = exam.pages.flat();
  const rows = exam.questions.map<QuestionScore>((q) => {
    const own = all.filter((b) => 'q' in b && b.q === q.id);
    if (q.grading === 'auto') {
      const mcqs = own.filter((b): b is Extract<Block, { t: 'mcq' }> => b.t === 'mcq');
      const fields = own.flatMap((b) => (b.t === 'fields' ? b.items.map((it, i) => ({ id: `${b.id}:${i}`, answer: it.answer })) : []));
      const slots = mcqs.length + fields.length;
      const right =
        mcqs.filter((m) => a.mcq[m.id] === m.correct).length + fields.filter((f) => num(a.text[f.id]) === f.answer).length;
      return { ...q, score: slots ? Math.round(((q.marks * right) / slots) * 100) / 100 : 0, hint: { ok: right, of: slots } };
    }
    // عملي: علامة ذاتية + خانات مفحوصة آلياً كمؤشر
    let ok = 0;
    let of = 0;
    for (const b of own) {
      if (b.t === 'checks') {
        b.items.forEach((it, i) => {
          of += 1;
          if (num(a.text[`${b.id}:${i}`]) === it.answer) ok += 1;
        });
      }
      if (b.t === 'tacc') {
        of += 1;
        if (num(a.text[`${b.id}:bal`]) === b.balance.amount && a.text[`${b.id}:side`] === b.balance.side) ok += 1;
      }
    }
    return { ...q, score: a.self[q.id] ?? null, hint: of ? { ok, of } : undefined };
  });
  const total = rows.reduce((s, r) => s + (r.score ?? 0), 0);
  return { rows, total: Math.round(total * 100) / 100, max: examTotal(exam), pending: rows.filter((r) => r.score === null).length };
}

/* ------------------------------------------------------------------ */
/* قائمة الامتحانات                                                     */
/* ------------------------------------------------------------------ */
export function MidExamsSection({ onHome }: { onHome: () => void }) {
  const [open, setOpen] = useState<{ exam: MidExam; attempt: Attempt | null } | null>(null);

  if (open) {
    return (
      <MidExamPaper
        key={open.exam.id}
        exam={open.exam}
        initial={open.attempt}
        onBack={() => {
          setOpen(null);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-20">
      <button
        type="button"
        onClick={onHome}
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 text-sm font-bold text-[#475569] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#0E1A38]"
      >
        <ArrowRight className="h-4 w-4" />
        بنك الأسئلة والامتحانات
      </button>
      <div>
        <p className="text-xs font-bold text-[#2F6BFF]">محاسبة 1 · جامعة الزرقاء · سنوات سابقة</p>
        <h1 className="mt-1 text-2xl font-bold text-[#0A1630] sm:text-3xl dark:text-white">امتحان الميد</h1>
        <p className="mt-1 text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
          أوراق امتحانات نصفية حقيقية بنفس شكلها، صفحة بصفحة. بتكتب اسمك، بتضع دائرة على الإجابة، وبتعبّي القيود والقوائم جوّا الورقة.
          ظروف امتحان حقيقية: مؤقت، وما في تصحيح ولا تلميح لحد ما تسلّم.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {MID_EXAMS.map((exam) => (
          <button
            key={exam.id}
            type="button"
            onClick={() => {
              setOpen({ exam, attempt: loadAttempt(exam.id) });
              window.scrollTo({ top: 0 });
            }}
            className="flex flex-col rounded-[22px] border border-[#E2E8F0] bg-white p-5 text-start transition-colors hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630]"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-xs font-bold text-[#2F6BFF]">{exam.term}</span>
              <span className="font-tabular text-xs font-bold text-[#64748B]">{exam.date}</span>
            </span>
            <span className="mt-3 text-lg font-bold text-[#0A1630] dark:text-white">{exam.title}</span>
            <span className="mt-1 text-xs text-[#526077] dark:text-[#94A3B8]">
              مدرس المادة: {exam.instructor} · {exam.questions.length} أسئلة · {examTotal(exam)} علامة
            </span>
            {exam.missing && <span className="mt-2 text-[11px] leading-relaxed text-[#B45309]">ملاحظة: {exam.missing}</span>}
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#2F6BFF]">
              <FileText className="h-4 w-4" />
              افتح الورقة
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* الورقة                                                               */
/* ------------------------------------------------------------------ */
interface PaperCtx {
  exam: MidExam;
  a: Attempt;
  done: boolean;
  setText: (k: string, v: string) => void;
  pick: (id: string, i: number) => void;
}

function MidExamPaper({ exam, initial, onBack }: { exam: MidExam; initial: Attempt | null; onBack: () => void }) {
  const [a, setA] = useState<Attempt | null>(initial);
  const [now, setNow] = useState(() => Date.now());
  const duration = exam.durationMin * 60_000;
  const done = Boolean(a?.submittedAt);

  useEffect(() => {
    if (a) window.localStorage.setItem(storageKey(exam.id), JSON.stringify(a));
  }, [a, exam.id]);

  useEffect(() => {
    if (!a || a.submittedAt) return;
    const t = window.setInterval(() => {
      const at = Date.now();
      setNow(at);
      setA((prev) => (prev && !prev.submittedAt && at - prev.startedAt >= duration ? { ...prev, submittedAt: at } : prev));
    }, 1000);
    return () => window.clearInterval(t);
  }, [a, duration]);

  const result = useMemo(() => (a ? scoreExam(exam, a) : null), [a, exam]);

  if (!a) {
    return (
      <div className="mx-auto max-w-2xl space-y-5 pb-20">
        <BackLink onBack={onBack} />
        <div className="rounded-[24px] border border-[#E2E8F0] bg-white p-6 dark:border-[#1E325C] dark:bg-[#0A1630]">
          <p className="text-xs font-bold text-[#2F6BFF]">{exam.term} · {exam.date}</p>
          <h1 className="mt-1 text-2xl font-bold text-[#0A1630] dark:text-white">{exam.title}</h1>
          <ul className="mt-4 space-y-2 text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
            <li>• المدة: {exam.durationMin} دقيقة، والمؤقت بيبدأ أول ما تضغط «ابدأ». لما يخلص الوقت الورقة بتتسلّم لحالها.</li>
            <li>• ما في تصحيح ولا تلميحات قبل التسليم، زي القاعة بالضبط.</li>
            <li>• أسئلة الاختيار بتتصحح آلياً. الأسئلة العملية بتقارنها بالحل النموذجي وبتحط علامتك بنفسك، ومعك خانات بتنفحص آلياً كمؤشر.</li>
            <li>• المجموع: {examTotal(exam)} علامة.</li>
          </ul>
          {exam.missing && <p className="mt-3 rounded-[14px] bg-[#FFFBEB] p-3 text-xs leading-relaxed text-[#92400E]">{exam.missing}</p>}
          <Button type="button" className="mt-5 w-full gap-2 font-bold" onClick={() => setA(freshAttempt())}>
            <Clock className="h-4 w-4" />
            ابدأ الامتحان ({exam.durationMin} دقيقة)
          </Button>
        </div>
      </div>
    );
  }

  const left = Math.max(0, duration - (now - a.startedAt));
  const mm = String(Math.floor(left / 60_000)).padStart(2, '0');
  const ss = String(Math.floor((left % 60_000) / 1000)).padStart(2, '0');

  const ctx: PaperCtx = {
    exam,
    a,
    done,
    setText: (k, v) => setA((p) => (p && !p.submittedAt ? { ...p, text: { ...p.text, [k]: v } } : p)),
    pick: (id, i) => setA((p) => (p && !p.submittedAt ? { ...p, mcq: { ...p.mcq, [id]: i } } : p)),
  };

  const submit = () => {
    if (window.confirm('متأكد بدك تسلّم الورقة؟ بعد التسليم ما بتقدر تعدّل.')) setA((p) => (p ? { ...p, submittedAt: Date.now() } : p));
  };
  const retake = () => {
    if (window.confirm('بدك تعيد الامتحان من جديد؟ إجاباتك الحالية رح تنمسح.')) setA(freshAttempt());
  };

  return (
    <div className="mx-auto max-w-[900px] space-y-4 pb-24">
      <div className="sticky top-[calc(env(safe-area-inset-top)+64px)] z-20 sm:top-[88px] flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-[#E2E8F0] bg-white/95 px-3 py-2 shadow-sm backdrop-blur dark:border-[#1E325C] dark:bg-[#0A1630]/95">
        <BackLink onBack={onBack} />
        {!done ? (
          <div className="flex items-center gap-2">
            <span className={cn('inline-flex items-center gap-1 font-tabular text-sm font-bold', left < 5 * 60_000 ? 'text-red-600' : 'text-[#0A1630] dark:text-white')}>
              <Clock className="h-4 w-4" />
              {mm}:{ss}
            </span>
            <Button type="button" size="sm" className="gap-1.5 font-bold" onClick={submit}>
              <Send className="h-3.5 w-3.5" />
              سلّم الورقة
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <span className="font-tabular text-sm font-bold text-[#0A1630] dark:text-white">
              {result?.total} / {result?.max}
            </span>
            <Button type="button" size="sm" variant="outline" className="gap-1.5 font-bold" onClick={retake}>
              <RotateCcw className="h-3.5 w-3.5" />
              أعد الامتحان
            </Button>
          </div>
        )}
      </div>

      {done && result && (
        <ResultCard
          rows={result.rows}
          total={result.total}
          max={result.max}
          pending={result.pending}
          setSelf={(q, v) => setA((p) => (p ? { ...p, self: { ...p.self, [q]: v } } : p))}
        />
      )}

      {exam.missing && (
        <p className="rounded-[14px] bg-[#FFFBEB] p-3 text-xs leading-relaxed text-[#92400E] dark:bg-[#2A1F05] dark:text-[#FCD34D]">{exam.missing}</p>
      )}

      {exam.pages.map((blocks, i) => (
        <PaperPage key={i} ctx={ctx} pageNo={exam.firstPage + i} blocks={blocks} />
      ))}

      {!done && (
        <div className="flex justify-center">
          <Button type="button" className="gap-2 px-8 font-bold" onClick={submit}>
            <Send className="h-4 w-4" />
            سلّم الورقة
          </Button>
        </div>
      )}
    </div>
  );
}

function BackLink({ onBack }: { onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-sm font-bold text-[#475569] hover:bg-[#F1F5F9] dark:text-[#94A3B8] dark:hover:bg-[#0E1A38]"
    >
      <ArrowRight className="h-4 w-4" />
      كل الامتحانات
    </button>
  );
}

function ResultCard({
  rows,
  total,
  max,
  pending,
  setSelf,
}: {
  rows: QuestionScore[];
  total: number;
  max: number;
  pending: number;
  setSelf: (q: string, v: number) => void;
}) {
  return (
    <div className="rounded-[22px] border border-[#E2E8F0] bg-white p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <p className="text-xs font-bold text-[#2F6BFF]">نتيجتك</p>
      <p className="mt-1 font-tabular text-3xl font-extrabold text-[#0A1630] dark:text-white">
        {total} <span className="text-lg text-[#64748B]">/ {max}</span>
      </p>
      {pending > 0 && (
        <p className="mt-1 text-xs text-[#B45309]">
          ضايل {pending} {pending === 1 ? 'سؤال عملي' : 'أسئلة عملية'}: قارن إجابتك بالحل النموذجي تحت كل سؤال وحط علامتك.
        </p>
      )}
      <ul className="mt-4 space-y-2">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-[#F8FAFC] px-3 py-2 text-sm dark:bg-[#070D1F]">
            <span className="font-bold text-[#0A1630] dark:text-white">
              {r.label}
              <span className="ms-2 text-xs font-medium text-[#64748B]">
                ({r.marks} علامة{r.estimated ? '، مش مطبوعة بالورقة ومقدّرة' : ''})
              </span>
            </span>
            {r.grading === 'auto' ? (
              <span className="font-tabular font-bold text-[#0A1630] dark:text-white">
                {r.score} / {r.marks}
                {r.hint && <span className="ms-2 text-xs font-medium text-[#64748B]">({r.hint.ok} من {r.hint.of} صح)</span>}
              </span>
            ) : (
              <span className="flex items-center gap-2">
                {r.hint && (
                  <span className="text-xs text-[#64748B]">
                    الخانات المفحوصة: {r.hint.ok}/{r.hint.of}
                  </span>
                )}
                <select
                  aria-label={`علامتك في ${r.label}`}
                  value={r.score ?? ''}
                  onChange={(e) => setSelf(r.id, Number(e.target.value))}
                  className="rounded-lg border border-[#CBD5E1] bg-white px-2 py-1 font-tabular text-sm dark:border-[#334155] dark:bg-[#0A1630]"
                >
                  <option value="" disabled>
                    علامتك
                  </option>
                  {Array.from({ length: r.marks * 2 + 1 }, (_, i) => i / 2).map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
                <span className="font-tabular text-xs text-[#64748B]">/ {r.marks}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* صفحة ورقية                                                          */
/* ------------------------------------------------------------------ */
function PaperPage({ ctx, pageNo, blocks }: { ctx: PaperCtx; pageNo: number; blocks: Block[] }) {
  const { exam } = ctx;
  const boxed = exam.header.layout === 'shared' || exam.header.layout === 'missing';
  return (
    <section
      dir="rtl"
      className="relative mx-auto flex min-h-[1060px] w-full flex-col bg-white px-5 py-6 text-[13.5px] leading-[1.75] text-black shadow-[0_10px_30px_-12px_rgba(15,23,42,0.35)] sm:px-10 sm:py-8"
      style={{ fontFamily: 'Arial, "Simplified Arabic", Tahoma, sans-serif' }}
    >
      {pageNo === exam.firstPage && (
        <span className="pointer-events-none absolute left-3 top-2 text-[10px] font-medium text-[#94A3B8]">نسخة تدريبية · SEFT Lab</span>
      )}
      {!exam.footer.form && <p className="mb-2 text-center text-[12px]">{pageNo}</p>}
      <div className={cn('flex flex-1 flex-col gap-3', boxed && 'border border-black p-3 sm:p-4')}>
        {blocks.map((b, i) => (
          <BlockView key={i} ctx={ctx} b={b} />
        ))}
      </div>
      <footer className="mt-6 text-[11.5px]">
        {exam.footer.pageOf && <p className="text-center font-bold">Page {pageNo} of {exam.footer.pageOf}</p>}
        {exam.footer.form ? (
          <div className="mt-1 flex items-center justify-between gap-3">
            <span>رقم النموذج: {exam.footer.form}</span>
            <span>الإصدار: {exam.footer.issue}</span>
            <span>تاريخ الإصدار: {exam.footer.issueDate}</span>
          </div>
        ) : (
          <p className="text-center">{pageNo}</p>
        )}
      </footer>
    </section>
  );
}

function BlockView({ ctx, b }: { ctx: PaperCtx; b: Block }) {
  switch (b.t) {
    case 'header':
      return <PaperHeader ctx={ctx} />;
    case 'title':
      return <p className="font-bold underline-offset-4">{b.text}</p>;
    case 'text':
      return <p className={cn('whitespace-pre-line', b.bold && 'font-bold', b.center && 'text-center', b.underline && 'underline')}>{b.text}</p>;
    case 'lines':
      return (
        <ol className="space-y-1 ps-1">
          {b.items.map((t, i) => (
            <li key={i} className="flex gap-2 font-bold">
              <span className="shrink-0">{(b.start ?? 1) + i}.</span>
              <span className="whitespace-pre-line">{t}</span>
            </li>
          ))}
        </ol>
      );
    case 'clo':
      return (
        <table className="mx-auto border-collapse text-center text-[12px] font-bold">
          <tbody>
            <tr>{b.head.map((h, i) => <td key={i} className="border border-black px-3 py-0.5">{h}</td>)}</tr>
            <tr>{b.vals.map((v, i) => <td key={i} className="border border-black px-3 py-0.5">{v}</td>)}</tr>
          </tbody>
        </table>
      );
    case 'table':
      return <DataTable b={b} />;
    case 'answerTable':
      return <AnswerTable ctx={ctx} b={b} />;
    case 'mcq':
      return <Mcq ctx={ctx} b={b} />;
    case 'journal':
      return <Journal ctx={ctx} b={b} />;
    case 'tacc':
      return <TAccount ctx={ctx} b={b} />;
    case 'statement':
      return <Statement ctx={ctx} b={b} />;
    case 'checks':
      return <Checks ctx={ctx} b={b} />;
    case 'fields':
      return <Fields ctx={ctx} b={b} />;
    case 'analysis':
      return <Analysis ctx={ctx} b={b} />;
    case 'model':
      return ctx.done ? <ModelBox title={b.title} text={b.text} /> : null;
    case 'note':
      return <p className="text-xs text-[#64748B]">{b.text}</p>;
    case 'end':
      return <p className="mt-auto pt-6 text-center font-bold">انتهت الأسئلة</p>;
  }
}

/* ---------- الترويسة ---------- */
function Emblem() {
  return (
    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-black/70" aria-hidden="true">
      <Landmark className="h-7 w-7 text-black/70" />
    </div>
  );
}

function PaperHeader({ ctx }: { ctx: PaperCtx }) {
  const { exam, a, done, setText } = ctx;
  const h = exam.header;
  const col = (lines: string[], align: string) => (
    <div className={cn('space-y-0.5 text-[12.5px] font-bold', align)}>
      {lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
    </div>
  );
  const student = (
    <div className={cn('flex flex-wrap items-end gap-x-6 gap-y-2 py-2 font-bold', h.layout === 'shared' ? 'border border-black px-3' : 'border-y border-black')}>
      {h.studentFields.map((f, i) =>
        f.startsWith('الرقم المتسلسل') ? (
          <span key={f}>{f}</span>
        ) : (
          <label key={f} className="flex min-w-[200px] flex-1 items-end gap-2">
            <span className="shrink-0">{f}:</span>
            <input
              value={a.text[`student:${i}`] ?? ''}
              onChange={(e) => setText(`student:${i}`, e.target.value)}
              readOnly={done}
              className={cn('min-w-0 flex-1 border-b border-dotted border-black/60 bg-transparent px-1 text-[14px] outline-none', INK)}
            />
          </label>
        )
      )}
    </div>
  );

  if (h.layout === 'missing') {
    return (
      <div className="space-y-2">
        <p className="border border-dashed border-black/40 p-2 text-center text-[12px] text-black/60">
          الصفحة الأولى من هاي الورقة (الغلاف) مش موجودة بالنسخة المصوّرة
        </p>
        {student}
      </div>
    );
  }
  if (h.layout === 'course') {
    return (
      <div className="space-y-2">
        <div className="text-center font-bold">
          <Emblem />
          {h.center?.map((l) => <p key={l}>{l}</p>)}
        </div>
        <div className="flex items-end justify-between gap-4">
          {col(h.right, 'text-right')}
          {col(h.left, 'text-right')}
        </div>
        {student}
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-3">
        {col(h.right, 'text-right')}
        <div className="pt-1 text-center font-bold">
          <Emblem />
          <p className="mt-1">جامعة الزرقاء</p>
        </div>
        {col(h.left, 'text-right')}
      </div>
      {student}
    </div>
  );
}

/* ---------- جداول المعطيات ---------- */
function DataTable({ b }: { b: Extract<Block, { t: 'table' }> }) {
  return (
    <div className={cn('overflow-x-auto', b.narrow && 'mx-auto')}>
      {b.caption && <p className="mb-1 text-center font-bold">{b.caption}</p>}
      <table className={cn('border-collapse text-center text-[12.5px]', b.narrow ? 'mx-auto min-w-[320px]' : 'w-full')}>
        {b.head && (
          <thead>
            <tr>
              {b.head.map((h, i) => (
                <th key={i} className="border border-black bg-black/5 px-2 py-0.5 font-bold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {b.rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={cn('border border-black px-2 py-0.5 font-bold', j === 0 && b.head?.[1] === 'مدين' && 'text-right')}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {b.foot && (
          <tfoot>
            <tr>
              {b.foot.map((c, i) => (
                <td key={i} className="border border-black bg-black/10 px-2 py-0.5 font-bold">
                  {c}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

/* ---------- الاختيار من متعدد ---------- */
function Mcq({ ctx, b }: { ctx: PaperCtx; b: Extract<Block, { t: 'mcq' }> }) {
  const { exam, a, done, pick } = ctx;
  const chosen = a.mcq[b.id];
  return (
    <div className="space-y-1">
      <p className="whitespace-pre-line font-bold">
        {b.n && <span className="me-1">{b.n}.</span>}
        {b.prompt}
      </p>
      <div className={cn(b.layout === 'row' ? 'grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2 lg:grid-cols-4' : 'space-y-1')}>
        {b.options.map((opt, i) => {
          const isChosen = chosen === i;
          const isRight = done && i === b.correct;
          const isWrong = done && isChosen && i !== b.correct;
          return (
            <button
              key={i}
              type="button"
              disabled={done}
              onClick={() => pick(b.id, i)}
              aria-pressed={isChosen}
              className="flex items-start gap-1.5 rounded px-1 text-start font-bold hover:bg-black/[0.04] disabled:hover:bg-transparent"
            >
              <span
                className={cn(
                  'flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full border-2 border-transparent text-[13px]',
                  isChosen && !done && `border-[#1a3fb8] ${INK}`,
                  isRight && 'border-emerald-600 text-emerald-700',
                  isWrong && 'border-red-600 text-red-600'
                )}
              >
                {letterOf(exam.letters, i)}
              </span>
              <span className={cn('whitespace-pre-line pt-[1px]', isWrong && 'line-through decoration-red-600')}>
                {'. '}
                {opt}
              </span>
            </button>
          );
        })}
      </div>
      {done && (
        <p
          className={cn(
            'mt-1 flex items-start gap-1.5 rounded-md px-2 py-1 text-[12.5px] font-medium',
            chosen === b.correct ? 'bg-emerald-50 text-emerald-900' : 'bg-red-50 text-red-900'
          )}
        >
          {chosen === b.correct ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>
            {chosen === undefined ? 'ما جاوبت. ' : ''}الإجابة: {letterOf(exam.letters, b.correct)}. {b.explain}
          </span>
        </p>
      )}
    </div>
  );
}

function AnswerTable({ ctx, b }: { ctx: PaperCtx; b: Extract<Block, { t: 'answerTable' }> }) {
  const { exam, a, done } = ctx;
  const all = exam.pages.flat();
  const correctOf = (id: string) => (all.find((x) => x.t === 'mcq' && x.id === id) as Extract<Block, { t: 'mcq' }> | undefined)?.correct;
  const label = (s?: string) => (s ? <td className="border border-black bg-black/5 px-2 py-0.5 text-[12px] font-bold">{s}</td> : null);
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-center text-[12.5px] font-bold">
        <tbody>
          {b.outcomes && (
            <tr>
              {label(b.labels[0])}
              {b.outcomes.map((o, i) => (
                <td key={i} className="border border-black px-1 py-0.5">
                  {o}
                </td>
              ))}
            </tr>
          )}
          <tr>
            {label(b.outcomes ? b.labels[1] : b.labels[0])}
            {b.ids.map((_, i) => (
              <td key={i} className="border border-black px-1 py-0.5">
                {i + 1}
              </td>
            ))}
          </tr>
          <tr>
            {label(b.outcomes ? b.labels[2] : b.labels[1])}
            {b.ids.map((id) => {
              const v = a.mcq[id];
              const ok = v !== undefined && v === correctOf(id);
              return (
                <td key={id} className={cn('h-8 border border-black px-1 text-[15px]', !done && INK, done && (ok ? 'text-emerald-700' : 'text-red-600'))}>
                  {v !== undefined ? letterOf(exam.letters, v) : ''}
                </td>
              );
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/* ---------- دفتر اليومية ---------- */
function JournalHead({ cols }: { cols: JCol[] }) {
  const amount = cols.filter((c) => c.group === 'amount');
  return (
    <thead>
      <tr>
        {cols.map((c, i) => {
          if (c.group === 'amount') {
            return i === cols.findIndex((x) => x.group === 'amount') ? (
              <th key="amt" colSpan={amount.length} className="border border-black bg-black/10 py-0.5">
                المبلغ
              </th>
            ) : null;
          }
          return (
            <th key={c.key} rowSpan={amount.length ? 2 : 1} className="border border-black bg-black/10 px-1 py-0.5" style={{ width: c.w }}>
              {c.label}
            </th>
          );
        })}
      </tr>
      {amount.length > 0 && (
        <tr>
          {amount.map((c) => (
            <th key={c.key} className="border border-black bg-black/10 py-0.5" style={{ width: c.w }}>
              {c.label}
            </th>
          ))}
        </tr>
      )}
    </thead>
  );
}

function Journal({ ctx, b }: { ctx: PaperCtx; b: Extract<Block, { t: 'journal' }> }) {
  const { a, done, setText } = ctx;
  const rows = Array.from({ length: b.to - b.from }, (_, i) => b.from + i);
  return (
    <div className="space-y-2">
      {b.title && <p className="text-center font-bold">{b.title}</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] table-fixed border-collapse text-center text-[12.5px] font-bold">
          <JournalHead cols={b.cols} />
          <tbody>
            {rows.map((r) => (
              <tr key={r}>
                {b.cols.map((c) => (
                  <td key={c.key} className="border border-black p-0 align-top">
                    <textarea
                      aria-label={`${c.label} · السطر ${r + 1}`}
                      value={a.text[`${b.id}:${r}:${c.key}`] ?? ''}
                      onChange={(e) => setText(`${b.id}:${r}:${c.key}`, e.target.value)}
                      readOnly={done}
                      rows={4}
                      className={cn('block w-full resize-none bg-transparent px-1 py-1 text-[13px] leading-[1.6] outline-none focus:bg-[#1a3fb8]/[0.04]', INK, c.key === 'desc' || c.key === 'acc' ? 'text-right' : 'text-center')}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {done && b.model && (
        <div className="rounded-md border border-emerald-600/40 bg-emerald-50/60 p-2">
          <p className="mb-1 text-[12.5px] font-bold text-emerald-800">الحل النموذجي</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] table-fixed border-collapse text-[12.5px]">
              <JournalHead cols={b.cols} />
              <tbody>
                {b.model.map((row, i) => (
                  <tr key={i}>
                    {b.cols.map((c) => (
                      <td key={c.key} className={cn('whitespace-pre border border-black/60 px-1 py-1 align-top font-bold', c.key === 'desc' || c.key === 'acc' || c.key === 'treat' ? 'whitespace-pre-wrap text-right' : 'text-center')}>
                        {row[c.key] ?? ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- حساب على شكل T ---------- */
function TAccount({ ctx, b }: { ctx: PaperCtx; b: Extract<Block, { t: 'tacc' }> }) {
  const { a, done, setText } = ctx;
  const balOk = num(a.text[`${b.id}:bal`]) === b.balance.amount && a.text[`${b.id}:side`] === b.balance.side;
  const side = (key: 'dr' | 'cr', label: string) => (
    <div className={cn('flex flex-col', key === 'dr' && 'border-l-2 border-black')}>
      <p className="px-2 text-[12px] font-bold">{label}</p>
      <textarea
        aria-label={`${b.title} · ${label}`}
        value={a.text[`${b.id}:${key}`] ?? ''}
        onChange={(e) => setText(`${b.id}:${key}`, e.target.value)}
        readOnly={done}
        rows={6}
        className={cn('w-full resize-none bg-transparent px-2 py-1 text-[13px] leading-[1.7] outline-none', INK)}
      />
    </div>
  );
  return (
    <div className="mx-auto w-full max-w-[620px] space-y-1">
      <p className="text-center font-bold">{b.title}</p>
      <div className="grid grid-cols-2 border-t-2 border-black">
        {side('dr', b.sides[0])}
        {side('cr', b.sides[1])}
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-1 text-[12.5px] font-bold">
        <span>الرصيد:</span>
        <input
          inputMode="decimal"
          aria-label={`رصيد ${b.title}`}
          value={a.text[`${b.id}:bal`] ?? ''}
          onChange={(e) => setText(`${b.id}:bal`, e.target.value)}
          readOnly={done}
          className={cn('w-28 border-b border-dotted border-black/60 bg-transparent px-1 text-center font-tabular outline-none', INK)}
        />
        <select
          aria-label="نوع الرصيد"
          value={a.text[`${b.id}:side`] ?? ''}
          onChange={(e) => setText(`${b.id}:side`, e.target.value)}
          disabled={done}
          className={cn('border-b border-dotted border-black/60 bg-transparent px-1 outline-none', INK)}
        >
          <option value="">مدين/دائن</option>
          <option value="مدين">مدين</option>
          <option value="دائن">دائن</option>
        </select>
        {done && (
          <span className={cn('inline-flex items-center gap-1', balOk ? 'text-emerald-700' : 'text-red-600')}>
            {balOk ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            {b.balance.amount} رصيد {b.balance.side}
          </span>
        )}
      </div>
      {done && (
        <div className="rounded-md border border-emerald-600/40 bg-emerald-50/60 p-2 text-[12.5px] font-bold">
          <p className="mb-1 text-emerald-800">الحل النموذجي · {b.title}</p>
          <div className="grid grid-cols-2 border-t border-black/70">
            <div className="border-l border-black/70 p-1">
              {b.model.dr.map((l) => <p key={l}>{l}</p>)}
              <p className="mt-1 border-t border-black/40">المجموع {b.model.drTotal}</p>
            </div>
            <div className="p-1">
              {b.model.cr.map((l) => <p key={l}>{l}</p>)}
              <p className="mt-1 border-t border-black/40">المجموع {b.model.crTotal}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- القوائم المالية ---------- */
function Statement({ ctx, b }: { ctx: PaperCtx; b: Extract<Block, { t: 'statement' }> }) {
  const { a, done, setText } = ctx;
  const rows = Math.max(3, b.height * 2);
  const area = (k: string, label: string) => (
    <textarea
      aria-label={label}
      value={a.text[k] ?? ''}
      onChange={(e) => setText(k, e.target.value)}
      readOnly={done}
      rows={rows}
      className={cn('block w-full resize-y bg-transparent px-2 py-1 text-[13px] leading-[1.7] outline-none', INK)}
    />
  );
  return (
    <div className="mx-auto w-full max-w-[640px] space-y-1">
      <div className="text-center font-bold">
        {b.lines.map((l) => (
          <p key={l} className={l.endsWith('.') && l.length < 4 ? 'text-right' : undefined}>
            {l}
          </p>
        ))}
      </div>
      {b.cols ? (
        <table className="w-full table-fixed border-collapse text-[12.5px] font-bold">
          <thead>
            <tr>
              {b.cols.map((c) => (
                <th key={c} className="border border-black bg-black/10 py-0.5">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {b.cols.map((c, i) => (
                <td key={c} className="border border-black p-0 align-top">
                  {area(`${b.id}:${i}`, `${b.lines.join(' ')} · ${c}`)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      ) : (
        <div className="border border-black">{area(`${b.id}:0`, b.lines.join(' '))}</div>
      )}
    </div>
  );
}

/* ---------- خانات مفحوصة آلياً ---------- */
function Checks({ ctx, b }: { ctx: PaperCtx; b: Extract<Block, { t: 'checks' }> }) {
  const { a, done, setText } = ctx;
  return (
    <div className="rounded-md border border-dashed border-[#2F6BFF]/60 bg-[#2F6BFF]/[0.04] p-2 text-[12.5px]">
      <p className="mb-1 font-bold text-[#1E3A8A]">النسخة الرقمية · اكتب الأرقام النهائية ليتم فحصها آلياً</p>
      <div className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {b.items.map((it, i) => {
          const k = `${b.id}:${i}`;
          const ok = num(a.text[k]) === it.answer;
          return (
            <label key={it.label} className="flex items-center gap-2 font-bold">
              <span className="min-w-[150px]">{it.label}:</span>
              <input
                inputMode="decimal"
                value={a.text[k] ?? ''}
                onChange={(e) => setText(k, e.target.value)}
                readOnly={done}
                className={cn('w-24 border-b border-dotted border-black/60 bg-transparent px-1 text-center font-tabular outline-none', INK)}
              />
              {done &&
                (ok ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="صح" />
                ) : (
                  <span className="inline-flex items-center gap-1 text-red-600">
                    <XCircle className="h-4 w-4" aria-label="غلط" />
                    {it.answer}
                  </span>
                ))}
            </label>
          );
        })}
      </div>
    </div>
  );
}

function Fields({ ctx, b }: { ctx: PaperCtx; b: Extract<Block, { t: 'fields' }> }) {
  const { a, done, setText } = ctx;
  return (
    <ol className="space-y-1.5">
      {b.items.map((it, i) => {
        const k = `${b.id}:${i}`;
        const ok = num(a.text[k]) === it.answer;
        return (
          <li key={it.label} className="flex flex-wrap items-center gap-2 font-bold">
            <span>{i + 1}.</span>
            <span>{it.label}</span>
            <input
              inputMode="decimal"
              aria-label={it.label}
              value={a.text[k] ?? ''}
              onChange={(e) => setText(k, e.target.value)}
              readOnly={done}
              className={cn('w-32 border-b border-dotted border-black/60 bg-transparent px-1 text-center font-tabular outline-none', INK)}
            />
            {done &&
              (ok ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-label="صح" />
              ) : (
                <span className="inline-flex items-center gap-1 text-red-600">
                  <XCircle className="h-4 w-4" aria-label="غلط" />
                  {it.answer}
                </span>
              ))}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- تحليل وفق معادلة الميزانية ---------- */
function Analysis({ ctx, b }: { ctx: PaperCtx; b: Extract<Block, { t: 'analysis' }> }) {
  const { a, done, setText } = ctx;
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] table-fixed border-collapse text-center text-[12px] font-bold">
          <thead>
            <tr>
              {b.cols.map((c) => (
                <th key={c} className="border border-black bg-black/10 px-1 py-0.5">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...b.rows.map((r) => r[0]), 'المجموع'].map((label, r) => (
              <tr key={label}>
                <td className="border border-black px-1">{label}</td>
                {b.cols.slice(1).map((c, j) => (
                  <td key={c} className="border border-black p-0">
                    <input
                      aria-label={`${c} · ${label}`}
                      value={a.text[`${b.id}:${r}:${j}`] ?? ''}
                      onChange={(e) => setText(`${b.id}:${r}:${j}`, e.target.value)}
                      readOnly={done}
                      className={cn('w-full bg-transparent py-1 text-center font-tabular outline-none', INK)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {done && (
        <div className="rounded-md border border-emerald-600/40 bg-emerald-50/60 p-2">
          <p className="mb-1 text-[12.5px] font-bold text-emerald-800">الحل النموذجي</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] table-fixed border-collapse text-center text-[12px] font-bold">
              <thead>
                <tr>
                  {b.cols.map((c) => (
                    <th key={c} className="border border-black/60 px-1 py-0.5">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...b.rows, b.totals].map((r, i) => (
                  <tr key={i} className={i === b.rows.length ? 'bg-black/5' : undefined}>
                    {r.map((c, j) => (
                      <td key={j} className="border border-black/60 px-1 py-0.5 font-tabular">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function ModelBox({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-md border border-emerald-600/40 bg-emerald-50/60 p-2 text-[12.5px]">
      <p className="mb-1 font-bold text-emerald-800">{title}</p>
      <p className="whitespace-pre-line font-medium leading-[1.8] text-black">{text}</p>
    </div>
  );
}
