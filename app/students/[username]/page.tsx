import React, { cache } from 'react';
import type { Metadata } from 'next';
import { STUDENTS_DATA } from '@/data/mock-data';
import { StudentProfileClient } from '@/components/students/student-profile-client';
import { findStudentProfileServer } from '@/lib/firebase-admin';
import { normalizeStudentIdentifier } from '@/lib/student-profile';
import {
  getPersonJsonLd,
  getBreadcrumbJsonLd,
  safeJsonLdStringify,
} from '@/lib/seo/json-ld';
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

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { username } = await params;
  const { raw } = normalizeStudentIdentifier(username);
  const { student } = await resolveStudentServer(username);

  if (!student) {
    return {
      title: 'بروفايل الطالب',
      description:
        'استعرض بروفايل الأعمال العملي لطلبة وخريجي مبادرة SEFT Lab التطوعية وما يوثقه من مخرجات حقيقية في المحاسبة والتسويق والإدارة وبايثون. تصفح البروفايل.',
      alternates: {
        canonical: `/students/${encodeURIComponent(raw)}`,
      },
    };
  }

  return {
    title: student.fullName,
    description: `بروفايل الأعمال العملي لـ ${student.fullName} (${student.major} - ${student.university}) في SEFT Lab: مخرجات عملية ومهارات موثقة في المختبرات الأربعة.`,
    alternates: {
      canonical: `/students/${student.username}`,
    },
    openGraph: {
      title: `SEFT Lab - ${student.fullName}`,
      description: `بروفايل الأعمال العملي لـ ${student.fullName} (${student.major} - ${student.university}) في SEFT Lab: مخرجات عملية ومهارات موثقة في المختبرات الأربعة.`,
      type: 'profile',
    },
  };
}

export default async function StudentPublicProfilePage({ params }: PageProps) {
  const { username } = await params;
  const { raw } = normalizeStudentIdentifier(username);
  const { student, isSimulated } = await resolveStudentServer(username);

  const personJsonLd = student ? getPersonJsonLd(student) : null;
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'الرئيسية', path: '/' },
    { name: 'المتصدرون', path: '/leaderboard' },
    {
      name: student ? student.fullName : raw || 'ملف الطالب',
      path: student ? `/students/${student.username}` : `/students/${encodeURIComponent(raw)}`,
    },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLdStringify(
            personJsonLd ? [breadcrumbJsonLd, personJsonLd] : [breadcrumbJsonLd]
          ),
        }}
      />
      <StudentProfileClient
        initialUsername={raw}
        initialStudent={student}
        isSimulatedProfile={isSimulated}
      />
    </>
  );
}
