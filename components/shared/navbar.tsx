'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpLeft,
  ArrowUpRight,
  ChevronDown,
  FlaskConical,
  LayoutDashboard,
  List,
  LogOut,
  Moon,
  Sun,
} from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import {
  getDashboardHomeForUser,
  getEffectiveUserRole,
} from '@/lib/auth-constants';
import { Locale, useI18n } from '@/lib/i18n';
import { LanguageToggleButton } from '@/components/providers/locale-sync';
import { PWAInstallButton } from '@/components/pwa/pwa-install-button';
import { TadreebakLogo } from '@/components/shared/tadreebak-logo';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { ConfirmSheet } from '@/components/ui/confirm-sheet';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function getPageTitle(pathname: string, locale: Locale): string | null {
  const isEn = locale === 'en';
  if (pathname === '/') return null;
  if (pathname === '/labs') return isEn ? 'Labs' : 'المختبرات';
  if (pathname === '/impact')
    return isEn ? 'Voluntary Impact' : 'الأثر التطوعي والاستدامة';
  if (pathname.startsWith('/labs/accounting'))
    return isEn ? 'Accounting Lab' : 'مختبر المحاسبة المالية';
  if (pathname.startsWith('/labs/marketing'))
    return isEn ? 'Marketing Lab' : 'مختبر التسويق الرقمي';
  if (pathname.startsWith('/labs/management'))
    return isEn ? 'Management Lab' : 'مختبر إدارة الأعمال';
  if (pathname.startsWith('/labs/python'))
    return isEn ? 'Python Lab' : 'مختبر البرمجة (بايثون)';
  if (pathname.startsWith('/leaderboard'))
    return isEn ? 'Leaderboard' : 'المتصدرون';
  if (pathname.startsWith('/for-companies'))
    return isEn ? 'For Employers' : 'لأصحاب العمل';
  if (pathname.startsWith('/students/'))
    return isEn ? 'Work Portfolio' : 'بروفايل الأعمال العملي';
  if (pathname === '/about')
    return isEn ? 'About & Founder' : 'عن المبادرة والمؤسس';
  if (pathname === '/privacy')
    return isEn ? 'Privacy Policy' : 'سياسة الخصوصية';
  if (pathname === '/terms')
    return isEn ? 'Terms & Conditions' : 'الشروط والأحكام';
  if (pathname === '/disclaimer')
    return isEn ? 'Disclaimer' : 'إخلاء المسؤولية القانونية';
  if (pathname === '/seo') return isEn ? 'SEO Center' : 'مركز الأرشفة (SEO)';
  if (pathname === '/login') return isEn ? 'Sign In' : 'تسجيل الدخول';
  if (pathname === '/register') return isEn ? 'Create Account' : 'إنشاء حساب';
  if (pathname === '/~offline') return isEn ? 'Offline' : 'دون اتصال';
  return 'SEFT Lab';
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, theme, toggleTheme, logoutUser } = useAppStore();
  const { locale, isEn, pick } = useI18n();

  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const [moreOpenPath, setMoreOpenPath] = useState<string | null>(null);
  const [userMenuOpenPath, setUserMenuOpenPath] = useState<string | null>(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);

  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const mobileOpen = mobileOpenPath === pathname;
  const moreOpen = moreOpenPath === pathname;
  const userMenuOpen = userMenuOpenPath === pathname;

  const setMobileOpen = (open: boolean) =>
    setMobileOpenPath(open ? pathname : null);
  const setMoreOpen = (open: boolean) =>
    setMoreOpenPath(open ? pathname : null);
  const setUserMenuOpen = (open: boolean) =>
    setUserMenuOpenPath(open ? pathname : null);

  const isDashboardRoute =
    pathname === '/student' ||
    pathname.startsWith('/student/') ||
    pathname === '/lab' ||
    pathname.startsWith('/lab/') ||
    pathname === '/teacher' ||
    pathname.startsWith('/teacher/') ||
    pathname === '/company' ||
    pathname.startsWith('/company/') ||
    pathname === '/admin' ||
    pathname.startsWith('/admin/');

  useEffect(() => {
    if (isDashboardRoute) return;
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentY = window.scrollY;
      setScrolled(currentY > 16);

      if (currentY > 140 && currentY > lastScrollY + 8) {
        setHiddenOnScroll(true);
      } else if (currentY < lastScrollY - 8 || currentY <= 80) {
        setHiddenOnScroll(false);
      }
      lastScrollY = currentY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isDashboardRoute]);

  useEffect(() => {
    if (!moreOpen && !userMenuOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (moreMenuRef.current && target && !moreMenuRef.current.contains(target)) {
        setMoreOpenPath(null);
      }
      if (userMenuRef.current && target && !userMenuRef.current.contains(target)) {
        setUserMenuOpenPath(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpenPath(null);
        setUserMenuOpenPath(null);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreOpen, userMenuOpen]);

  if (isDashboardRoute) {
    return null;
  }

  const pageTitle = getPageTitle(pathname, locale);

  const effectiveRole = getEffectiveUserRole(user);
  const dashboardHref = getDashboardHomeForUser(user);
  const dashboardLabel =
    user && effectiveRole === 'admin'
      ? pick('لوحة الإدارة', 'Admin Panel')
      : pick('لوحتي', 'My Dashboard');

  const primaryLinks = [
    { href: '/', label: pick('الرئيسية', 'Home') },
    { href: '/leaderboard', label: pick('المتصدرون', 'Leaderboard') },
    { href: '/impact', label: pick('الأثر التطوعي', 'Impact') },
    { href: '/blog', label: pick('المدونة', 'Blog') },
    { href: '/about', label: pick('عن المبادرة', 'About') },
  ];

  const secondaryLinks = [
    { href: '/for-companies', label: pick('لأصحاب العمل', 'For Employers') },
    { href: '/mid-seat', label: pick('قاعتي بالميد', 'My Mid-Exam Hall') },
  ];

  const allNavLinks = [...primaryLinks, ...secondaryLinks];

  const labShortcuts = [
    {
      href: '/labs#accounting',
      label: pick('مختبر المحاسبة المالية', 'Accounting Lab'),
    },
    {
      href: '/labs#marketing',
      label: pick('مختبر التسويق الرقمي', 'Marketing Lab'),
    },
    {
      href: '/labs#management',
      label: pick('مختبر إدارة الأعمال', 'Management Lab'),
    },
    {
      href: '/labs#python',
      label: pick('مختبر بايثون', 'Python Lab'),
    },
  ];

  const isSecondaryActive = secondaryLinks.some((l) =>
    pathname.startsWith(l.href)
  );

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const userInitial = user?.name?.trim().charAt(0) || (isEn ? 'S' : 'م');

  return (
    <>
      <header
        className={cn(
          'sticky top-0 z-40 w-full px-3 pt-[calc(env(safe-area-inset-top)+10px)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-5',
          hiddenOnScroll && !mobileOpen && !moreOpen && !userMenuOpen
            ? '-translate-y-[130%]'
            : 'translate-y-0'
        )}
      >
        <div
          className={cn(
            'glass-surface mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 rounded-full px-2.5 transition-shadow duration-300 sm:px-3.5 md:h-[60px] lg:gap-4',
            scrolled ? 'shadow-lift' : 'shadow-soft'
          )}
        >
          {/* Start Zone: Mobile Subpage Back+Title OR Brand Wordmark */}
          <div className="flex min-w-0 items-center gap-2 lg:shrink-0">
            <div className="flex min-w-0 items-center gap-2 md:hidden">
              {pageTitle ? (
                <>
                  <button
                    type="button"
                    onClick={handleBack}
                    aria-label={pick('رجوع', 'Back')}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E3E8F0] bg-white text-[#0A1630] active:scale-[0.97] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#FAFBFC]"
                  >
                    {isEn ? (
                      <ArrowLeft className="h-4 w-4 stroke-[1.75]" />
                    ) : (
                      <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                    )}
                  </button>
                  <span className="truncate text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                    {pageTitle}
                  </span>
                </>
              ) : (
                <Link
                  href="/"
                  aria-label={pick(
                    'SEFT Lab - الصفحة الرئيسية',
                    'SEFT Lab - Home'
                  )}
                  className="flex shrink-0 items-center whitespace-nowrap"
                >
                  <TadreebakLogo
                    variant="horizontal"
                    themeMode="auto"
                    className="h-9 w-auto"
                  />
                </Link>
              )}
            </div>

            <Link
              href="/"
              aria-label={pick('SEFT Lab - الصفحة الرئيسية', 'SEFT Lab - Home')}
              className="hidden shrink-0 items-center whitespace-nowrap md:flex"
            >
              <TadreebakLogo
                variant="horizontal"
                themeMode="auto"
                className="h-9 w-auto lg:h-10"
              />
            </Link>
          </div>

          {/* Center Navigation Pill on Laptop & Desktop (1024px+ ONLY — prevents tablet crowding) */}
          <nav
            aria-label={pick('التنقل الرئيسي', 'Main navigation')}
            className="hidden items-center gap-0.5 rounded-full bg-[#F1F5F9]/85 p-1 lg:flex dark:bg-[#070D1F]/75"
          >
            {primaryLinks.map((link) => {
              const isActive =
                link.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-all duration-200',
                    isActive
                      ? 'bg-white text-[#0A1630] shadow-[0_1px_3px_rgba(15,23,42,0.12)] dark:bg-[#1E325C] dark:text-white'
                      : 'text-[#526077] hover:text-[#0A1630] dark:text-[#94A3B8] dark:hover:text-white'
                  )}
                >
                  {link.label}
                </Link>
              );
            })}

            {/* Compact More Dropdown */}
            <div ref={moreMenuRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(!moreOpen);
                  setUserMenuOpen(false);
                }}
                aria-expanded={moreOpen}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium transition-all duration-200',
                  moreOpen || isSecondaryActive
                    ? 'bg-white text-[#0A1630] shadow-[0_1px_3px_rgba(15,23,42,0.12)] dark:bg-[#1E325C] dark:text-white'
                    : 'text-[#526077] hover:text-[#0A1630] dark:text-[#94A3B8] dark:hover:text-white'
                )}
              >
                <span>{pick('المزيد', 'More')}</span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 stroke-[1.75] transition-transform',
                    moreOpen ? 'rotate-180' : ''
                  )}
                />
              </button>

              {moreOpen && (
                <div className="absolute end-0 top-full z-50 mt-2.5 w-56 rounded-[18px] border border-[#E3E8F0] bg-white p-2 shadow-xl dark:border-[#1E325C] dark:bg-[#0A1630]">
                  <div className="space-y-1">
                    {secondaryLinks.map((link) => {
                      const active = pathname.startsWith(link.href);
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={() => setMoreOpen(false)}
                          className={cn(
                            'flex min-h-[40px] items-center justify-between rounded-[10px] px-3 text-xs font-medium transition-colors',
                            active
                              ? 'bg-[#2F6BFF]/10 font-semibold text-[#2F6BFF]'
                              : 'text-[#0A1630] hover:bg-[#F1F5F9] dark:text-[#FAFBFC] dark:hover:bg-[#0F1E3E]'
                          )}
                        >
                          <span>{link.label}</span>
                          {isEn ? (
                            <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.5]" />
                          ) : (
                            <ArrowUpLeft className="h-3.5 w-3.5 stroke-[1.5]" />
                          )}
                        </Link>
                      );
                    })}
                  </div>
                  <div className="mt-2 border-t border-[#E3E8F0] pt-2 dark:border-[#1E325C]">
                    <PWAInstallButton
                      variant="compact"
                      className="w-full justify-start"
                      onAfterAction={() => setMoreOpen(false)}
                    />
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* End Actions Zone */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageToggleButton variant="pill" />

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === 'dark'
                  ? pick('التبديل إلى الوضع النهاري', 'Switch to light mode')
                  : pick('التبديل إلى الوضع الليلي', 'Switch to dark mode')
              }
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-[#E3E8F0] bg-white text-[#0A1630] transition-colors hover:border-[#2F6BFF] active:scale-[0.97] sm:flex dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#FAFBFC]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 stroke-[1.5]" />
              ) : (
                <Moon className="h-4 w-4 stroke-[1.5]" />
              )}
            </button>

            {user ? (
              <div ref={userMenuRef} className="relative hidden lg:block">
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(!userMenuOpen);
                    setMoreOpen(false);
                  }}
                  aria-expanded={userMenuOpen}
                  aria-label={pick('قائمة الحساب', 'Account menu')}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-[#E3E8F0] bg-white pe-2.5 ps-1.5 text-xs font-semibold text-[#0A1630] transition-colors hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#FAFBFC]"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2F6BFF] text-[11px] font-bold text-white">
                    {userInitial}
                  </span>
                  <span className="max-w-[96px] truncate">{user.name}</span>
                  <ChevronDown
                    className={cn(
                      'h-3.5 w-3.5 shrink-0 stroke-[1.75] text-[#526077] transition-transform',
                      userMenuOpen ? 'rotate-180' : ''
                    )}
                  />
                </button>

                {userMenuOpen && (
                  <div className="absolute end-0 top-full z-50 mt-2.5 w-[min(15.5rem,calc(100vw-2rem))] rounded-[18px] border border-[#E3E8F0] bg-white p-2.5 shadow-xl dark:border-[#1E325C] dark:bg-[#0A1630]">
                    <div className="border-b border-[#E3E8F0] px-2 pb-2.5 dark:border-[#1E325C]">
                      <p className="truncate text-xs font-bold text-[#0A1630] dark:text-[#FAFBFC]">
                        {user.name}
                      </p>
                      <p className="truncate text-[11px] text-[#526077] dark:text-[#94A3B8]">
                        {user.email || user.organizationOrUniversity}
                      </p>
                    </div>

                    <div className="mt-2 space-y-1">
                      <Link
                        href={dashboardHref}
                        onClick={() => setUserMenuOpen(false)}
                        className="flex min-h-[40px] items-center gap-2 rounded-[10px] px-2.5 text-xs font-semibold text-[#0A1630] hover:bg-[#F1F5F9] dark:text-[#FAFBFC] dark:hover:bg-[#0F1E3E]"
                      >
                        <LayoutDashboard className="h-4 w-4 shrink-0 stroke-[1.5] text-[#2F6BFF]" />
                        <span>{dashboardLabel}</span>
                      </Link>

                      <PWAInstallButton
                        variant="compact"
                        className="min-h-[40px] w-full justify-start border-transparent bg-transparent px-2.5 shadow-none hover:bg-[#F1F5F9] dark:bg-transparent dark:hover:bg-[#0F1E3E]"
                        onAfterAction={() => setUserMenuOpen(false)}
                      />
                    </div>

                    <div className="mt-2 border-t border-[#E3E8F0] pt-2 dark:border-[#1E325C]">
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setLogoutConfirmOpen(true);
                        }}
                        className="flex min-h-[40px] w-full items-center gap-2 rounded-[10px] px-2.5 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                      >
                        <LogOut className="h-4 w-4 shrink-0 stroke-[1.5]" />
                        <span>{pick('تسجيل الخروج', 'Sign Out')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link href="/login" className="hidden lg:inline-flex">
                <Button size="sm" className="h-9 px-4 text-xs font-semibold">
                  {pick('دخول', 'Sign in')}
                </Button>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label={pick('فتح قائمة التطبيق', 'Open navigation menu')}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E3E8F0] bg-white text-[#0A1630] active:scale-[0.97] lg:hidden dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#FAFBFC]"
            >
              <List className="h-4 w-4 stroke-[1.75]" />
            </button>
          </div>
        </div>
      </header>

      {/* Vaul Bottom Sheet Mobile & Tablet Drawer (< lg) */}
      <BottomSheet
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        title={user ? user.name : 'SEFT Lab'}
        description={pick(
          'المختبرات التفاعلية والانتقال السريع',
          'Interactive labs & quick navigation'
        )}
      >
        <div className="space-y-4">
          {/* Quick Language & Theme Controls */}
          <div className="grid grid-cols-2 gap-2">
            <LanguageToggleButton variant="menu" />
            <button
              type="button"
              onClick={toggleTheme}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-[10px] border border-[#E3E8F0] bg-white px-3 text-xs font-medium text-[#0A1630] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 shrink-0 stroke-[1.5]" />
              ) : (
                <Moon className="h-4 w-4 shrink-0 stroke-[1.5]" />
              )}
              <span>
                {theme === 'dark'
                  ? pick('الوضع النهاري', 'Light Mode')
                  : pick('الوضع الليلي', 'Dark Mode')}
              </span>
            </button>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-[#526077] dark:text-[#94A3B8]">
              <FlaskConical className="h-3.5 w-3.5 stroke-[1.5] text-[#2F6BFF]" />
              <span>{pick('تعرّف على المختبرات', 'Explore Labs')}</span>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {labShortcuts.map((lab) => (
                <Link
                  key={lab.href}
                  href={lab.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex min-h-[44px] items-center rounded-full border px-3 py-2 text-xs font-medium transition-colors',
                    pathname === lab.href
                      ? 'border-[#2F6BFF] bg-[#2F6BFF]/10 text-[#2F6BFF]'
                      : 'border-[#E3E8F0] bg-[#FAFBFC] text-[#0A1630] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]'
                  )}
                >
                  {lab.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            {allNavLinks.map((link) => {
              const isActive =
                link.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'flex min-h-[46px] items-center justify-between rounded-full px-3.5 py-2.5 text-sm font-medium',
                    isActive
                      ? 'bg-[#2F6BFF] text-white'
                      : 'border border-[#E3E8F0] bg-white text-[#0A1630] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]'
                  )}
                >
                  <span>{link.label}</span>
                  {isEn ? (
                    <ArrowUpRight className="h-4 w-4 stroke-[1.5]" />
                  ) : (
                    <ArrowUpLeft className="h-4 w-4 stroke-[1.5]" />
                  )}
                </Link>
              );
            })}
          </div>

          <div className="space-y-2.5 border-t border-[#E3E8F0] pt-4 dark:border-[#1E325C]">
            <PWAInstallButton
              variant="menu"
              onAfterAction={() => setMobileOpen(false)}
            />

            {user ? (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#0A1630] text-xs font-medium text-white dark:bg-[#2F6BFF]"
                >
                  <LayoutDashboard className="h-4 w-4 stroke-[1.5]" />
                  <span>{dashboardLabel}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setLogoutConfirmOpen(true);
                  }}
                  className="flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#E3E8F0] bg-white text-xs font-medium text-red-600 dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-red-400"
                >
                  <LogOut className="h-4 w-4 stroke-[1.5]" />
                  <span>{pick('خروج', 'Sign Out')}</span>
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="block"
              >
                <Button className="min-h-[46px] w-full">
                  {pick(
                    'تسجيل الدخول / إنشاء حساب',
                    'Sign In / Create Account'
                  )}
                </Button>
              </Link>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              <Link
                href="/privacy"
                onClick={() => setMobileOpen(false)}
                className="hover:text-[#2F6BFF]"
              >
                {pick('سياسة الخصوصية', 'Privacy Policy')}
              </Link>
              <span>•</span>
              <Link
                href="/terms"
                onClick={() => setMobileOpen(false)}
                className="hover:text-[#2F6BFF]"
              >
                {pick('الشروط والأحكام', 'Terms')}
              </Link>
              <span>•</span>
              <Link
                href="/disclaimer"
                onClick={() => setMobileOpen(false)}
                className="hover:text-[#2F6BFF]"
              >
                {pick('إخلاء المسؤولية', 'Disclaimer')}
              </Link>
              <span>•</span>
              <Link
                href="/seo"
                onClick={() => setMobileOpen(false)}
                className="font-semibold text-[#2F6BFF] hover:underline"
              >
                {pick('مركز SEO', 'SEO Center')}
              </Link>
            </div>
          </div>
        </div>
      </BottomSheet>

      <ConfirmSheet
        open={logoutConfirmOpen}
        onOpenChange={setLogoutConfirmOpen}
        title={pick('تسجيل الخروج', 'Sign Out')}
        description={pick(
          'هل تريد تسجيل الخروج من جلسة التدريب الحالية؟',
          'Are you sure you want to sign out of your current training session?'
        )}
        confirmLabel={pick('تسجيل الخروج', 'Sign Out')}
        cancelLabel={pick('إلغاء', 'Cancel')}
        destructive
        onConfirm={logoutUser}
      />
    </>
  );
}
