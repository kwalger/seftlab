import type { Metadata } from 'next';
import { StudentShell } from '@/components/dashboard/student-shell';

export const metadata: Metadata = {
  title: 'مختبر التسويق',
  description:
    'مختبر التسويق التطبيقي: تحليل البيئة، تجزئة السوق، البحث التسويقي، التسعير وقياس الحملات (CTR وCPA وROAS) على حالة حقيقية، وينتهي بخطة تسويق كاملة لملف أعمالك.',
};

export default function MarketingLabLayout({ children }: { children: React.ReactNode }) {
  return <StudentShell>{children}</StudentShell>;
}
