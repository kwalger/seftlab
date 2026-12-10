'use client';

import React from 'react';
import {
  LayoutDashboard,
  FlaskConical,
  GraduationCap,
  ClipboardList,
  Brain,
  FileSpreadsheet,
  Award,
  ListOrdered,
  Settings,
  School,
} from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { useStudentDashboardStore } from '@/store/use-student-dashboard-store';
import { useI18n } from '@/lib/i18n';
import {
  DashboardAppShell,
  SidebarNavItem,
} from '@/components/dashboard/app-shell';

export function StudentShell({ children }: { children: React.ReactNode }) {
  const { currentStudent, user } = useAppStore();
  const { pick } = useI18n();
  const {
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    bannerDismissed,
    dismissBanner,
  } = useStudentDashboardStore();

  const navItems: SidebarNavItem[] = [
    {
      label: pick('الرئيسية (المنهاج)', 'Home (Curriculum)'),
      href: '/student',
      icon: LayoutDashboard,
      section: pick('مسار التعلم (الأساس)', 'Learning Track (Core)'),
    },
    {
      label: pick('القاعات', 'Classrooms'),
      icon: School,
      children: [
        {
          label: pick('القاعة', 'Classroom'),
          href: '/student/classrooms/classroom',
        },
        {
          label: pick('الدكاترة', 'Instructors'),
          href: '/student/classrooms/professors',
        },
      ],
    },
    {
      label: pick('المختبر', 'Lab'),
      icon: FlaskConical,
      children: [
        {
          label: pick('مختبر المحاسبة', 'Accounting Lab'),
          href: '/lab/accounting',
        },
        {
          label: pick('مختبر التسويق', 'Marketing Lab'),
          href: '/lab/marketing',
        },
      ],
    },
    {
      label: pick('الدورات', 'Courses'),
      icon: GraduationCap,
      children: [
        {
          label: pick('دورة المحاسبة المالية', 'Financial Accounting Course'),
          href: '/student/labs/accounting',
        },
      ],
    },
    {
      label: pick('بنك الأسئلة والامتحانات', 'Question & Exam Bank'),
      href: '/student/exam-bank',
      icon: ClipboardList,
    },
    {
      label: pick('الذكاء الدراسي', 'Study AI'),
      href: '/student/study-ai',
      icon: Brain,
    },
    {
      label: pick('الملخصات وأوراق العمل', 'Summaries & Worksheets'),
      href: '/student/summaries',
      icon: FileSpreadsheet,
    },
    {
      label: pick('تقدمي والإنجازات', 'Progress & Achievements'),
      href: '/student/progress',
      icon: Award,
      section: pick('التفاعل والمتابعة (المتعة)', 'Engagement & Growth'),
    },
    {
      label: pick('المتصدرون (Leaderboard)', 'Leaderboard'),
      href: '/leaderboard',
      icon: ListOrdered,
    },
    {
      label: pick('الإعدادات', 'Settings'),
      href: '/student/settings',
      icon: Settings,
    },
  ];

  const displayName = user?.name || currentStudent.fullName;
  const displaySubtitle =
    user?.organizationOrUniversity ||
    `${currentStudent.major} · ${currentStudent.university}`;
  const displayAvatar =
    user?.avatarUrl || user?.photoURL || currentStudent.avatarUrl;

  return (
    <DashboardAppShell
      mode="student"
      identityName={displayName}
      identitySubtitle={displaySubtitle}
      avatarUrl={displayAvatar}
      publicProfileHref={`/students/${user?.username || currentStudent.username}`}
      publicProfileLabel={pick('عرض صفحتي العامة', 'Public Portfolio')}
      navItems={navItems}
      notifications={notifications}
      onMarkAllNotificationsRead={markAllNotificationsRead}
      onMarkNotificationRead={markNotificationRead}
      bannerText={pick(
        'جديد: ابدأ الآن بدورة شرح كتاب المحاسبة المالية أو تدرّب مباشرة داخل مختبر المحاسبة التفاعلي.',
        'New: Start the interactive Financial Accounting course or practice live inside the Accounting Lab.'
      )}
      bannerActionLabel={pick('دخول دورة المحاسبة', 'Open Course')}
      bannerActionHref="/student/labs/accounting"
      bannerDismissed={bannerDismissed}
      onDismissBanner={dismissBanner}
    >
      {children}
    </DashboardAppShell>
  );
}
