import type { Metadata } from 'next';
import Link from 'next/link';
import { CATEGORY_LABEL, type BlogCategory } from '@/lib/blog';
import { listAllPosts } from '@/lib/server/blog-feed';
import { PostCard } from '@/components/blog/post-card';
import { getBreadcrumbJsonLd, safeJsonLdStringify } from '@/lib/seo/json-ld';

const description =
  'مدونة SEFT Lab: شروحات محاسبة وتسويق بأمثلة محلولة، قوانين وجداول جاهزة للامتحان وسوق العمل، وأخبار المبادرة ومختبراتها المجانية.';

export const metadata: Metadata = {
  title: 'المدونة: شروحات محاسبة وتسويق وأخبار المبادرة',
  description,
  alternates: { canonical: '/blog', types: { 'application/rss+xml': '/blog/rss.xml' } },
  openGraph: {
    title: 'مدونة SEFT Lab',
    description,
    url: '/blog',
    type: 'website',
    siteName: 'SEFT Lab',
    locale: 'ar_JO',
    images: [{ url: '/opengraph-image' }],
  },
};

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const FILTERS: BlogCategory[] = ['accounting', 'marketing', 'news'];

export default async function BlogIndexPage() {
  const posts = await listAllPosts();
  const jsonLd = getBreadcrumbJsonLd([
    { name: 'الرئيسية', path: '/' },
    { name: 'المدونة', path: '/blog' },
  ]);
  return (
    <div dir="rtl" className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLd) }} />
      <p className="text-xs font-bold text-[#2F6BFF]">مدونة SEFT Lab</p>
      <h1 className="mt-2 text-3xl font-extrabold leading-tight text-[#0A1630] sm:text-4xl dark:text-white">
        افهم الدرس، وبعدين طبّقه بالمختبر
      </h1>
      <p className="mt-3 max-w-3xl text-sm leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">{description}</p>
      <Link
        href="/blog/write"
        className="mt-4 inline-flex min-h-[42px] items-center rounded-[12px] bg-[#2F6BFF] px-5 text-sm font-bold text-white hover:bg-[#1E56E0]"
      >
        اكتب مقالك وانشره باسمك
      </Link>
      <nav aria-label="أقسام المدونة" className="mt-5 flex flex-wrap gap-2">
        {FILTERS.map((c) => (
          <a
            key={c}
            href={`#${c}`}
            className="inline-flex min-h-[40px] items-center rounded-full border border-[#E2E8F0] bg-white px-4 text-xs font-bold text-[#475569] hover:border-[#2F6BFF] hover:text-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#CBD5E1]"
          >
            {CATEGORY_LABEL[c]}
          </a>
        ))}
      </nav>

      {FILTERS.map((c) => {
        const list = posts.filter((p) => p.category === c);
        if (!list.length) return null;
        return (
          <section key={c} id={c} className="mt-10 scroll-mt-24">
            <h2 className="text-xl font-extrabold text-[#0A1630] dark:text-white">{CATEGORY_LABEL[c]}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((p) => (
                <PostCard key={p.slug} post={p} />
              ))}
            </div>
          </section>
        );
      })}

      <p className="mt-12 text-center text-xs text-[#64748B]">
        بدك تطبّق؟{' '}
        <Link href="/labs" className="font-bold text-[#2F6BFF] underline underline-offset-4">
          شوف المختبرات المجانية
        </Link>
      </p>
    </div>
  );
}
