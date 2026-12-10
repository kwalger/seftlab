import type { MetadataRoute } from 'next';
import { listUserDocsForSitemapServer } from '@/lib/firebase-admin';
import { mapFirestoreDocToStudentTalent } from '@/lib/student-profile';
import { getStudentIndexability, getStudentShareImage } from '@/lib/seo/student-profile-seo';

// Served at /students/sitemap.xml and listed in robots.txt next to /sitemap.xml.
export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seftlab.com';

function parseDate(value: unknown): Date | undefined {
  if (typeof value !== 'string' || !value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * Real student profiles that are public and have something to show. Demo, private,
 * empty and non-student accounts are left out (those pages are also `noindex`).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let docs: Awaited<ReturnType<typeof listUserDocsForSitemapServer>> = null;
  try {
    docs = await listUserDocsForSitemapServer();
  } catch (err) {
    console.warn('[students-sitemap] could not list users:', String(err).slice(0, 200));
  }
  if (!docs) return [];

  const seen = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];
  for (const { id, data } of docs) {
    const role = typeof data.role === 'string' ? data.role.toLowerCase() : 'student';
    if (role && role !== 'student') continue;
    const student = mapFirestoreDocToStudentTalent(id, data);
    if (!student.username || seen.has(student.username)) continue;
    if (getStudentIndexability(student, false) !== 'indexable') continue;
    seen.add(student.username);
    const image = getStudentShareImage(student);
    entries.push({
      url: `${BASE_URL}/students/${encodeURIComponent(student.username)}`,
      lastModified: parseDate(data.updatedAt) ?? parseDate(data.createdAt),
      changeFrequency: 'weekly',
      priority: 0.7,
      ...(image ? { images: [image] } : {}),
    });
  }
  return entries;
}
