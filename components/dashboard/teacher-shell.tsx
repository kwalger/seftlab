'use client';

import React from 'react';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Library,
  CheckSquare,
  FileSpreadsheet,
  FlaskConical,
  Megaphone,
  Settings,
} from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { useTeacherStore } from '@/store/use-teacher-store';
import { useI18n } from '@/lib/i18n';
import {
  DashboardAppShell,
  SidebarNavItem,
} from '@/components/dashboard/app-shell';

export function TeacherShell({ children }: { children: React.ReactNode }) {
  const { user } = useAppStore();
  const { pick } = useI18n();
  const {
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    announcementDismissed,
    dismissAnnouncement,
    submissions,
  } = useTeacherStore();

  const teacherName =
    user?.role === 'teacher' && user.name ? user.name : 'د. محمد المعاقبه';
  const teacherOrg =
    user?.role === 'teacher' && user.organizationOrUniversity
      ? user.organizationOrUniversity
      : 'جامعة الزرقاء · كلية الأعمال - قسم المحاسبة';

  const needsReviewCount = submissions.filter(
    (s) => s.status === 'مُصحَّح آلياً' || s.status === 'مُسلَّم'
  ).length;

  const navItems: SidebarNavItem[] = [
    {
      label: pick('الرئيسية', 'Overview'),
      href: '/teacher',
      icon: LayoutDashboard,
    },
    {
      label: pick('الشعب الدراسية', 'Classes'),
      href: '/teacher/classes',
      icon: Users,
    },
    {
      label: pick('الواجبات والتكاليف', 'Assignments'),
      href: '/teacher/assignments',
      icon: ClipboardCheck,
    },
    {
      label: pick('مكتبة القوالب (40 قالب)', 'Template Library (40)'),
      href: '/teacher/templates',
      icon: Library,
    },
    {
      label: pick('التسليمات والمراجعة', 'Submissions & Review'),
      href: '/teacher/assignments/asg-u1-comprehensive',
      icon: CheckSquare,
      badgeCount: needsReviewCount,
    },
    {
      label: pick('سجل العلامات (Excel)', 'Gradebook (Excel)'),
      href: '/teacher/gradebook',
      icon: FileSpreadsheet,
    },
    {
      label: pick('مختبر المحاسبة وبنك الأسئلة', 'Accounting Lab & Question Bank'),
      href: '/labs/accounting',
      icon: FlaskConical,
    },
    {
      label: pick('الإعلانات الدراسية', 'Announcements'),
      href: '/teacher/announcements',
      icon: Megaphone,
    },
    {
      label: pick('الإعدادات', 'Settings'),
      href: '/teacher/settings',
      icon: Settings,
    },
  ];

  return (
    <DashboardAppShell
      mode="teacher"
      identityName={teacherName}
      identitySubtitle={teacherOrg}
      avatarUrl={user?.avatarUrl || user?.photoURL}
      publicProfileHref="/labs"
      publicProfileLabel={pick('عرض المختبرات التعليمية', 'View Educational Labs')}
      navItems={navItems}
      notifications={notifications}
      onMarkAllNotificationsRead={markAllNotificationsRead}
      onMarkNotificationRead={markNotificationRead}
      bannerText={pick(
        'مكتبة القوالب الأكاديمية: يتوفر الآن 40 قالب واجب تطبيقي جاهز للنسخ والتخصيص في المختبرات الأربعة.',
        'Academic Template Library: 40 ready-to-assign practical templates are now available across all four labs.'
      )}
      bannerActionLabel={pick('فتح مكتبة القوالب', 'Open Templates')}
      bannerActionHref="/teacher/templates"
      bannerDismissed={announcementDismissed}
      onDismissBanner={dismissAnnouncement}
    >
      {children}
    </DashboardAppShell>
  );
}
