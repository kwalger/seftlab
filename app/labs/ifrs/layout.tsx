import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'مختبر المحاسبة الدولية IFRS',
  description:
    'تدرّب على المحاسبة وفق معايير IFRS/IAS: القيود، التسويات، المخزون، الإيجار، القوائم المالية والتدفقات النقدية، بتمارين متجددة وتصحيح فوري يعمل على جهازك. مجاناً.',
  alternates: {
    canonical: '/labs/ifrs',
  },
};

export default function IfrsLabLayout({ children }: { children: React.ReactNode }) {
  return children;
}
