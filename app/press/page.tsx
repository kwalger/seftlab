import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { LegalArticle, LegalShell } from '@/components/legal/legal-shell';
import { getPublicImpactMetricsServer } from '@/lib/firebase-admin';
import {
  FOUNDER_AWARDS,
  FOUNDER_BIO_AR,
  FOUNDER_BIO_EN,
  FOUNDER_IMAGE_PATH,
  FOUNDER_NAME_AR,
  FOUNDER_NAME_EN,
  FOUNDER_SAME_AS,
  INITIATIVE_EXPANSION,
  INITIATIVE_FOUNDING_DATE,
  INITIATIVE_NAME_AR,
  INITIATIVE_NAME_EN,
  INITIATIVE_PARTNERS,
  PRESS_CONTACT_EMAIL,
  PRESS_MENTIONS,
} from '@/lib/founder-profile';
import { getPressPageJsonLd, safeJsonLdStringify } from '@/lib/seo/json-ld';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const description = `المركز الإعلامي لمبادرة SEFT Lab التطوعية: حقائق موثقة، نبذة رسمية عن المؤسس ${FOUNDER_NAME_AR} بالعربية والإنجليزية، صور وشعارات للتحميل، وطريقة كتابة الاسم الصحيحة.`;

export const metadata: Metadata = {
  title: 'المركز الإعلامي',
  description,
  alternates: { canonical: '/press' },
  openGraph: {
    title: 'SEFT Lab - المركز الإعلامي',
    description,
    url: '/press',
    type: 'website',
    siteName: 'SEFT Lab',
    locale: 'ar_JO',
    images: [{ url: '/opengraph-image' }],
  },
};

const DOWNLOADS = [
  { label: 'صورة المؤسس (JPG، 2048×2039)', href: FOUNDER_IMAGE_PATH },
  { label: 'الشعار الأفقي (SVG)', href: '/logo-horizontal.svg' },
  { label: 'الشعار الأفقي (PNG)', href: '/logo-horizontal.png' },
  { label: 'الشعار الأفقي الأبيض للخلفيات الداكنة (SVG)', href: '/logo-horizontal-white.svg' },
  { label: 'شارة الشعار (SVG)', href: '/logo-badge.svg' },
  { label: 'أيقونة المنصة (PNG، 512×512)', href: '/pwa-512x512.png' },
];

function formatSnapshotDate(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

export default async function PressPage() {
  const metrics = await getPublicImpactMetricsServer();
  const isLive = metrics.sourceStatus === 'live';
  const snapshot = formatSnapshotDate(metrics.snapshotIso);

  // Only facts we can stand behind; empty fields in lib/founder-profile.ts are skipped.
  const facts: { label: string; value: ReactNode }[] = [
    { label: 'الاسم', value: `${INITIATIVE_NAME_AR} — ${INITIATIVE_NAME_EN} (${INITIATIVE_EXPANSION})` },
    {
      label: 'المؤسس',
      value: (
        <>
          {FOUNDER_NAME_AR} <span dir="ltr">({FOUNDER_NAME_EN})</span>
        </>
      ),
    },
    { label: 'الطبيعة', value: 'مبادرة تطوعية فردية غير ربحية وممولة ذاتياً' },
    ...(INITIATIVE_FOUNDING_DATE ? [{ label: 'تاريخ الإطلاق', value: INITIATIVE_FOUNDING_DATE }] : []),
    { label: 'الموقع', value: <span dir="ltr">seftlab.com</span> },
    { label: 'البلد', value: 'الأردن' },
    {
      label: 'ما تقدمه',
      value: `${metrics.builtInLabsCount} مختبرات تدريب عملي (المحاسبة المالية، التسويق الرقمي، إدارة الأعمال، بايثون) مع تصحيح آلي وبروفايل أعمال للطالب`,
    },
    { label: 'الرسوم على الطالب', value: '0 دينار — مجاني بالكامل' },
    ...(isLive && metrics.registeredUsersCount !== null
      ? [
          {
            label: 'الحسابات المسجلة',
            value: `${metrics.registeredUsersCount}${snapshot ? ` (حتى ${snapshot})` : ''}`,
          },
        ]
      : []),
    ...(INITIATIVE_PARTNERS.length
      ? [{ label: 'الشركاء', value: INITIATIVE_PARTNERS.map((p) => p.name).join('، ') }]
      : []),
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(getPressPageJsonLd()) }}
      />
      <LegalShell
        activePath="/press"
        title="المركز الإعلامي لمبادرة SEFT Lab"
        subtitle="مواد جاهزة للصحفيين والجامعات والمحررين: حقائق قابلة للتحقق، نبذة رسمية عن المؤسس، وصور وشعارات للتحميل."
        documentCode="SEFT-PRESS-2026"
        effectiveDate="2026/12/10"
      >
        <LegalArticle number="حقائق سريعة" title="بطاقة المبادرة">
          <dl className="divide-y divide-[#E3E8F0] dark:divide-[#1E325C]">
            {facts.map((fact) => (
              <div key={fact.label} className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[10rem_1fr] sm:gap-4">
                <dt className="text-xs font-semibold text-[#64748B] sm:text-sm dark:text-[#94A3B8]">{fact.label}</dt>
                <dd className="text-sm text-[#0A1630] dark:text-[#FAFBFC]">{fact.value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            الأرقام الحية مأخوذة من سجلات المنصة الفعلية، وتفاصيلها في{' '}
            <Link href="/impact" className="font-semibold text-[#2F6BFF] hover:underline">
              ملف الأثر التطوعي
            </Link>
            .
          </p>
        </LegalArticle>

        <LegalArticle number="الاسم" title="طريقة كتابة اسم المؤسس والمبادرة">
          <ul className="list-disc space-y-1.5 pr-5">
            <li>
              بالعربية: <strong>{FOUNDER_NAME_AR}</strong>
            </li>
            <li>
              بالإنجليزية: <strong dir="ltr">{FOUNDER_NAME_EN}</strong>
            </li>
            <li>
              اسم المبادرة: <strong>SEFT Lab</strong> (حرفان كبيران بين كلمتين، دون نقاط)، والموقع{' '}
              <span dir="ltr">seftlab.com</span>
            </li>
          </ul>
        </LegalArticle>

        <LegalArticle number="نبذة" title="نبذة رسمية عن المؤسس (جاهزة للنسخ)">
          <p>{FOUNDER_BIO_AR}</p>
          <p dir="ltr" lang="en" className="text-left">
            {FOUNDER_BIO_EN}
          </p>
          {FOUNDER_SAME_AS.length > 0 && (
            <ul className="flex flex-wrap gap-3 pt-1 text-xs">
              {FOUNDER_SAME_AS.map((url) => (
                <li key={url}>
                  <a href={url} rel="me noopener" target="_blank" dir="ltr" className="text-[#2F6BFF] hover:underline">
                    {url.replace(/^https?:\/\//, '')}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </LegalArticle>

        {FOUNDER_AWARDS.length > 0 && (
          <LegalArticle number="تقدير" title="الجوائز والتقدير">
            <ul className="list-disc space-y-1.5 pr-5">
              {FOUNDER_AWARDS.map((award) => (
                <li key={award.sourceUrl}>
                  {award.nameAr} ({award.year}) —{' '}
                  <a href={award.sourceUrl} target="_blank" rel="noopener" className="text-[#2F6BFF] hover:underline">
                    المصدر
                  </a>
                </li>
              ))}
            </ul>
          </LegalArticle>
        )}

        {PRESS_MENTIONS.length > 0 && (
          <LegalArticle number="في الإعلام" title="تغطيات إعلامية">
            <ul className="list-disc space-y-1.5 pr-5">
              {PRESS_MENTIONS.map((item) => (
                <li key={item.url}>
                  <a href={item.url} target="_blank" rel="noopener" className="text-[#2F6BFF] hover:underline">
                    {item.title}
                  </a>{' '}
                  — {item.outlet}، {item.date}
                </li>
              ))}
            </ul>
          </LegalArticle>
        )}

        <LegalArticle number="تحميل" title="الصور والشعارات">
          <p>يمكن استخدام هذه المواد في التغطيات الإعلامية والتعريف بالمبادرة دون تعديل على الشعار.</p>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {DOWNLOADS.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  download
                  className="block rounded-[14px] border border-[#E3E8F0] px-3.5 py-2.5 text-sm font-medium text-[#0A1630] transition-colors hover:border-[#2F6BFF] hover:text-[#2F6BFF] dark:border-[#1E325C] dark:text-[#FAFBFC]"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </LegalArticle>

        {PRESS_CONTACT_EMAIL && (
          <LegalArticle number="تواصل" title="للتواصل الإعلامي">
            <p>
              <a href={`mailto:${PRESS_CONTACT_EMAIL}`} dir="ltr" className="font-semibold text-[#2F6BFF] hover:underline">
                {PRESS_CONTACT_EMAIL}
              </a>
            </p>
          </LegalArticle>
        )}
      </LegalShell>
    </>
  );
}
