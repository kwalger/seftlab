'use client';

import React from 'react';
import {
  LayoutDashboard,
  Search,
  BookmarkCheck,
  MessageSquare,
  BarChart3,
  Building2,
  Users,
  CreditCard,
  Settings,
} from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { useCompanyDashboardStore } from '@/store/use-company-dashboard-store';
import { useI18n } from '@/lib/i18n';
import {
  DashboardAppShell,
  SidebarNavItem,
} from '@/components/dashboard/app-shell';

export function CompanyShell({ children }: { children: React.ReactNode }) {
  const { companyMessages } = useAppStore();
  const { pick } = useI18n();
  const {
    companyProfile,
    shortlistCandidates,
    notifications,
    markAllNotificationsRead,
    markNotificationRead,
    bannerDismissed,
    dismissBanner,
  } = useCompanyDashboardStore();

  const repliedMessagesCount = companyMessages.filter(
    (m) => m.status === 'تم القبول والرد'
  ).length;

  const navItems: SidebarNavItem[] = [
    {
      label: pick('الرئيسية', 'Overview'),
      href: '/company',
      icon: LayoutDashboard,
    },
    {
      label: pick('البحث عن المواهب', 'Talent Search'),
      href: '/company/talent',
      icon: Search,
    },
    {
      label: pick('القائمة المختصرة (Shortlist)', 'Shortlist'),
      href: '/company/shortlist',
      icon: BookmarkCheck,
      badgeCount: shortlistCandidates.length,
    },
    {
      label: pick('الرسائل', 'Messages'),
      href: '/company/messages',
      icon: MessageSquare,
      badgeCount: repliedMessagesCount,
    },
    {
      label: pick('التقارير', 'Reports'),
      href: '/company/reports',
      icon: BarChart3,
    },
    {
      label: pick('ملف الشركة', 'Company Profile'),
      href: '/company/profile',
      icon: Building2,
    },
    {
      label: pick('الفريق', 'Team'),
      href: '/company/team',
      icon: Users,
    },
    {
      label: pick('الاشتراك والفواتير', 'Access & Billing'),
      href: '/company/billing',
      icon: CreditCard,
    },
    {
      label: pick('الإعدادات', 'Settings'),
      href: '/company/settings',
      icon: Settings,
    },
  ];

  return (
    <DashboardAppShell
      mode="company"
      identityName={companyProfile.companyName}
      identitySubtitle={`${companyProfile.industry} · ${companyProfile.city}`}
      publicProfileHref="/for-companies"
      publicProfileLabel={pick('عرض صفحتي العامة', 'View Public Portal')}
      navItems={navItems}
      notifications={notifications}
      onMarkAllNotificationsRead={markAllNotificationsRead}
      onMarkNotificationRead={markNotificationRead}
      bannerText={pick(
        'تحديث بوابة التوظيف: انضم 12 خريجاً جديداً لمستوى الخبير في مختبري المحاسبة المالية وبرمجة Python هذا الأسبوع.',
        'Employers Portal: Browse verified practical portfolios in Financial Accounting and Python free of charge.'
      )}
      bannerActionLabel={pick('استعراض جدول المواهب', 'Browse Talent')}
      bannerActionHref="/company/talent"
      bannerDismissed={bannerDismissed}
      onDismissBanner={dismissBanner}
    >
      {children}
    </DashboardAppShell>
  );
}
