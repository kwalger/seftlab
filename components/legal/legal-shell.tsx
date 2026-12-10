'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { getBreadcrumbJsonLd, safeJsonLdStringify } from '@/lib/seo/json-ld';
import { cn } from '@/lib/utils';
import {
  FOUNDER_ENGLISH_TITLE,
  FOUNDER_NAME,
  FOUNDER_NAME_EN,
  FOUNDER_TITLE,
  FounderPortrait,
} from '@/components/legal/founder-portrait';
import { useI18n } from '@/lib/i18n';

export interface LegalNavItem {
  href: '/impact' | '/about' | '/press' | '/privacy' | '/terms' | '/disclaimer' | '/seo';
  label: string;
}

const DEFAULT_JURISDICTION_AR = 'المملكة الأردنية الهاشمية — اختصاص محاكم عمّان';

interface LegalShellProps {
  activePath: '/impact' | '/about' | '/press' | '/privacy' | '/terms' | '/disclaimer' | '/seo';
  title: string;
  subtitle: string;
  documentCode: string;
  effectiveDate: string;
  jurisdiction?: string;
  children: React.ReactNode;
}

export function LegalShell({
  activePath,
  title,
  subtitle,
  documentCode,
  effectiveDate,
  jurisdiction = DEFAULT_JURISDICTION_AR,
  children,
}: LegalShellProps) {
  const { isEn, pick } = useI18n();
  const BreadcrumbChevron = isEn ? ChevronRight : ChevronLeft;
  const NavArrow = isEn ? ArrowRight : ArrowLeft;

  const navItems: LegalNavItem[] = [
    { href: '/impact', label: pick('الأثر المجتمعي', 'Community Impact') },
    { href: '/about', label: pick('عن المنصة والمؤسس', 'About & Founder') },
    { href: '/press', label: pick('المركز الإعلامي', 'Press Kit') },
    { href: '/privacy', label: pick('سياسة الخصوصية', 'Privacy Policy') },
    { href: '/terms', label: pick('الشروط والأحكام', 'Terms & Conditions') },
    { href: '/disclaimer', label: pick('إخلاء المسؤولية', 'Disclaimer') },
    { href: '/seo', label: pick('مركز SEO والأرشفة', 'SEO Center') },
  ];

  const resolvedJurisdiction =
    jurisdiction === DEFAULT_JURISDICTION_AR && isEn
      ? 'Hashemite Kingdom of Jordan — Amman Courts Jurisdiction'
      : jurisdiction;

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: pick('الرئيسية', 'Home'), path: '/' },
    { name: title, path: activePath },
  ]);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 md:py-12 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(breadcrumbJsonLd) }}
      />

      {/* Breadcrumbs */}
      <nav
        aria-label={pick('مسار التنقل', 'Breadcrumb Navigation')}
        className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]"
      >
        <Link href="/" className="transition-colors hover:text-[#2F6BFF]">
          {pick('الرئيسية', 'Home')}
        </Link>
        <BreadcrumbChevron className="h-3.5 w-3.5 stroke-[1.75]" />
        <span>{pick('الحوكمة والوثائق القانونية', 'Governance & Legal Documents')}</span>
        <BreadcrumbChevron className="h-3.5 w-3.5 stroke-[1.75]" />
        <span className="font-medium text-[#0A1630] dark:text-[#FAFBFC]">
          {title}
        </span>
      </nav>

      {/* Quick Switcher across Initiative & Legal Pages */}
      <div
        role="navigation"
        aria-label={pick('تنقل الوثائق القانونية والمبادرة', 'Governance & Legal Navigation')}
        className="mb-6 flex flex-wrap gap-2 rounded-[24px] border border-[#E3E8F0] bg-white p-2 dark:border-[#1E325C] dark:bg-[#0A1630]"
      >
        {navItems.map((item) => {
          const isActive = item.href === activePath;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'inline-flex min-h-[42px] flex-1 items-center justify-center rounded-[18px] px-3.5 py-2 text-center text-xs font-medium whitespace-nowrap transition-all sm:flex-none sm:text-sm',
                isActive
                  ? 'bg-[#0A1630] text-white shadow-sm dark:bg-[#2F6BFF]'
                  : 'text-[#64748B] hover:bg-[#FAFBFC] hover:text-[#0A1630] dark:text-[#94A3B8] dark:hover:bg-[#070D1F] dark:hover:text-[#FAFBFC]'
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      {/* Institutional Legal Document Header */}
      <header className="rounded-[28px] border border-[#1E325C] bg-[#0A1630] p-6 text-[#FAFBFC] sm:p-10">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2F6BFF]/40 bg-[#2F6BFF]/15 px-3 py-1 text-xs font-medium text-[#8BB2FF]">
            <Scale className="h-3.5 w-3.5 stroke-[1.75]" />
            <span>
              {pick(
                'منصة SEFT Lab (seftlab.com) — وثيقة رسمية ملزمة',
                'SEFT Lab (seftlab.com) — Official Binding Governance Record'
              )}
            </span>
          </span>
          <span className="font-tabular rounded-full border border-[#1E325C] bg-[#070D1F] px-3 py-1 text-xs text-[#CBD5E1]">
            {documentCode}
          </span>
        </div>

        <h1
          className="mt-4 font-semibold tracking-tight text-white"
          style={{ fontSize: 'clamp(24px, 3.6vw, 40px)', lineHeight: 1.25 }}
        >
          {title}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
          {subtitle}
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#1E325C] pt-5 text-xs text-[#94A3B8] sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 shrink-0 text-[#2F6BFF]" />
            <span>
              {pick('تاريخ النفاذ والاعتماد:', 'Effective Date:')} {effectiveDate}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 shrink-0 text-[#2F6BFF]" />
            <span>
              {pick('الجهة: منصة SEFT Lab (seftlab.com)', 'Entity: SEFT Lab (seftlab.com)')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#2F6BFF]" />
            <span>{resolvedJurisdiction}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="mt-6 space-y-5 sm:mt-8 sm:space-y-6">{children}</div>

      {/* Executive Legal Sign-off Card */}
      <section
        aria-label={pick('الاعتماد التنفيذي والمؤسسي للمبادرة', 'Executive & Voluntary Initiative Sign-Off')}
        className="mt-8 rounded-[28px] border border-[#E3E8F0] bg-white p-5 sm:mt-10 sm:p-7 dark:border-[#1E325C] dark:bg-[#0A1630]"
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <FounderPortrait
              className="h-20 w-20 shrink-0 rounded-[20px] border border-[#E3E8F0] dark:border-[#1E325C]"
              sizes="80px"
            />
            <div className="min-w-0">
              <span className="text-[11px] font-semibold tracking-wider text-[#2F6BFF] uppercase">
                {pick('الاعتماد والإشراف العام للمبادرة', 'Initiative Governance & Oversight')}
              </span>
              <h2 className="mt-0.5 text-base font-semibold text-[#0A1630] sm:text-lg dark:text-[#FAFBFC]">
                {pick(FOUNDER_NAME, FOUNDER_NAME_EN)}
              </h2>
              <p className="text-xs font-medium text-[#64748B] sm:text-sm dark:text-[#94A3B8]">
                {pick(FOUNDER_TITLE, 'Founder & Initiative Lead — SEFT Lab')}
              </p>
              <p className="font-tabular mt-0.5 text-[11px] text-[#94A3B8]">
                {FOUNDER_ENGLISH_TITLE}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
            <Link
              href="/about"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#E3E8F0] bg-[#FAFBFC] px-4 py-2 text-xs font-medium text-[#0A1630] transition-colors hover:border-[#2F6BFF] hover:text-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]"
            >
              <span>{pick('ملف المبادرة والمؤسس', 'About & Founder')}</span>
              <NavArrow className="h-3.5 w-3.5" />
            </Link>
            <a
              href="mailto:hello@seftlab.com"
              className="inline-flex min-h-[42px] items-center rounded-full bg-[#2F6BFF] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E56E8]"
            >
              {pick('التواصل القانوني: hello@seftlab.com', 'Legal Contact: hello@seftlab.com')}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

interface LegalArticleProps {
  number: string;
  title: string;
  children: React.ReactNode;
}

export function LegalArticle({ number, title, children }: LegalArticleProps) {
  return (
    <article className="rounded-[24px] border border-[#E3E8F0] bg-white p-5 sm:p-7 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <div className="flex flex-wrap items-center gap-2.5 border-b border-[#E3E8F0] pb-3.5 dark:border-[#1E325C]">
        <span className="font-tabular inline-flex items-center rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-xs font-semibold text-[#2F6BFF]">
          {number}
        </span>
        <h2 className="text-base font-semibold text-[#0A1630] sm:text-lg dark:text-[#FAFBFC]">
          {title}
        </h2>
      </div>
      <div className="mt-4 space-y-3 text-sm leading-[1.9] text-[#334155] sm:text-[15px] dark:text-[#CBD5E1]">
        {children}
      </div>
    </article>
  );
}
