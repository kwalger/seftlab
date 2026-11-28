import type { Metadata } from 'next';
import React from 'react';
import { AdminShell } from '@/components/dashboard/admin-shell';

export const metadata: Metadata = {
  title: { default: 'لوحة الإدارة', template: 'SEFT Lab - %s' },
  description:
    'إدارة الحسابات الفعلية، متابعة الشعب والواجبات العملية المنشورة، ومراجعة مؤشرات الشفافية والتشغيل في مبادرة SEFT Lab التطوعية.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminShell>{children}</AdminShell>;
}
