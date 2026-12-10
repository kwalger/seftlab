import { BLOG_POSTS } from './posts';
import type { BlogBlock, BlogPost } from './types';
import { FOUNDER_ID, ORGANIZATION_ID } from '@/lib/seo/json-ld';

export * from './types';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seftlab.com';

/** Newest first; ties keep the order in posts.ts. */
export function listPosts(): BlogPost[] {
  return [...BLOG_POSTS].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function getPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function relatedPosts(post: BlogPost, n = 3, pool: BlogPost[] = listPosts()): BlogPost[] {
  const others = pool.filter((p) => p.slug !== post.slug);
  const score = (p: BlogPost) =>
    (p.category === post.category ? 2 : 0) + p.tags.filter((t) => post.tags.includes(t)).length;
  return others.sort((a, b) => score(b) - score(a)).slice(0, n);
}

function blockText(b: BlogBlock): string {
  switch (b.t) {
    case 'list':
      return b.items.join(' ');
    case 'table':
      return [...b.head, ...b.rows.flat()].join(' ');
    case 'img':
      return '';
    default:
      return b.text;
  }
}

/** Arabic reading speed ~180 words/min. */
export function readingMinutes(post: BlogPost): number {
  const words = post.blocks.map(blockText).join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

export function postUrl(slug: string): string {
  return `${BASE_URL}/blog/${encodeURIComponent(slug)}`;
}

export function getArticleJsonLd(post: BlogPost) {
  return {
    '@context': 'https://schema.org',
    '@type': post.category === 'news' ? 'NewsArticle' : 'BlogPosting',
    headline: post.title,
    description: post.description,
    inLanguage: 'ar',
    datePublished: post.publishedAt,
    dateModified: post.updatedAt ?? post.publishedAt,
    mainEntityOfPage: postUrl(post.slug),
    url: postUrl(post.slug),
    image: post.cover?.src ?? `${BASE_URL}/opengraph-image`,
    keywords: post.tags.join('، '),
    author: post.author
      ? {
          '@type': 'Person',
          name: post.author.name,
          ...(post.author.username ? { url: `${BASE_URL}/students/${encodeURIComponent(post.author.username)}` } : {}),
        }
      : { '@id': FOUNDER_ID },
    publisher: { '@id': ORGANIZATION_ID },
  };
}
