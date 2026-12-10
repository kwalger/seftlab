import { getPost, listPosts, type BlogPost } from '@/lib/blog';
import { toBlogPost } from '@/lib/blog/community';
import { getPublishedCommunityPost, listPublishedCommunityPosts } from '@/lib/server/blog-store';

/** مقالات الفريق + مقالات المجتمع المعتمدة، الأحدث أولاً. */
export async function listAllPosts(): Promise<BlogPost[]> {
  const community = (await listPublishedCommunityPosts()).map(toBlogPost);
  return [...listPosts(), ...community].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export async function findPost(slug: string): Promise<BlogPost | null> {
  const s = slug.includes('%') ? safeDecode(slug) : slug;
  const fixed = getPost(s);
  if (fixed) return fixed;
  const c = await getPublishedCommunityPost(s);
  return c ? toBlogPost(c) : null;
}

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
