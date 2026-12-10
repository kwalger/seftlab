import Link from 'next/link';
import { CATEGORY_LABEL, readingMinutes, type BlogPost } from '@/lib/blog';

export function formatArDate(iso: string): string {
  return new Intl.DateTimeFormat('ar-JO', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`)
  );
}

export function readingLabel(post: BlogPost): string {
  const n = readingMinutes(post);
  return n === 1 ? 'دقيقة قراءة' : n === 2 ? 'دقيقتان قراءة' : `${n} دقائق قراءة`;
}

export function PostCard({ post }: { post: BlogPost }) {
  return (
    <article className="relative flex h-full flex-col rounded-[20px] border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630]">
      <p className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
        <span className="rounded-full bg-[#2F6BFF]/10 px-2.5 py-1 text-[#2F6BFF]">{CATEGORY_LABEL[post.category]}</span>
        <span className="text-[#64748B]">
          <time dateTime={post.publishedAt}>{formatArDate(post.publishedAt)}</time> · {readingLabel(post)}
        </span>
      </p>
      <h2 className="mt-3 text-lg font-extrabold leading-snug text-[#0A1630] dark:text-white">
        <Link href={`/blog/${encodeURIComponent(post.slug)}`} className="after:absolute after:inset-0 hover:text-[#2F6BFF]">
          {post.title}
        </Link>
      </h2>
      <p className="mt-2 text-[13px] leading-[1.9] text-[#526077] dark:text-[#94A3B8]">{post.description}</p>
    </article>
  );
}
