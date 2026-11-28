import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'إنشاء حساب مجاني',
  description:
    'أنشئ حساباً مجانياً في مبادرة SEFT Lab التطوعية وابدأ التطبيق العملي في المحاسبة والتسويق والإدارة وبايثون وبناء بروفايل أعمالك دون أي رسوم. سجّل الآن.',
  alternates: {
    canonical: '/register',
  },
};

export default function RegisterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
