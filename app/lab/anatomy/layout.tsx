import type { Metadata } from 'next';
import { StudentShell } from '@/components/dashboard/student-shell';

export const metadata: Metadata = {
  title: 'المختبر التشريحي',
  description:
    'مختبر تشريح تفاعلي ثلاثي الأبعاد لجسم الإنسان: استكشف العظام بالعربية والإنجليزية مع بحث ومعلومات لكل تركيب. مجاني ويعمل في المتصفح، للتعليم فقط.',
};

export default function AnatomyLabLayout({ children }: { children: React.ReactNode }) {
  return <StudentShell>{children}</StudentShell>;
}
