import type { Metadata } from 'next';
import React from 'react';
import { CompanyShell } from '@/components/dashboard/company-shell';

export const metadata: Metadata = {
  title: { default: 'لوحة أصحاب العمل', template: 'SEFT Lab - %s' },
  description:
    'استعرض مجاناً مخرجات الطلبة العملية في المحاسبة والبرمجة والإدارة والتسويق، وتواصل مباشرة مع الكفاءات الجاهزة لفرص التدريب والتوظيف.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function CompanyGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <CompanyShell>{children}</CompanyShell>;
}
