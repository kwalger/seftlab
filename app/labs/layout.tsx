import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: { default: 'المختبرات', template: 'SEFT Lab - %s' },
  description:
    'استكشف 4 مختبرات تطبيقية مجانية في المحاسبة المالية، التسويق الرقمي، إدارة الأعمال، وبرمجة بايثون بتصحيح آلي فوري لبناء خبرة عملية موثقة. تصفح المختبرات.',
  alternates: {
    canonical: '/labs',
  },
};

export default function LabsCatalogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
