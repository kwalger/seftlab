import type { MetadataRoute } from 'next';
import { postUrl } from '@/lib/blog';
import { listAllPosts } from '@/lib/server/blog-feed';

// Served at /blog/sitemap.xml and listed in robots.txt.
export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seftlab.com';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await listAllPosts();
  return [
    { url: `${BASE_URL}/blog`, lastModified: posts[0] ? new Date(posts[0].publishedAt) : undefined, changeFrequency: 'weekly', priority: 0.8 },
    ...posts.map((p) => ({
      url: postUrl(p.slug),
      lastModified: new Date(p.updatedAt ?? p.publishedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
      ...(p.cover ? { images: [p.cover.src] } : {}),
    })),
  ];
}
