import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'لأصحاب العمل',
  description:
    'بوابة مجانية لأصحاب العمل لمعاينة بروفايلات المخرجات العملية لطلبة الجامعات والخريجين في المحاسبة والبرمجة والإدارة والتسويق بدل السير النظرية. استكشف الآن.',
  alternates: {
    canonical: '/for-companies',
  },
};

export default function ForCompaniesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
