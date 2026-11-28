import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'مختبر التسويق الرقمي',
  description:
    'خطّط حملات تسويقية ومبادرات توعية مجتمعية في مختبر التسويق الرقمي، واحسب تكلفة الاستحواذ CAC والعائد ROI% عملياً مع تصحيح آلي فوري. جرّب المختبر مجاناً.',
  alternates: {
    canonical: '/labs/marketing',
  },
};

export default function MarketingLabLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
