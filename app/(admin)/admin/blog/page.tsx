'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, ExternalLink, PenLine, RefreshCw, XCircle } from 'lucide-react';
import { EmptyState, PageHeader } from '@/components/dashboard/ui-kit';
import { Button } from '@/components/ui/button';
import { BlogBody } from '@/components/blog/blocks';
import { CATEGORY_LABEL } from '@/lib/blog/types';
import { parseBody, seoChecks, type CommunityPost, type CommunityStatus } from '@/lib/blog/community';
import { cn } from '@/lib/utils';

const TABS: { id: CommunityStatus; label: string }[] = [
  { id: 'pending', label: 'بانتظار الموافقة' },
  { id: 'published', label: 'منشورة' },
  { id: 'rejected', label: 'مرفوضة' },
];

function fmt(iso: string) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('ar-JO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

function Review({ post, onDone }: { post: CommunityPost; onDone: () => void }) {
  const [open, setOpen] = useState(post.status === 'pending');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const seo = seoChecks({ ...post, tags: post.tags.join('، ') });

  const act = async (action: 'approve' | 'reject' | 'unpublish') => {
    if (action !== 'approve' && !note.trim() && action === 'reject') {
      setErr('اكتب سبب الرفض عشان يوصل للكاتب.');
      return;
    }
    setBusy(true);
    setErr('');
    const r = await fetch('/api/admin/blog', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: post.slug, action, note }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok && d.ok) onDone();
    else setErr(d.error || 'ما زبطت العملية.');
  };

  return (
    <article className="rounded-[16px] border border-[#E3E8F0] bg-white p-4 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-[#0A1630] dark:text-white">{post.title}</h3>
          <p className="mt-1 text-xs text-[#64748B]">
            {post.authorName || 'بدون اسم'}
            {post.authorUsername && (
              <>
                {' '}
                (<Link href={`/students/${post.authorUsername}`} className="underline" target="_blank">@{post.authorUsername}</Link>)
              </>
            )}{' '}
            · {CATEGORY_LABEL[post.category]} · {fmt(post.createdAt)} · SEO {seo.score}%
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {post.status === 'published' && (
            <Link href={`/blog/${encodeURIComponent(post.slug)}`} target="_blank" className="inline-flex min-h-[36px] items-center gap-1 rounded-[10px] border px-3 text-xs font-bold">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              فتح
            </Link>
          )}
          <Button variant="outline" size="sm" onClick={() => setOpen((o) => !o)}>
            {open ? 'إخفاء' : 'قراءة المقال'}
          </Button>
        </div>
      </div>

      {open && (
        <div className="mt-4 border-t border-[#E3E8F0] pt-4 dark:border-[#1E325C]">
          <p className="text-xs font-bold text-[#64748B]">الرابط: /blog/{post.slug}</p>
          <p className="mt-2 rounded-[10px] bg-[#F8FAFC] p-3 text-[13px] leading-[1.8] dark:bg-[#070D1F]">
            <b>وصف جوجل: </b>
            {post.description}
          </p>
          <p className="mt-2 flex flex-wrap gap-1.5">
            {post.tags.map((t) => (
              <span key={t} className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-bold text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]">
                #{t}
              </span>
            ))}
          </p>
          {post.coverImage && (
            // eslint-disable-next-line @next/next/no-img-element -- صورة خارجية للمراجعة
            <img src={post.coverImage} alt={post.coverAlt} referrerPolicy="no-referrer" className="mt-3 aspect-[1200/630] w-full max-w-xl rounded-[12px] border object-cover" />
          )}
          <div className="mt-3 max-h-[480px] overflow-y-auto rounded-[12px] border border-[#E3E8F0] p-4 dark:border-[#1E325C]">
            <BlogBody blocks={parseBody(post.body)} />
          </div>

          <div className="mt-4 space-y-2">
            {post.status !== 'published' && (
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="سبب الرفض أو ملاحظة للكاتب (مطلوب عند الرفض)"
                className="min-h-[60px] w-full rounded-[10px] border border-[#E3E8F0] p-2 text-sm dark:border-[#1E325C] dark:bg-[#070D1F]"
              />
            )}
            {err && <p className="text-xs font-semibold text-[#DC2626]">{err}</p>}
            <div className="flex flex-wrap gap-2">
              {post.status !== 'published' && (
                <Button size="sm" disabled={busy} onClick={() => act('approve')} className="bg-[#059669] hover:bg-[#047857]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  موافقة ونشر
                </Button>
              )}
              {post.status === 'pending' && (
                <Button size="sm" variant="outline" disabled={busy} onClick={() => act('reject')} className="text-[#DC2626]">
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  رفض
                </Button>
              )}
              {post.status === 'published' && (
                <Button size="sm" variant="outline" disabled={busy} onClick={() => act('unpublish')} className="text-[#DC2626]">
                  إلغاء النشر
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default function AdminBlogPage() {
  const [posts, setPosts] = useState<CommunityPost[] | null>(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<CommunityStatus>('pending');

  const load = useCallback(async () => {
    setError('');
    const r = await fetch('/api/admin/blog', { cache: 'no-store' });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d.ok) setPosts(d.posts);
    else setError(d.error || 'تعذّر تحميل المقالات.');
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- تحميل أولي من الـ API
    void load();
  }, [load]);

  const list = (posts ?? []).filter((p) => p.status === tab);
  const count = (s: CommunityStatus) => (posts ?? []).filter((p) => p.status === s).length;

  return (
    <div>
      <PageHeader
        title="مقالات المدونة"
        description="مقالات المستخدمين ما بتظهر بالمدونة إلا بعد موافقتك. مقالاتك إنت بتنشر مباشرة."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              تحديث
            </Button>
            <Link href="/blog/write" className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#2F6BFF] px-3 text-sm font-semibold text-white">
              <PenLine className="h-4 w-4" aria-hidden="true" />
              اكتب مقال
            </Link>
          </div>
        }
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn('min-h-[38px] rounded-full px-4 text-xs font-bold', tab === t.id ? 'bg-[#0A1630] text-white dark:bg-white dark:text-[#0A1630]' : 'bg-[#F1F5F9] text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]')}
          >
            {t.label} ({count(t.id)})
          </button>
        ))}
      </div>
      {error && <p className="mb-4 rounded-[12px] bg-[#FEF2F2] p-3 text-sm text-[#991B1B]">{error}</p>}
      {posts === null && !error ? (
        <p className="py-10 text-center text-sm text-[#64748B]">جاري التحميل…</p>
      ) : list.length === 0 ? (
        <EmptyState title="ما في مقالات هون" description={tab === 'pending' ? 'لما حدا يرسل مقال رح يظهر هون لتوافق عليه.' : 'لسا ما في شي.'} />
      ) : (
        <div className="space-y-3">
          {list.map((p) => (
            <Review key={p.slug} post={p} onDone={() => void load()} />
          ))}
        </div>
      )}
    </div>
  );
}
