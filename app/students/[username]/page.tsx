import React, { cache } from 'react';
import type { Metadata } from 'next';
import { STUDENTS_DATA } from '@/data/mock-data';
import { StudentProfileClient } from '@/components/students/student-profile-client';
import { findStudentProfileServer } from '@/lib/firebase-admin';
import { normalizeStudentIdentifier } from '@/lib/student-profile';
import {
  getStudentProfileJsonLd,
  getBreadcrumbJsonLd,
  safeJsonLdStringify,
} from '@/lib/seo/json-ld';
import {
  getStudentIndexability,
  getStudentSeoDescription,
  getStudentShareImage,
} from '@/lib/seo/student-profile-seo';
import { StudentTalent } from '@/types';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ username: string }>;
}

const resolveStudentServer = cache(
  async (
    usernameParam: string
  ): Promise<{ student: StudentTalent | null; isSimulated: boolean }> => {
    const { raw, normalized } = normalizeStudentIdentifier(usernameParam);
    if (!raw) return { student: null, isSimulated: false };

    const firestoreMatch = await findStudentProfileServer(raw);
    if (firestoreMatch) {
      return { student: firestoreMatch, isSimulated: false };
    }

    const staticMatch =
      STUDENTS_DATA.find(
        (s) => s.username.toLowerCase() === normalized || s.id === raw
      ) || null;

    return { student: staticMatch, isSimulated: Boolean(staticMatch) };
  }
);

const NOINDEX = { index: false, follow: true } as const;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params;
  const { raw } = normalizeStudentIdentifier(username);
  const { student, isSimulated } = await resolveStudentServer(username);

  if (!student) {
    return {
      title: 'بروفايل الطالب',
      description:
        'استعرض بروفايل الأعمال العملي لطلبة وخريجي مبادرة SEFT Lab التطوعية وما يوثقه من مخرجات حقيقية في المحاسبة والتسويق والإدارة وبايثون. تصفح البروفايل.',
      alternates: {
        canonical: `/students/${encodeURIComponent(raw)}`,
      },
      robots: NOINDEX,
    };
  }

  const indexability = getStudentIndexability(student, isSimulated);
  const canonical = `/students/${student.username}`;

  // A private profile never puts the student's name in titles or previews.
  if (indexability === 'private') {
    return {
      title: 'بروفايل خاص',
      description: 'هذا البروفايل خاص ولا يظهر للعموم بطلب من صاحبه.',
      alternates: { canonical },
      robots: { index: false, follow: false },
    };
  }

  const description = getStudentSeoDescription(student);
  const title =
    indexability === 'demo'
      ? `${student.fullName} (بروفايل توضيحي)`
      : `${student.fullName} — بروفايل الأعمال العملي`;
  const image = getStudentShareImage(student);
  // Setting openGraph here replaces the inherited one, so without a photo name the
  // site-wide card (app/opengraph-image.tsx) explicitly.
  const images = [image ? { url: image, alt: student.fullName } : { url: '/opengraph-image' }];

  return {
    title,
    description,
    alternates: { canonical },
    ...(indexability === 'indexable' ? {} : { robots: NOINDEX }),
    openGraph: {
      title: `SEFT Lab - ${title}`,
      description,
      type: 'profile',
      url: canonical,
      siteName: 'SEFT Lab',
      locale: 'ar_JO',
      images,
    },
    twitter: {
      card: image ? 'summary' : 'summary_large_image',
      title: `SEFT Lab - ${title}`,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default async function StudentPublicProfilePage({ params }: PageProps) {
  const { username } = await params;
  const { raw } = normalizeStudentIdentifier(username);
  const { student, isSimulated } = await resolveStudentServer(username);

  const indexability = student ? getStudentIndexability(student, isSimulated) : null;
  const isPrivate = indexability === 'private';
  // Structured data only for real profiles that Google may index.
  const profileJsonLd =
    student && indexability === 'indexable' ? getStudentProfileJsonLd(student) : null;
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'الرئيسية', path: '/' },
    { name: 'المتصدرون', path: '/leaderboard' },
    {
      name: student && !isPrivate ? student.fullName : 'ملف الطالب',
      path: student ? `/students/${student.username}` : `/students/${encodeURIComponent(raw)}`,
    },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLdStringify(
            profileJsonLd ? [breadcrumbJsonLd, profileJsonLd] : [breadcrumbJsonLd]
          ),
        }}
      />
      <StudentProfileClient
        initialUsername={raw}
        // A private profile's data is never sent to the browser from the server.
        initialStudent={isPrivate ? null : student}
        isSimulatedProfile={isSimulated}
        isPrivateProfile={isPrivate}
      />
    </>
  );
}
