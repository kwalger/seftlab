'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, Eye, PenLine, Send, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CATEGORY_LABEL, type BlogCategory } from '@/lib/blog/types';
import {
  LIMITS,
  isSafeImageUrl,
  parseBody,
  parseTags,
  seoChecks,
  slugify,
  type CommunityStatus,
  type FieldErrors,
  type SubmissionInput,
} from '@/lib/blog/community';
import { BlogBody } from './blocks';

const DRAFT_KEY = 'seft-blog-draft-v1';
const EMPTY: SubmissionInput = { title: '', description: '', category: '', tags: '', body: '', coverImage: '', coverAlt: '', slug: '' };

const STATUS: Record<CommunityStatus, { label: string; cls: string; Icon: typeof Clock }> = {
  pending: { label: 'بانتظار الموافقة', cls: 'bg-[#FEF3C7] text-[#92400E]', Icon: Clock },
  published: { label: 'منشور', cls: 'bg-[#D1FAE5] text-[#065F46]', Icon: CheckCircle2 },
  rejected: { label: 'مرفوض', cls: 'bg-[#FEE2E2] text-[#991B1B]', Icon: XCircle },
};

const inputCls =
  'w-full rounded-[12px] border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm text-[#0A1630] focus:border-[#2F6BFF] focus:outline-none dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white';

const BODY_HINT = `## عنوان فرعي
فقرة عادية. اترك سطر فاضي بين الفقرات.

- نقطة
- نقطة ثانية

1. خطوة أولى
2. خطوة ثانية

> نصيحة أو ملاحظة مهمة

![وصف الصورة](https://example.com/image.jpg)`;

type Mine = { slug: string; title: string; status: CommunityStatus; reviewNote: string; createdAt: string };
type Auth = { state: 'loading' } | { state: 'out' } | { state: 'in'; isAdmin: boolean; mine: Mine[] };

function Field({ label, hint, error, count, children }: { label: string; hint?: string; error?: string; count?: { n: number; ideal: readonly [number, number] }; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-bold text-[#0A1630] dark:text-white">{label}</span>
        {count && (
          <span className={cn('font-tabular text-[11px] font-bold', count.n >= count.ideal[0] && count.n <= count.ideal[1] ? 'text-[#047857]' : 'text-[#B45309]')}>
            {count.n} / {count.ideal[0]}–{count.ideal[1]}
          </span>
        )}
      </div>
      {hint && <p className="mb-1.5 mt-0.5 text-[11px] leading-[1.8] text-[#64748B]">{hint}</p>}
      {children}
      {error && <p className="mt-1 text-xs font-semibold text-[#DC2626]">{error}</p>}
    </div>
  );
}

export function WriteArticle() {
  const [auth, setAuth] = useState<Auth>({ state: 'loading' });
  const [form, setForm] = useState<SubmissionInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string; slug?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);

  const loadMine = async () => {
    const r = await fetch('/api/blog/posts', { cache: 'no-store' });
    if (r.status === 401) return setAuth({ state: 'out' });
    const d = await r.json().catch(() => null);
    setAuth({ state: 'in', isAdmin: Boolean(d?.isAdmin), mine: Array.isArray(d?.posts) ? d.posts : [] });
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DRAFT_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- استرجاع المسودة مرة وحدة بعد التحميل
      if (saved) setForm({ ...EMPTY, ...JSON.parse(saved) });
    } catch {}
    void loadMine();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
    } catch {}
  }, [form]);

  const set = (k: keyof SubmissionInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const seo = useMemo(() => seoChecks(form), [form]);
  const tags = parseTags(form.tags);
  const blocks = useMemo(() => parseBody(form.body), [form.body]);
  const slug = slugify(form.slug || form.title);

  const submit = async () => {
    setBusy(true);
    setMsg(null);
    setErrors({});
    try {
      const r = await fetch('/api/blog/posts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.ok) {
        localStorage.removeItem(DRAFT_KEY);
        setForm(EMPTY);
        setMsg({
          ok: true,
          slug: d.slug,
          text: d.status === 'published' ? 'انتشر المقال.' : 'وصل مقالك! رح يظهر بالمدونة بعد ما يراجعه فريق المبادرة ويوافق عليه.',
        });
        void loadMine();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        if (d.errors) setErrors(d.errors);
        setMsg({ ok: false, text: d.error || 'في حقول بدها تصحيح.' });
      }
    } catch {
      setMsg({ ok: false, text: 'صار خطأ بالاتصال، جرّب مرة ثانية.' });
    } finally {
      setBusy(false);
    }
  };

  if (auth.state === 'loading') return <div className="py-24 text-center text-sm text-[#64748B]">جاري التحميل…</div>;

  if (auth.state === 'out') {
    return (
      <div dir="rtl" className="mx-auto max-w-xl px-4 py-20 text-center">
        <PenLine className="mx-auto h-10 w-10 text-[#2F6BFF]" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-extrabold text-[#0A1630] dark:text-white">اكتب مقالك بمدونة SEFT Lab</h1>
        <p className="mt-2 text-sm leading-[1.9] text-[#526077]">سجّل دخول عشان تكتب مقال. المقال بيظهر باسمك بعد موافقة فريق المبادرة.</p>
        <Link href="/login?from=/blog/write" className="mt-6 inline-flex min-h-[44px] items-center rounded-[12px] bg-[#2F6BFF] px-6 text-sm font-bold text-white">
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  return (
    <div dir="rtl" className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
      <p className="text-xs font-bold text-[#2F6BFF]">مدونة SEFT Lab</p>
      <h1 className="mt-1 text-2xl font-extrabold text-[#0A1630] sm:text-3xl dark:text-white">اكتب مقال</h1>
      <p className="mt-2 max-w-3xl text-sm leading-[1.9] text-[#526077] dark:text-[#94A3B8]">
        {auth.isAdmin
          ? 'إنت أدمن: مقالك بينشر مباشرة.'
          : 'مقالك بيوصل لفريق المبادرة، وبعد الموافقة بينشر باسمك. اكتب محتوى أصلي من عندك: النسخ من كتب أو مواقع ثانية بيترفض.'}
      </p>

      {msg && (
        <div className={cn('mt-4 rounded-[14px] p-4 text-sm font-semibold', msg.ok ? 'bg-[#ECFDF5] text-[#065F46]' : 'bg-[#FEF2F2] text-[#991B1B]')}>
          {msg.text}{' '}
          {msg.ok && msg.slug && auth.isAdmin && (
            <Link href={`/blog/${encodeURIComponent(msg.slug)}`} className="underline">
              افتح المقال
            </Link>
          )}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-5 rounded-[20px] border border-[#E2E8F0] bg-white p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
          <Field label="عنوان المقال" hint="حط الكلمة اللي الناس بتبحث عنها بالعنوان، مثل: «كيف تحسب نقطة التعادل»." error={errors.title} count={{ n: form.title.trim().length, ideal: [30, 65] }}>
            <input className={inputCls} value={form.title} onChange={set('title')} maxLength={LIMITS.title.max} />
          </Field>

          <Field label="رابط المقال (اختياري)" hint="بينعمل تلقائياً من العنوان. ممكن تكتبه بالإنجليزي إذا بدك." error={errors.slug}>
            <input className={inputCls} dir="ltr" value={form.slug} onChange={set('slug')} placeholder={slug || 'break-even-point'} />
            <p className="mt-1 truncate text-[11px] text-[#64748B]" dir="ltr">seftlab.com/blog/{slug || '…'}</p>
          </Field>

          <Field label="الوصف (بيظهر بنتائج جوجل)" hint="جملتين بتلخّصوا المقال وبيشجّعوا القارئ يضغط." error={errors.description} count={{ n: form.description.trim().length, ideal: [120, 160] }}>
            <textarea className={cn(inputCls, 'min-h-[80px]')} value={form.description} onChange={set('description')} maxLength={LIMITS.description.max} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="التصنيف" error={errors.category}>
              <select className={inputCls} value={form.category} onChange={set('category')}>
                <option value="">اختار…</option>
                {(Object.keys(CATEGORY_LABEL) as BlogCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABEL[c]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="الهاشتاجات" hint="افصل بينهم بفاصلة. أول هاشتاج = الكلمة المفتاحية الأساسية." error={errors.tags}>
              <input className={inputCls} value={form.tags} onChange={set('tags')} placeholder="نقطة التعادل، محاسبة إدارية، مشاريع صغيرة" />
            </Field>
          </div>
          {tags.length > 0 && (
            <p className="-mt-2 flex flex-wrap gap-1.5">
              {tags.map((t, i) => (
                <span key={t} className={cn('rounded-full px-2.5 py-1 text-[11px] font-bold', i === 0 ? 'bg-[#2F6BFF] text-white' : 'bg-[#F1F5F9] text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]')}>
                  #{t}
                </span>
              ))}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="رابط صورة الغلاف" hint="رابط يبدأ بـ https://. المقاس الأفضل 1200×630." error={errors.coverImage}>
              <input className={inputCls} dir="ltr" value={form.coverImage} onChange={set('coverImage')} placeholder="https://…" />
            </Field>
            <Field label="وصف الصورة (alt)" hint="شو بالصورة؟ جوجل بيقرأه وبيساعد المكفوفين." error={errors.coverAlt}>
              <input className={inputCls} value={form.coverAlt} onChange={set('coverAlt')} maxLength={LIMITS.alt.max} />
            </Field>
          </div>
          {isSafeImageUrl(form.coverImage) && (
            // eslint-disable-next-line @next/next/no-img-element -- معاينة رابط خارجي
            <img src={form.coverImage} alt={form.coverAlt} referrerPolicy="no-referrer" className="aspect-[1200/630] w-full rounded-[14px] border border-[#E2E8F0] object-cover" />
          )}

          <Field label="نص المقال" error={errors.body} hint="تنسيق بسيط: ## للعنوان الفرعي، - للنقاط، 1. للخطوات، > للنصيحة، ![وصف](رابط) لصورة داخل المقال.">
            <div className="mb-2 flex gap-1.5">
              {[
                { on: false, label: 'كتابة', Icon: PenLine },
                { on: true, label: 'معاينة', Icon: Eye },
              ].map(({ on, label, Icon }) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setPreview(on)}
                  aria-pressed={preview === on}
                  className={cn('inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] px-3 text-xs font-bold', preview === on ? 'bg-[#0A1630] text-white dark:bg-white dark:text-[#0A1630]' : 'bg-[#F1F5F9] text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]')}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            {preview ? (
              <div className="min-h-[320px] rounded-[12px] border border-[#E2E8F0] p-4 dark:border-[#1E325C]">
                {blocks.length ? <BlogBody blocks={blocks} /> : <p className="text-sm text-[#64748B]">ما في نص لسا.</p>}
              </div>
            ) : (
              <textarea className={cn(inputCls, 'min-h-[320px] leading-[1.9]')} value={form.body} onChange={set('body')} placeholder={BODY_HINT} />
            )}
            <p className="mt-1 text-[11px] text-[#64748B]">
              {form.body.trim().length} حرف · الحد الأدنى {LIMITS.body.min}
            </p>
          </Field>

          <button
            type="button"
            disabled={busy}
            onClick={submit}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-[12px] bg-[#2F6BFF] px-6 text-sm font-bold text-white disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {busy ? 'جاري الإرسال…' : auth.isAdmin ? 'انشر المقال' : 'أرسل للمراجعة'}
          </button>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 dark:border-[#1E325C] dark:bg-[#0A1630]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#0A1630] dark:text-white">جاهزية SEO</h2>
              <span className={cn('font-tabular text-xl font-extrabold', seo.score >= 80 ? 'text-[#059669]' : seo.score >= 50 ? 'text-[#D97706]' : 'text-[#DC2626]')}>{seo.score}%</span>
            </div>
            <ul className="mt-3 space-y-2">
              {seo.checks.map((c) => (
                <li key={c.id} className="flex items-start gap-2 text-[12px] leading-[1.7] text-[#334155] dark:text-[#CBD5E1]">
                  {c.ok ? <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" aria-hidden="true" /> : <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#CBD5E1]" aria-hidden="true" />}
                  {c.label}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 dark:border-[#1E325C] dark:bg-[#0A1630]">
            <h2 className="text-sm font-extrabold text-[#0A1630] dark:text-white">مقالاتي</h2>
            {auth.mine.length === 0 ? (
              <p className="mt-2 text-xs text-[#64748B]">ما أرسلت مقالات لسا.</p>
            ) : (
              <ul className="mt-2 space-y-2.5">
                {auth.mine.map((p) => {
                  const s = STATUS[p.status];
                  return (
                    <li key={p.slug} className="text-xs">
                      {p.status === 'published' ? (
                        <Link href={`/blog/${encodeURIComponent(p.slug)}`} className="font-bold text-[#0A1630] hover:text-[#2F6BFF] dark:text-white">
                          {p.title}
                        </Link>
                      ) : (
                        <span className="font-bold text-[#0A1630] dark:text-white">{p.title}</span>
                      )}
                      <span className={cn('ms-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold', s.cls)}>
                        <s.Icon className="h-3 w-3" aria-hidden="true" />
                        {s.label}
                      </span>
                      {p.status === 'rejected' && p.reviewNote && <p className="mt-1 text-[11px] text-[#991B1B]">ملاحظة المراجع: {p.reviewNote}</p>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
