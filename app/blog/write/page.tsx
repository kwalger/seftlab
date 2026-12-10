import type { Metadata } from 'next';
import { WriteArticle } from '@/components/blog/write-article';

export const metadata: Metadata = {
  title: 'اكتب مقالاً في المدونة',
  description: 'شارك معرفتك بمقال في مدونة SEFT Lab. المقالات بتنشر بعد مراجعة فريق المبادرة.',
  alternates: { canonical: '/blog/write' },
  robots: { index: false, follow: true },
};

export default function WriteArticlePage() {
  return <WriteArticle />;
}
