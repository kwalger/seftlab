/**
 * مقالات المجتمع: أي مستخدم مسجّل بيكتب مقال، وبيضل «بانتظار الموافقة» لحد ما الأدمن يعتمده.
 * هاد الملف منطق صافي (بدون شبكة) عشان ينفحص بالاختبارات وينستخدم بالمتصفح والسيرفر.
 *
 * صيغة نص المقال (بسيطة وآمنة، ما في HTML):
 *   ## عنوان فرعي
 *   - عنصر قائمة          1. عنصر قائمة مرقّمة
 *   > ملاحظة أو نصيحة
 *   ![وصف الصورة](https://...)
 *   سطر فاضي بين الفقرات
 */
import type { BlogBlock, BlogCategory, BlogPost } from './types';

export type CommunityStatus = 'pending' | 'published' | 'rejected';

export interface CommunityPost {
  slug: string;
  title: string;
  description: string;
  category: BlogCategory;
  tags: string[];
  body: string;
  coverImage: string;
  coverAlt: string;
  status: CommunityStatus;
  authorUid: string;
  authorName: string;
  authorUsername: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string;
  reviewNote: string;
}

export interface SubmissionInput {
  title: string;
  description: string;
  category: string;
  tags: string;
  body: string;
  coverImage: string;
  coverAlt: string;
  slug?: string;
}

export const LIMITS = {
  title: { min: 20, max: 90 },
  description: { min: 70, max: 170 },
  body: { min: 600, max: 20000 },
  tags: { min: 2, max: 8, each: 40 },
  alt: { max: 140 },
  url: 600,
  maxPendingPerUser: 3,
} as const;

/** الطول المثالي لنتائج جوجل */
export const SEO_IDEAL = { title: [30, 65], description: [120, 160] } as const;

const CATEGORIES: BlogCategory[] = ['accounting', 'marketing', 'news'];

/** مسافات وأحرف تحكم مخفية بتنشال، والأسطر بتتوحّد */
function clean(s: unknown, max: number): string {
  if (typeof s !== 'string') return '';
  return s
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F​-‏‪-‮⁦-⁩]/g, '')
    .trim()
    .slice(0, max);
}

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();

/** رابط صورة آمن: https بس، بدون اسم مستخدم/كلمة سر، وبدون عناوين داخلية */
export function isSafeImageUrl(raw: string): boolean {
  if (!raw || raw.length > LIMITS.url) return false;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return false;
  }
  if (u.protocol !== 'https:' || u.username || u.password) return false;
  const h = u.hostname.toLowerCase();
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(':')) return false;
  return h.includes('.');
}

/** الهاشتاجات: بتنفصل بفاصلة أو سطر أو #، وبتتحول المسافات لـ _ زي الهاشتاج الحقيقي */
export function parseTags(raw: string): string[] {
  const out: string[] = [];
  for (const part of raw.split(/[,،\n#]+/)) {
    const tag = oneLine(part)
      .replace(/[^\p{L}\p{N} _-]/gu, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, LIMITS.tags.each);
    if (tag && !out.some((t) => t.toLowerCase() === tag.toLowerCase())) out.push(tag);
  }
  return out.slice(0, LIMITS.tags.max);
}

/** رابط المقال: حروف عربية أو إنجليزية وأرقام وشَرطات (جوجل بيفهم الروابط العربية) */
export function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[ً-ْـ]/g, '') // تشكيل وتطويل
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .slice(0, 10)
    .join('-')
    .slice(0, 80)
    .replace(/-+$/g, '');
}

const IMG_LINE = /^!\[([^\]]{0,140})\]\((\S+)\)$/;

export function parseBody(body: string): BlogBlock[] {
  const blocks: BlogBlock[] = [];
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushPara = () => {
    if (para.length) blocks.push({ t: 'p', text: oneLine(para.join(' ')) });
    para = [];
  };
  const flushList = () => {
    if (list?.items.length) blocks.push({ t: 'list', items: list.items, ...(list.ordered ? { ordered: true } : {}) });
    list = null;
  };
  const flush = () => {
    flushPara();
    flushList();
  };

  for (const rawLine of body.split('\n')) {
    const line = rawLine.trim();
    if (!line) {
      flush();
      continue;
    }
    const h = line.match(/^#{2,3}\s+(.+)$/);
    const ul = line.match(/^[-*•]\s+(.+)$/);
    const ol = line.match(/^(?:\d+|[٠-٩]+)[.)-]\s+(.+)$/);
    const tip = line.match(/^>\s*(.+)$/);
    const img = line.match(IMG_LINE);
    if (h) {
      flush();
      blocks.push({ t: 'h2', text: oneLine(h[1]) });
    } else if (img) {
      flush();
      if (isSafeImageUrl(img[2])) blocks.push({ t: 'img', src: img[2], alt: oneLine(img[1]) });
    } else if (tip) {
      flush();
      blocks.push({ t: 'tip', text: oneLine(tip[1]) });
    } else if (ul || ol) {
      flushPara();
      const ordered = Boolean(ol);
      if (!list || list.ordered !== ordered) {
        flushList();
        list = { ordered, items: [] };
      }
      list.items.push(oneLine((ul ?? ol)![1]));
    } else {
      flushList();
      para.push(line);
    }
  }
  flush();
  return blocks;
}

export type FieldErrors = Partial<Record<keyof SubmissionInput, string>>;

export interface CleanSubmission {
  title: string;
  description: string;
  category: BlogCategory;
  tags: string[];
  body: string;
  coverImage: string;
  coverAlt: string;
  slug: string;
}

export function validateSubmission(input: Partial<SubmissionInput>): { ok: true; value: CleanSubmission } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const title = oneLine(clean(input.title, 200));
  const description = oneLine(clean(input.description, 400));
  const body = clean(input.body, LIMITS.body.max + 1000);
  const coverImage = clean(input.coverImage, LIMITS.url + 1);
  const coverAlt = oneLine(clean(input.coverAlt, 300));
  const tags = parseTags(clean(input.tags, 1000));
  const category = CATEGORIES.includes(input.category as BlogCategory) ? (input.category as BlogCategory) : null;
  const slug = slugify(clean(input.slug, 200) || title);

  if (title.length < LIMITS.title.min || title.length > LIMITS.title.max)
    errors.title = `العنوان لازم يكون بين ${LIMITS.title.min} و${LIMITS.title.max} حرف.`;
  if (description.length < LIMITS.description.min || description.length > LIMITS.description.max)
    errors.description = `الوصف لازم يكون بين ${LIMITS.description.min} و${LIMITS.description.max} حرف.`;
  if (!category) errors.category = 'اختار تصنيف المقال.';
  if (tags.length < LIMITS.tags.min) errors.tags = `حط ${LIMITS.tags.min} هاشتاج على الأقل.`;
  if (body.length < LIMITS.body.min) errors.body = `المقال قصير: على الأقل ${LIMITS.body.min} حرف.`;
  else if (body.length > LIMITS.body.max) errors.body = `المقال طويل: الحد ${LIMITS.body.max} حرف.`;
  if (coverImage && !isSafeImageUrl(coverImage)) errors.coverImage = 'رابط الصورة لازم يبدأ بـ https:// ويكون رابط عام.';
  if (coverImage && coverAlt.length < 5) errors.coverAlt = 'اكتب وصف قصير للصورة (مهم لجوجل ولقارئات الشاشة).';
  if (coverAlt.length > LIMITS.alt.max) errors.coverAlt = `وصف الصورة طويل: الحد ${LIMITS.alt.max} حرف.`;
  if (slug.length < 3) errors.slug = 'الرابط قصير، اكتب عنوان أوضح.';

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { title, description, category: category!, tags, body, coverImage, coverAlt: coverImage ? coverAlt : '', slug },
  };
}

export interface SeoCheck {
  id: string;
  ok: boolean;
  label: string;
}

/** فحص SEO مباشر بيظهر للكاتب وهو بيكتب */
export function seoChecks(input: Partial<SubmissionInput>): { checks: SeoCheck[]; score: number } {
  const title = oneLine(input.title ?? '');
  const description = oneLine(input.description ?? '');
  const body = input.body ?? '';
  const tags = parseTags(input.tags ?? '');
  const blocks = parseBody(body);
  const words = body.split(/\s+/).filter(Boolean).length;
  const firstTag = tags[0]?.replace(/_/g, ' ').toLowerCase();
  const head = blocks.slice(0, 3).map((b) => ('text' in b ? b.text : '')).join(' ').toLowerCase();
  const checks: SeoCheck[] = [
    { id: 'title', ok: title.length >= SEO_IDEAL.title[0] && title.length <= SEO_IDEAL.title[1], label: `طول العنوان ${SEO_IDEAL.title[0]}–${SEO_IDEAL.title[1]} حرف (حالياً ${title.length})` },
    { id: 'desc', ok: description.length >= SEO_IDEAL.description[0] && description.length <= SEO_IDEAL.description[1], label: `طول الوصف ${SEO_IDEAL.description[0]}–${SEO_IDEAL.description[1]} حرف (حالياً ${description.length})` },
    { id: 'words', ok: words >= 300, label: `300 كلمة على الأقل (حالياً ${words})` },
    { id: 'h2', ok: blocks.filter((b) => b.t === 'h2').length >= 2, label: 'عنوانين فرعيين (##) على الأقل' },
    { id: 'tags', ok: tags.length >= 3 && tags.length <= 6, label: `3 لـ 6 هاشتاجات مركّزة (حالياً ${tags.length})` },
    { id: 'kw-title', ok: Boolean(firstTag) && title.toLowerCase().includes(firstTag!), label: 'أول هاشتاج (الكلمة المفتاحية) موجود بالعنوان' },
    { id: 'kw-intro', ok: Boolean(firstTag) && head.includes(firstTag!), label: 'الكلمة المفتاحية موجودة بأول فقرة' },
    { id: 'cover', ok: isSafeImageUrl(input.coverImage ?? '') && oneLine(input.coverAlt ?? '').length >= 5, label: 'صورة غلاف مع وصف (alt)' },
    { id: 'list', ok: blocks.some((b) => b.t === 'list' || b.t === 'table'), label: 'قائمة نقاط أو خطوات (جوجل بيحبها بالمقتطفات)' },
  ];
  return { checks, score: Math.round((checks.filter((c) => c.ok).length / checks.length) * 100) };
}

/** من مستند فايرستور لمقال آمن العرض (أي حقل ناقص أو غلط بيتنظّف) */
export function fromDoc(id: string, d: Record<string, unknown>): CommunityPost {
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  const status = ['pending', 'published', 'rejected'].includes(str(d.status)) ? (d.status as CommunityStatus) : 'pending';
  return {
    slug: str(d.slug) || id,
    title: str(d.title),
    description: str(d.description),
    category: CATEGORIES.includes(d.category as BlogCategory) ? (d.category as BlogCategory) : 'news',
    tags: Array.isArray(d.tags) ? d.tags.filter((t): t is string => typeof t === 'string') : [],
    body: str(d.body),
    coverImage: isSafeImageUrl(str(d.coverImage)) ? str(d.coverImage) : '',
    coverAlt: str(d.coverAlt),
    status,
    authorUid: str(d.authorUid),
    authorName: str(d.authorName),
    authorUsername: str(d.authorUsername),
    createdAt: str(d.createdAt),
    updatedAt: str(d.updatedAt),
    publishedAt: str(d.publishedAt),
    reviewNote: str(d.reviewNote),
  };
}

export function toBlogPost(p: CommunityPost): BlogPost {
  const day = (iso: string) => (iso || p.createdAt || new Date().toISOString()).slice(0, 10);
  return {
    slug: p.slug,
    title: p.title,
    description: p.description,
    category: p.category,
    tags: p.tags.map((t) => t.replace(/_/g, ' ')),
    publishedAt: day(p.publishedAt),
    updatedAt: p.updatedAt && p.updatedAt.slice(0, 10) !== day(p.publishedAt) ? p.updatedAt.slice(0, 10) : undefined,
    lab: p.category === 'accounting' ? 'accounting' : p.category === 'marketing' ? 'marketing' : undefined,
    cover: p.coverImage ? { src: p.coverImage, alt: p.coverAlt || p.title } : undefined,
    author: p.authorName ? { name: p.authorName, username: p.authorUsername || undefined } : undefined,
    blocks: parseBody(p.body),
  };
}
