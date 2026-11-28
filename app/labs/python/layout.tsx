import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'مختبر بايثون',
  description:
    'اكتب وشغّل أكواد Python مباشرة من المتصفح لحل تحديات تحليل البيانات وأتمتة الأعمال والخدمات المجتمعية مع اختبارات تصحيح آلي فورية. ابدأ البرمجة مجاناً.',
  alternates: {
    canonical: '/labs/python',
  },
};

export default function PythonLabLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
