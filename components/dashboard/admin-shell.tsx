'use client';

import React from 'react';
import {
  LayoutDashboard,
  Newspaper,
  Users,
  ShieldCheck,
  GraduationCap,
  FlaskConical,
  ClipboardCheck,
  Building2,
  BarChart3,
  Activity,
  Megaphone,
  Bell,
  FileClock,
  CreditCard,
  Settings,
} from 'lucide-react';
import { useAdminStore } from '@/store/use-admin-store';
import { useAppStore } from '@/store/use-app-store';
import { useFirestoreUsers } from '@/lib/hooks/use-firestore-users';
import { useI18n } from '@/lib/i18n';
import {
  DashboardAppShell,
  SidebarNavItem,
} from '@/components/dashboard/app-shell';

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user } = useAppStore();
  const { pick } = useI18n();
  const { pendingUsersCount } = useFirestoreUsers();
  const {
    approvalRequests,
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    announcementDismissed,
    dismissAnnouncement,
  } = useAdminStore();

  const storePendingApprovals = approvalRequests.filter(
    (r) => r.status === 'قيد المراجعة'
  ).length;
  const pendingApprovals =
    pendingUsersCount > 0 ? pendingUsersCount : storePendingApprovals;

  const navItems: SidebarNavItem[] = [
    {
      label: pick('نظرة عامة', 'Overview'),
      href: '/admin',
      icon: LayoutDashboard,
    },
    {
      label: pick('المستخدمون', 'Users'),
      href: '/admin/users',
      icon: Users,
    },
    {
      label: pick('طلبات الموافقة', 'Approvals'),
      href: '/admin/approvals',
      icon: ShieldCheck,
      badgeCount: pendingApprovals,
    },
    {
      label: pick('الجامعات والشعب', 'Universities & Classes'),
      href: '/admin/universities',
      icon: GraduationCap,
    },
    {
      label: pick('مكتبة المختبرات والسيناريوهات', 'Labs & Scenarios'),
      href: '/admin/labs',
      icon: FlaskConical,
    },
    {
      label: pick('الواجبات والمحتوى', 'Assignments & Content'),
      href: '/admin/assignments',
      icon: ClipboardCheck,
    },
    {
      label: pick('الشركات', 'Employers'),
      href: '/admin/companies',
      icon: Building2,
    },
    {
      label: pick('التقارير والتحليلات', 'Reports & Analytics'),
      href: '/admin/reports',
      icon: BarChart3,
    },
    {
      label: pick('زوار الموقع', 'Site Visitors'),
      href: '/admin/visitors',
      icon: Activity,
    },
    {
      label: pick('مقالات المدونة', 'Blog Posts'),
      href: '/admin/blog',
      icon: Newspaper,
    },
    {
      label: pick('الإعلانات', 'Announcements'),
      href: '/admin/announcements',
      icon: Megaphone,
    },
    {
      label: pick('الإشعارات', 'Notifications'),
      href: '/admin/notifications',
      icon: Bell,
    },
    {
      label: pick('سجل التدقيق (Audit Log)', 'Audit Log'),
      href: '/admin/audit-log',
      icon: FileClock,
    },
    {
      label: pick('الاشتراكات والفواتير', 'Governance & Plans'),
      href: '/admin/billing',
      icon: CreditCard,
    },
    {
      label: pick('الإعدادات', 'Settings'),
      href: '/admin/settings',
      icon: Settings,
    },
  ];

  const identityName = user?.name || pick('مدير النظام العام', 'System Admin');
  const identitySubtitle = user?.email
    ? `${user.email} · ${pick('صلاحيات كاملة', 'Full Access')}`
    : pick(
        'إدارة منصة SEFT Lab · صلاحيات كاملة',
        'SEFT Lab Administration · Full Access'
      );
  const avatarUrl = user?.avatarUrl || user?.photoURL;

  return (
    <DashboardAppShell
      mode="admin"
      identityName={identityName}
      identitySubtitle={identitySubtitle}
      avatarUrl={avatarUrl}
      publicProfileHref="/"
      publicProfileLabel={pick('عرض الموقع العام', 'View Public Site')}
      navItems={navItems}
      notifications={notifications}
      onMarkAllNotificationsRead={markAllNotificationsRead}
      onMarkNotificationRead={markNotificationRead}
      bannerText={pick(
        'تنبيه أمني وإداري: جميع عمليات الموافقة وتغيير الأدوار وحذف المستخدمين تُسجل تلقائياً في سجل التدقيق.',
        'Security Notice: All approvals, role updates, and user deletions are automatically recorded in the audit log.'
      )}
      bannerActionLabel={pick('مراجعة سجل التدقيق', 'Review Audit Log')}
      bannerActionHref="/admin/audit-log"
      bannerDismissed={announcementDismissed}
      onDismissBanner={dismissAnnouncement}
    >
      {children}
    </DashboardAppShell>
  );
}
