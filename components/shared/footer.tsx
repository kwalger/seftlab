'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FOUNDER_NAME } from '@/components/legal/founder-portrait';
import { useI18n } from '@/lib/i18n';
import { LanguageToggleButton } from '@/components/providers/locale-sync';
import { PWAInstallButton } from '@/components/pwa/pwa-install-button';
import { TadreebakLogo } from '@/components/shared/tadreebak-logo';

export function Footer() {
  const pathname = usePathname();
  const { pick } = useI18n();

  if (
    pathname === '/student' ||
    pathname.startsWith('/student/') ||
    pathname === '/lab' ||
    pathname.startsWith('/lab/') ||
    pathname === '/teacher' ||
    pathname.startsWith('/teacher/') ||
    pathname === '/company' ||
    pathname.startsWith('/company/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/')
  ) {
    return null;
  }

  return (
    <footer className="border-t border-[#E3E8F0] bg-[#0A1630] text-[#FAFBFC] dark:border-[#1E325C]">
      <div className="mx-auto max-w-7xl px-4 pt-10 pb-[calc(7.5rem+env(safe-area-inset-bottom))] sm:px-6 md:py-14 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-4">
            <Link
              href="/"
              aria-label={pick(
                'SEFT Lab - الصفحة الرئيسية',
                'SEFT Lab - Home'
              )}
              className="inline-flex items-center"
            >
              <TadreebakLogo variant="horizontal" themeMode="dark" className="h-12 w-auto" />
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-[1.8] text-[#CBD5E1]">
              {pick(
                'مبادرة SEFT Lab التطوعية الفردية المجانية (seftlab.com): تمكين عملي للطلبة والخريجين لسد فجوة التدريب العملي وتكافؤ الفرص بتمويل ذاتي تطوعي دون رسوم، عبر 4 مختبرات وتصحيح آلي وبروفايل أعمال عملي.',
                'SEFT Lab is a free, self-funded individual volunteering initiative empowering students and graduates to close the practical skills gap through 4 auto-graded hands-on labs and a verified work portfolio.'
              )}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <PWAInstallButton variant="footer" />
              <LanguageToggleButton variant="pill" />
            </div>

            <div className="mt-5 flex flex-wrap gap-5 font-tabular text-xs text-[#94A3B8]">
              <span>
                {pick(
                  'عمّان — المملكة الأردنية الهاشمية',
                  'Amman — Jordan'
                )}
              </span>
              <span>hello@seftlab.com</span>
            </div>
          </div>

          {/* Labs Column */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#94A3B8] uppercase">
              {pick('المختبرات التفاعلية', 'Interactive Labs')}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/labs/accounting"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('مختبر المحاسبة المالية', 'Financial Accounting Lab')}
                </Link>
              </li>
              <li>
                <Link
                  href="/labs/marketing"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('مختبر التسويق الرقمي', 'Digital Marketing Lab')}
                </Link>
              </li>
              <li>
                <Link
                  href="/labs/management"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('مختبر إدارة الأعمال', 'Business Management Lab')}
                </Link>
              </li>
              <li>
                <Link
                  href="/labs/python"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('مختبر البرمجة (بايثون)', 'Python Programming Lab')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Students Column */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#94A3B8] uppercase">
              {pick('للطلاب', 'For Students')}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/impact"
                  className="inline-flex min-h-[36px] items-center font-medium text-[#34D399] transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('الأثر التطوعي والمجتمعي', 'Voluntary Impact')}
                </Link>
              </li>
              <li>
                <Link
                  href="/labs"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('كتالوج المختبرات', 'Labs Catalog')}
                </Link>
              </li>
              <li>
                <Link
                  href="/leaderboard"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('جدول المتصدرين', 'Leaderboard')}
                </Link>
              </li>
              <li>
                <Link
                  href="/students/yazan-nabulsi"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('البروفايل المهني العام', 'Public Work Portfolio')}
                </Link>
              </li>
              <li>
                <Link
                  href="/student"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('لوحة الطالب', 'Student Dashboard')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Employers & Universities Column */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#94A3B8] uppercase">
              {pick('لأصحاب العمل (مجاناً)', 'For Employers (Free)')}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/for-companies"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('بوابة أصحاب العمل', 'Employers Portal')}
                </Link>
              </li>
              <li>
                <Link
                  href="/company"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('لوحة استعراض الكفاءات', 'Talent Overview')}
                </Link>
              </li>
              <li>
                <Link
                  href="/company/talent"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('جدول البحث عن المواهب', 'Talent Search')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & SEO Column */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-[#94A3B8] uppercase">
              {pick('القانون والأرشفة', 'Legal & SEO')}
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  href="/privacy"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('سياسة الخصوصية', 'Privacy Policy')}
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('شروط الاستخدام', 'Terms of Use')}
                </Link>
              </li>
              <li>
                <Link
                  href="/disclaimer"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('إخلاء المسؤولية', 'Disclaimer')}
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="inline-flex min-h-[36px] items-center text-[#FAFBFC]/85 transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('عن المنصة والمؤسس', 'About & Founder')}
                </Link>
              </li>
              <li>
                <Link
                  href="/seo"
                  className="inline-flex min-h-[36px] items-center font-medium text-[#8BB2FF] transition-colors hover:text-[#2F6BFF]"
                >
                  {pick('صفحة تصدر البحث (SEO)', 'SEO Index')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#1E325C] pt-7 text-xs text-[#94A3B8] lg:flex-row lg:items-center">
          <p className="leading-relaxed">
            {pick(
              `مبادرة تطوعية فردية مجانية غير ربحية © 2026 منصة SEFT Lab (seftlab.com) — مؤسس المبادرة: ${FOUNDER_NAME}`,
              'Free non-profit individual volunteering initiative © 2026 SEFT Lab (seftlab.com) — Founded by Hasan Al-Arjan'
            )}
          </p>
          <div className="flex flex-wrap items-center gap-4 sm:gap-5">
            <Link href="/impact" className="font-medium text-[#34D399] hover:text-[#FAFBFC]">
              {pick('الأثر التطوعي والاستدامة', 'Voluntary Impact')}
            </Link>
            <Link href="/about" className="hover:text-[#FAFBFC]">
              {pick('عن المبادرة', 'About')}
            </Link>
            <Link href="/privacy" className="hover:text-[#FAFBFC]">
              {pick('سياسة الخصوصية', 'Privacy')}
            </Link>
            <Link href="/terms" className="hover:text-[#FAFBFC]">
              {pick('الشروط والأحكام', 'Terms')}
            </Link>
            <Link href="/disclaimer" className="hover:text-[#FAFBFC]">
              {pick('إخلاء المسؤولية', 'Disclaimer')}
            </Link>
            <Link href="/seo" className="font-medium text-[#8BB2FF] hover:text-[#FAFBFC]">
              {pick('مركز SEO', 'SEO')}
            </Link>
            <Link href="/sitemap.xml" className="font-tabular hover:text-[#FAFBFC]">
              sitemap.xml
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
