import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'تسجيل الدخول',
  description:
    'سجّل دخولك إلى حسابك المجاني في مبادرة SEFT Lab لمتابعة التدريب العملي في المختبرات الأربعة واستكمال بناء بروفايل أعمالك الموثق. ادخل إلى حسابك الآن.',
  alternates: {
    canonical: '/login',
  },
};

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
