import type { Metadata } from 'next';
import React from 'react';
import { StudentShell } from '@/components/dashboard/student-shell';

export const metadata: Metadata = {
  title: { default: 'لوحة الطالب', template: 'SEFT Lab - %s' },
  description:
    'تابع تقدمك العملي في المختبرات الأربعة، وأنجز واجبات الشعبة الدراسية، وحدّث بروفايل أعمالك الموثق مجاناً في مبادرة SEFT Lab التطوعية.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function StudentGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StudentShell>{children}</StudentShell>;
}
