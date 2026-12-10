import type { Metadata } from 'next';
import { AboutPageClient } from '@/components/legal/about-page-client';
import { FOUNDER_IMAGE_PATH, FOUNDER_NAME_AR, FOUNDER_NAME_EN } from '@/lib/founder-profile';
import { getAboutPageJsonLd, safeJsonLdStringify } from '@/lib/seo/json-ld';

const description = `تعرّف على مبادرة SEFT Lab التطوعية ومؤسسها ${FOUNDER_NAME_AR} (${FOUNDER_NAME_EN})، ورسالتها المجانية في تمكين الطلبة والخريجين وسد فجوة التدريب العملي.`;

export const metadata: Metadata = {
  title: `عن المبادرة ومؤسسها ${FOUNDER_NAME_AR}`,
  description,
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title: `SEFT Lab - عن المبادرة ومؤسسها ${FOUNDER_NAME_AR}`,
    description,
    url: '/about',
    type: 'website',
    siteName: 'SEFT Lab',
    locale: 'ar_JO',
    images: [{ url: FOUNDER_IMAGE_PATH, alt: `${FOUNDER_NAME_AR} — ${FOUNDER_NAME_EN}` }],
  },
};

export default function AboutPage() {
  // LegalShell already adds the breadcrumb JSON-LD.
  const jsonLd = getAboutPageJsonLd();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(jsonLd) }}
      />
      <AboutPageClient />
    </>
  );
}
