export type BlogCategory = 'accounting' | 'marketing' | 'news';

export type BlogBlock =
  | { t: 'p'; text: string }
  | { t: 'h2'; text: string }
  | { t: 'list'; items: string[]; ordered?: boolean }
  | { t: 'formula'; text: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'tip'; text: string }
  | { t: 'img'; src: string; alt: string };

export interface BlogPost {
  /** رابط إنجليزي قصير وثابت (لا تغيّره بعد النشر) */
  slug: string;
  title: string;
  /** وصف لنتائج البحث: 120 لـ 160 حرف */
  description: string;
  category: BlogCategory;
  tags: string[];
  /** YYYY-MM-DD */
  publishedAt: string;
  updatedAt?: string;
  /** المختبر اللي بنوجّه القارئ يطبّق فيه */
  lab?: 'accounting' | 'marketing';
  /** صورة الغلاف (رابط https) ونصها البديل */
  cover?: { src: string; alt: string };
  /** كاتب المقال إذا كان من المجتمع (المقالات المكتوبة من الفريق ما إلها author) */
  author?: { name: string; username?: string };
  blocks: BlogBlock[];
}

export const CATEGORY_LABEL: Record<BlogCategory, string> = {
  accounting: 'محاسبة',
  marketing: 'تسويق',
  news: 'أخبار المبادرة',
};

export const LAB_CTA: Record<NonNullable<BlogPost['lab']>, { href: string; title: string; text: string }> = {
  accounting: {
    href: '/lab/accounting',
    title: 'طبّق هالدرس الآن في مختبر المحاسبة',
    text: 'تمارين تفاعلية مجانية بتصحيح فوري: قيود اليومية، الترحيل، ميزان المراجعة والقوائم المالية.',
  },
  marketing: {
    href: '/lab/marketing',
    title: 'طبّق هالدرس الآن في مختبر التسويق',
    text: 'حالة عملية كاملة بتصحيح فوري، تنتهي بخطة تسويق حقيقية تضيفها إلى ملف أعمالك.',
  },
};
