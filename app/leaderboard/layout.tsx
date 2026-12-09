import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'المتصدرون',
  description:
    'ترتيب طلاب جامعة الزرقاء في SEFT Lab حسب نتائجهم الموثّقة في المختبرات العملية، مع رابط لبروفايل كل طالب.',
  alternates: {
    canonical: '/leaderboard',
  },
};

export default function LeaderboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
