import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'قاعتي بامتحان الميد',
  description: 'اكتب اسمك وبتطلعلك قاعتك ورقمك التسلسلي بامتحان الميد: محاسبة 1، شعبة 1.',
  alternates: { canonical: '/mid-seat' },
  // صفحة فيها بيانات طلاب: ما بدنا محركات البحث تأرشفها
  robots: { index: false, follow: false },
};

export default function MidSeatLayout({ children }: { children: React.ReactNode }) {
  return children;
}
