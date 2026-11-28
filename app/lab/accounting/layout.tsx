import type { Metadata } from 'next';
import { StudentShell } from '@/components/dashboard/student-shell';

export const metadata: Metadata = {
  title: 'مختبر المحاسبة الذكي',
  description:
    'مختبر المحاسبة الذكي التفاعلي: دفتر اليومية، الأستاذ، ميزان المراجعة، والقوائم المالية وفق IAS 1 وIFRS 18 مع حفظ تلقائي وتصدير PDF وXLSX. افتح المختبر الآن.',
};

export default function AccountingLabLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StudentShell>{children}</StudentShell>;
}
