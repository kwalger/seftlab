import type { Metadata } from 'next';
import { StudentShell } from '@/components/dashboard/student-shell';

export const metadata: Metadata = {
  title: 'دورة المحاسبة المالية',
  description:
    'تدرّب خطوة بخطوة في دورة المحاسبة المالية التفاعلية على القيود اليومية، حسابات الأستاذ، والمشاريع العملية المقررة مع تصحيح آلي فوري. ابدأ التعلم الآن.',
};

export default function StudentAccountingLabLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StudentShell>{children}</StudentShell>;
}
