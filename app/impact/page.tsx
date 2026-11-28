import React from 'react';
import type { Metadata } from 'next';
import { getPublicImpactMetricsServer } from '@/lib/firebase-admin';
import { ImpactPageClient } from '@/components/impact/impact-page-client';
import { getBreadcrumbJsonLd, safeJsonLdStringify } from '@/lib/seo/json-ld';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'الأثر التطوعي',
  description:
    'اطّلع على الأثر التطوعي والاستدامة في مبادرة SEFT Lab المجانية: حل فجوة التدريب العملي، التمويل الذاتي، ومؤشرات شفافة تفصل الواقع عن المحاكاة. اقرأ الملف.',
  alternates: {
    canonical: '/impact',
  },
  openGraph: {
    title: 'SEFT Lab - الأثر التطوعي',
    description:
      'اطّلع على الأثر التطوعي والاستدامة في مبادرة SEFT Lab المجانية: حل فجوة التدريب العملي، التمويل الذاتي، ومؤشرات شفافة تفصل الواقع عن المحاكاة. اقرأ الملف.',
    type: 'website',
  },
};

export default async function ImpactPage() {
  const liveMetrics = await getPublicImpactMetricsServer();
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'الرئيسية', path: '/' },
    { name: 'الأثر التطوعي والاستدامة', path: '/impact' },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLdStringify(breadcrumbJsonLd) }}
      />
      <ImpactPageClient liveMetrics={liveMetrics} />
    </>
  );
}
