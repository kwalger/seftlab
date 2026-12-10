import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { BlogBody } from '@/components/blog/blocks';
import {
  CATEGORY_LABEL,
  LAB_CTA,
  getArticleJsonLd,
  relatedPosts,
} from '@/lib/blog';
import { FOUNDER_NAME_AR } from '@/lib/founder-profile';
import { PostCard, formatArDate, readingLabel } from '@/components/blog/post-card';
import { getBreadcrumbJsonLd, safeJsonLdStringify } from '@/lib/seo/json-ld';
import { findPost, listAllPosts } from '@/lib/server/blog-feed';

type Props = { params: Promise<{ slug: string }> };

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await findPost(slug);
  // notFound هون (قبل ما تبدأ الصفحة) بيرجّع حالة 404 حقيقية لجوجل
  if (!post) notFound();
  const url = `/blog/${encodeURIComponent(post.slug)}`;
  return {
    title: post.title,
    description: post.description,
    keywords: post.tags,
    authors: [post.author ? { name: post.author.name } : { name: FOUNDER_NAME_AR, url: '/about' }],
    alternates: { canonical: url },
    openGraph: {
      title: post.title,
      description: post.description,
      url,
      type: 'article',
      siteName: 'SEFT Lab',
      locale: 'ar_JO',
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt ?? post.publishedAt,
      tags: post.tags,
      images: [post.cover ? { url: post.cover.src, alt: post.cover.alt } : { url: '/opengraph-image' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
      ...(post.cover ? { images: [post.cover.src] } : {}),
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await findPost(slug);
  if (!post) notFound();
  const cta = post.lab ? LAB_CTA[post.lab] : null;
  const related = relatedPosts(post, 3, await listAllPosts());
  const jsonLd = [
    getArticleJsonLd(post),
    getBreadcrumbJsonLd([
      { name: 'الرئيسية', path: '/' },
      { name: 'المدونة', path: '/blog' },
      { name: post.title, path: `/blog/${encodeURIComponent(post.slug)}` },
    ]),
  ];

  return (
    <div dir="rtl" className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLd) }} />
      <article className="mx-auto max-w-3xl">
        <nav aria-label="مسار التنقل" className="text-xs text-[#64748B]">
          <Link href="/" className="hover:text-[#2F6BFF]">الرئيسية</Link> /{' '}
          <Link href="/blog" className="hover:text-[#2F6BFF]">المدونة</Link> /{' '}
          <Link href={`/blog#${post.category}`} className="hover:text-[#2F6BFF]">{CATEGORY_LABEL[post.category]}</Link>
        </nav>
        <h1 className="mt-3 text-2xl font-extrabold leading-snug text-[#0A1630] sm:text-3xl dark:text-white">{post.title}</h1>
        <p className="mt-3 text-xs text-[#64748B]">
          بقلم{' '}
          {post.author ? (
            post.author.username ? (
              <Link href={`/students/${encodeURIComponent(post.author.username)}`} className="font-bold text-[#334155] hover:text-[#2F6BFF] dark:text-[#CBD5E1]">
                {post.author.name}
              </Link>
            ) : (
              <b className="text-[#334155] dark:text-[#CBD5E1]">{post.author.name}</b>
            )
          ) : (
            <Link href="/about" className="font-bold text-[#334155] hover:text-[#2F6BFF] dark:text-[#CBD5E1]">
              {FOUNDER_NAME_AR}
            </Link>
          )}{' '}
          ·{' '}
          <time dateTime={post.publishedAt}>{formatArDate(post.publishedAt)}</time> · {readingLabel(post)}
        </p>

        {post.cover && (
          <figure className="mt-5">
            {/* eslint-disable-next-line @next/next/no-img-element -- صورة غلاف خارجية */}
            <img src={post.cover.src} alt={post.cover.alt} fetchPriority="high" referrerPolicy="no-referrer" className="aspect-[1200/630] w-full rounded-[18px] border border-[#E2E8F0] object-cover dark:border-[#1E325C]" />
          </figure>
        )}
        <div className="mt-4">
          <BlogBody blocks={post.blocks} />
        </div>

        {cta && (
          <Link
            href={cta.href}
            className="mt-10 flex items-center justify-between gap-4 rounded-[20px] bg-[#0A1630] p-5 text-white transition-colors hover:bg-[#13244A]"
          >
            <span>
              <span className="block text-base font-extrabold">{cta.title}</span>
              <span className="mt-1 block text-xs leading-[1.8] text-white/75">{cta.text}</span>
            </span>
            <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
          </Link>
        )}

        <p className="mt-6 flex flex-wrap gap-2">
          {post.tags.map((t) => (
            <span key={t} className="rounded-full bg-[#F1F5F9] px-3 py-1 text-[11px] font-semibold text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]">
              {t}
            </span>
          ))}
        </p>
      </article>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="text-lg font-extrabold text-[#0A1630] dark:text-white">مقالات ذات صلة</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((p) => (
              <PostCard key={p.slug} post={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
