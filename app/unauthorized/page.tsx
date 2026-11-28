'use client';

import React, { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ShieldAlert,
  ArrowLeft,
  ArrowRight,
  Building2,
  GraduationCap,
  BookOpen,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAppStore } from '@/store/use-app-store';
import { UserRole } from '@/types';
import { Button } from '@/components/ui/button';
import { auth } from '@/lib/firebase';
import { isSuperAdminEmail } from '@/lib/auth-constants';
import { useI18n } from '@/lib/i18n';
import {
  isRecentExplicitLogout,
  setClientRoleCookies,
  syncServerSessionWithFirebaseUser,
} from '@/lib/auth-client';

const IS_DEV = process.env.NODE_ENV === 'development';

const ALLOWED_INTERNAL_PREFIXES = ['/student', '/teacher', '/company', '/admin'];

function getSafeInternalPath(rawPath: string | null, fallback: string): string {
  if (!rawPath) return fallback;
  const trimmed = rawPath.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed.includes('://')
  ) {
    return fallback;
  }
  const matchesAllowed = ALLOWED_INTERNAL_PREFIXES.some(
    (prefix) => trimmed === prefix || trimmed.startsWith(`${prefix}/`)
  );
  return matchesAllowed ? trimmed : fallback;
}

function UnauthorizedContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isEn, pick } = useI18n();
  const { user, loginUser, switchRole } = useAppStore();

  const roleLabels: Record<UserRole, { name: string; home: string }> = {
    student: { name: pick('لوحة الطالب', 'Student Portal'), home: '/student' },
    teacher: { name: pick('لوحة المعلم', 'Instructor Portal'), home: '/teacher' },
    company: { name: pick('لوحة الشركة', 'Employer Portal'), home: '/company' },
    admin: { name: pick('لوحة إدارة النظام', 'System Admin'), home: '/admin' },
  };
  const BackArrow = isEn ? ArrowLeft : ArrowRight;

  const reqParam = searchParams.get('required') as UserRole | null;
  const requiredRole: UserRole =
    reqParam && ['student', 'teacher', 'company', 'admin'].includes(reqParam)
      ? reqParam
      : 'student';

  const isSuperAdmin = isSuperAdminEmail(user?.email);
  const currentRole: UserRole = isSuperAdmin ? 'admin' : (user?.role || 'student');
  const targetPath = getSafeInternalPath(
    searchParams.get('from'),
    roleLabels[requiredRole].home
  );

  // Auto-recovery fallback: if signed-in Firebase user (admin or matching role) hits 403 due to missing session cookie, re-sync and redirect
  useEffect(() => {
    if (isRecentExplicitLogout()) return;

    const isUserAdmin =
      (user?.email && isSuperAdminEmail(user.email)) || user?.role === 'admin';
    const fbUser = auth.currentUser;
    if (!isUserAdmin && !fbUser) return;

    let cancelled = false;

    const recoverSession = async () => {
      if (isUserAdmin && user) {
        setClientRoleCookies('admin', user.email);
        if (user.role !== 'admin') {
          loginUser({ ...user, role: 'admin' });
        }
      }

      if (fbUser) {
        const fbIsSuper = isSuperAdminEmail(fbUser.email);
        const syncRes = await syncServerSessionWithFirebaseUser(fbUser, {
          name: user?.name || fbUser.displayName || undefined,
          role: fbIsSuper ? 'admin' : user?.role,
        });

        if (!cancelled && syncRes.ok && syncRes.role) {
          const effectiveRole: UserRole = fbIsSuper ? 'admin' : syncRes.role;
          setClientRoleCookies(effectiveRole, fbUser.email);
          if (user && user.role !== effectiveRole) {
            loginUser({ ...user, role: effectiveRole });
          }
          if (effectiveRole === 'admin' || effectiveRole === requiredRole) {
            router.replace(
              effectiveRole === 'admin' && !targetPath.startsWith('/admin')
                ? '/admin'
                : targetPath
            );
            return;
          }
        }
      }

      if (!cancelled && isUserAdmin) {
        router.replace(targetPath.startsWith('/admin') ? targetPath : '/admin');
      }
    };

    recoverSession();

    return () => {
      cancelled = true;
    };
  }, [user, router, loginUser, targetPath, requiredRole]);

  const handleSwitchAndContinue = () => {
    switchRole(requiredRole);
    router.push(`${targetPath}?role=${requiredRole}`);
  };

  const handleSuperAdminEntry = async () => {
    setClientRoleCookies('admin', user?.email);
    if (user) {
      loginUser({ ...user, role: 'admin' });
    }
    try {
      const fbUser = auth.currentUser;
      if (fbUser) {
        await syncServerSessionWithFirebaseUser(fbUser, {
          name: user?.name || fbUser.displayName || undefined,
          role: 'admin',
        });
      }
    } catch {
      // ignore
    }
    router.push('/admin');
  };

  return (
    <div className="flex min-h-[calc(100dvh-140px)] items-center justify-center bg-[#FAFBFC] px-4 py-12 dark:bg-[#070D1F]">
      <div className="w-full max-w-lg rounded-[16px] border border-[#E3E8F0] bg-white p-5 sm:p-8 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#E3E8F0] bg-[#F1F4F9] text-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F]">
          <ShieldAlert className="h-6 w-6 stroke-[1.5]" />
        </div>

        <p className="font-tabular text-xs font-semibold tracking-wider text-[#2F6BFF] uppercase">
          ACCESS RESTRICTED · 403
        </p>
        <h1 className="mt-2 text-xl font-semibold text-[#0A1630] sm:text-2xl dark:text-[#FAFBFC]">
          {pick(
            'غير مصرح بالوصول إلى هذه اللوحة بالحساب الحالي',
            'Access to this workspace is restricted for your current account'
          )}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#526077] dark:text-[#94A3B8]">
          {pick('هذا المسار مخصص لصلاحيات ', 'This route is restricted to ')}
          <strong className="font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
            {roleLabels[requiredRole].name}
          </strong>
          {pick(
            ` فقط، ولا يمكن الدخول إليه بالحساب الحالي (${roleLabels[currentRole].name}).`,
            ` permissions only, and cannot be accessed with your current role (${roleLabels[currentRole].name}).`
          )}
        </p>

        {/* Super Admin Direct Bypass Card */}
        {isSuperAdmin && (
          <div className="mt-5 rounded-[12px] border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/40">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-800 dark:text-blue-300">
              <Sparkles className="h-4 w-4" />
              <span>
                {pick(
                  `تم التعرف على حسابك كـ Super Admin (${user?.email})`,
                  `Recognized as Super Admin (${user?.email})`
                )}
              </span>
            </div>
            <p className="mt-1 text-xs text-blue-700 dark:text-blue-400">
              {pick(
                'لديك صلاحيات إدارة النظام العليا الكاملة. انقر أدناه للدخول فوراً:',
                'You hold full administrative access. Click below to open the Admin Console:'
              )}
            </p>
            <Button
              onClick={handleSuperAdminEntry}
              className="mt-3 w-full gap-2 bg-[#2F6BFF] text-white hover:bg-blue-600"
            >
              <ShieldCheck className="h-4 w-4 stroke-[1.5]" />
              <span>
                {pick(
                  'الدخول الفوري إلى لوحة إدارة النظام (/admin)',
                  'Enter System Admin Console (/admin)'
                )}
              </span>
            </Button>
          </div>
        )}

        {IS_DEV && !isSuperAdmin && (
          <div className="mt-5 rounded-[12px] border border-[#E3E8F0] bg-[#F1F4F9] p-4 dark:border-[#1E325C] dark:bg-[#070D1F]">
            <p className="text-xs font-medium text-[#0A1630] dark:text-[#FAFBFC]">
              {pick(
                'وضع التطوير والتجربة السريعة (DEV ONLY):',
                'Development Quick Role Switcher (DEV ONLY):'
              )}
            </p>
            <p className="mt-1 text-xs text-[#526077] dark:text-[#94A3B8]">
              {pick(
                'يمكنك التبديل الفوري إلى الدور المطلوب لمعاينة اللوحة مباشرة أثناء التطوير.',
                'Switch directly to the target role to preview this dashboard during development.'
              )}
            </p>
            <Button
              onClick={handleSwitchAndContinue}
              className="mt-3 w-full gap-2"
            >
              {requiredRole === 'company' && (
                <Building2 className="h-4 w-4 stroke-[1.5]" />
              )}
              {requiredRole === 'teacher' && (
                <BookOpen className="h-4 w-4 stroke-[1.5]" />
              )}
              {requiredRole === 'student' && (
                <GraduationCap className="h-4 w-4 stroke-[1.5]" />
              )}
              {requiredRole === 'admin' && (
                <ShieldCheck className="h-4 w-4 stroke-[1.5]" />
              )}
              <span>
                {pick(
                  `التبديل إلى ${roleLabels[requiredRole].name} والمتابعة`,
                  `Switch to ${roleLabels[requiredRole].name} & Continue`
                )}
              </span>
            </Button>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-[#E3E8F0] pt-5 dark:border-[#1E325C]">
          <Link
            href={roleLabels[currentRole].home}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1630] hover:text-[#2F6BFF] dark:text-[#FAFBFC]"
          >
            <BackArrow className="h-3.5 w-3.5 stroke-[1.5]" />
            <span>
              {pick(
                `العودة إلى ${roleLabels[currentRole].name}`,
                `Back to ${roleLabels[currentRole].name}`
              )}
            </span>
          </Link>

          <Link
            href="/login"
            className="text-xs text-[#526077] hover:text-[#0A1630] dark:text-[#94A3B8] dark:hover:text-[#FAFBFC]"
          >
            {pick('تسجيل الدخول بحساب آخر', 'Sign in with another account')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function UnauthorizedPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-sm text-[#526077]">
          جارٍ التحقق من الصلاحيات...
        </div>
      }
    >
      <UnauthorizedContent />
    </Suspense>
  );
}
