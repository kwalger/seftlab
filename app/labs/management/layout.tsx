import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'مختبر إدارة الأعمال',
  description:
    'طبّق تحليل نقطة التعادل وبناء مصفوفة SWOT واتخاذ القرارات الإدارية في مختبر إدارة الأعمال لتوثيق مهارتك التشغيلية عملياً ومجاناً. ابدأ التدريب الآن.',
  alternates: {
    canonical: '/labs/management',
  },
};

export default function ManagementLabLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
