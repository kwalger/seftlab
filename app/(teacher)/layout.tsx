import type { Metadata } from 'next';
import React from 'react';
import { TeacherShell } from '@/components/dashboard/teacher-shell';

export const metadata: Metadata = {
  title: { default: 'لوحة المعلم', template: 'SEFT Lab - %s' },
  description:
    'أنشئ الشعب الجامعية، وأسند الواجبات والمشاريع التطبيقية للطلبة مجاناً، وتابع علامات التصحيح الآلي الفوري وتقارير الأداء بكل يسر.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function TeacherDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <TeacherShell>{children}</TeacherShell>;
}
