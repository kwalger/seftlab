import {
  getFirestoreDocServer,
  isFirebaseAdminConfigured,
  listFirestoreCollectionServer,
  setFirestoreDocServer,
} from '@/lib/firebase-admin';
import { fromDoc, type CommunityPost } from '@/lib/blog/community';

/**
 * تخزين مقالات المجتمع بفايرستور (مجموعة blogPosts، المستند = رابط المقال).
 * بالتطوير بس: إذا فايرستور مش شغّال محلياً بنخزّن بالذاكرة عشان نقدر نجرّب.
 */
const COLLECTION = 'blogPosts';
const isDev = process.env.NODE_ENV === 'development';
// بالتطوير: كل route إله ذاكرة منفصلة، فبنخزّن عند route واحد مشترك (app/api/dev/blog-store)
const DEV_URL = `http://localhost:${process.env.PORT || 3000}/api/dev/blog-store`;
async function devFetch<T>(init?: { slug?: string; body?: unknown }): Promise<T> {
  const url = init?.slug !== undefined && !init.body ? `${DEV_URL}?slug=${encodeURIComponent(init.slug)}` : DEV_URL;
  const res = await fetch(url, init?.body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(init.body), cache: 'no-store' } : { cache: 'no-store' });
  return (await res.json()) as T;
}

async function withFallback<T>(remote: () => Promise<T>, local: () => Promise<T>): Promise<T> {
  if (isFirebaseAdminConfigured()) {
    try {
      return await remote();
    } catch (err) {
      if (!isDev) throw err;
      console.warn('[blog-store] Firestore unavailable in dev, using memory store');
    }
  }
  if (isDev) return local();
  throw new Error('Firebase Admin is not configured');
}

export async function listCommunityPosts(): Promise<CommunityPost[]> {
  const docs = await withFallback(
    () => listFirestoreCollectionServer(COLLECTION),
    async () => (await devFetch<{ docs: Array<{ id: string; data: Record<string, unknown> }> }>()).docs
  );
  return docs.map((d) => fromDoc(d.id, d.data)).filter((p) => p.title);
}

/** المنشور بس، والأحدث أولاً. أي خطأ بيرجع قائمة فاضية عشان المدونة ما توقع. */
export async function listPublishedCommunityPosts(): Promise<CommunityPost[]> {
  try {
    const all = await listCommunityPosts();
    return all.filter((p) => p.status === 'published').sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  } catch (err) {
    console.warn('[blog-store] could not list posts:', String(err).slice(0, 200));
    return [];
  }
}

export async function getCommunityPost(slug: string): Promise<CommunityPost | null> {
  const data = await withFallback(
    () => getFirestoreDocServer(COLLECTION, slug),
    async () => (await devFetch<{ data: Record<string, unknown> | null }>({ slug })).data
  );
  return data ? fromDoc(slug, data) : null;
}

export async function getPublishedCommunityPost(slug: string): Promise<CommunityPost | null> {
  try {
    const p = await getCommunityPost(slug);
    return p?.status === 'published' ? p : null;
  } catch {
    return null;
  }
}

export async function saveCommunityPost(slug: string, fields: Partial<CommunityPost>): Promise<void> {
  await withFallback(
    () => setFirestoreDocServer(COLLECTION, slug, fields as Record<string, unknown>),
    async () => {
      await devFetch({ body: { slug, fields } });
    }
  );
}
