import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'المتصدرون',
  description:
    'تعرّف على نموذج ترتيب الكفاءات ونقاط الخبرة العملية عبر المختبرات الأربعة في SEFT Lab، مع توضيح شفاف لآلية احتساب المهارات والأوسمة. استعرض النماذج الآن.',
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
