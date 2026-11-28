import React from 'react';
import type { Metadata } from 'next';
import { HomeSections } from '@/components/home/home-sections';
import { getPublicImpactMetricsServer } from '@/lib/firebase-admin';
import { getFaqJsonLd, HOME_FAQS, safeJsonLdStringify } from '@/lib/seo/json-ld';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { absolute: 'SEFT Lab | تدرّب على شغل حقيقي · Train on Real Work' },
  description:
    'SEFT Lab مبادرة تطوعية مجانية للطلاب والخريجين في الأردن: تدرّب على شغل حقيقي في المحاسبة والتسويق والإدارة وبايثون وابنِ سجلاً يثبت مهارتك. A free volunteer initiative for students and graduates in Jordan to train on real work and build a verified portfolio.',
  alternates: {
    canonical: '/',
  },
};

export default async function HomePage() {
  const [faqJsonLd, liveMetrics] = await Promise.all([
    Promise.resolve(getFaqJsonLd(HOME_FAQS)),
    getPublicImpactMetricsServer(),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(faqJsonLd) }}
      />
      <HomeSections liveMetrics={liveMetrics} />
    </>
  );
}
