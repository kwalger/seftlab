import type { Metadata } from 'next';
import { AboutPageClient } from '@/components/legal/about-page-client';

export const metadata: Metadata = {
  title: 'عن المبادرة',
  description:
    'تعرّف على قصة مبادرة SEFT Lab التطوعية الفردية ومؤسسها حسن العرجان، ورسالتها المجانية في تمكين الطلبة والخريجين وسد فجوة التدريب العملي. اكتشف رؤيتنا الآن.',
  alternates: {
    canonical: '/about',
  },
};

export default function AboutPage() {
  return <AboutPageClient />;
}
