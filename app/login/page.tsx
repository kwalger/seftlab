'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { LogIn, User, Lock, ExternalLink } from 'lucide-react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { isSuperAdminEmail } from '@/lib/auth-constants';
import { usePWAInstall } from '@/hooks/use-pwa-install';
import {
  clearExplicitLogoutMark,
  consumePendingAuthRedirect,
  formatFirebaseGoogleAuthError,
  getSafePostLoginPath,
  getSharedRedirectResult,
  isRecentExplicitLogout,
  peekPendingAuthRedirect,
  setClientRoleCookies,
  startGoogleAuth,
  syncServerSessionWithFirebaseUser,
} from '@/lib/auth-client';
import { ensureFirestoreUserDocument } from '@/lib/client-user-sync';
import { extractSlugFromEmail } from '@/lib/student-profile';
import { useAppStore } from '@/store/use-app-store';
import { useAdminStore } from '@/store/use-admin-store';
import { useKeyboardOffset } from '@/hooks/use-keyboard-offset';
import { triggerHaptic } from '@/lib/haptics';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TadreebakLogo } from '@/components/shared/tadreebak-logo';
import { useI18n } from '@/lib/i18n';
import { UserRole, UserSession } from '@/types';

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function readFromSearchParam(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return new URLSearchParams(window.location.search).get('from');
  } catch {
    return null;
  }
}

export default function LoginPage() {
  const router = useRouter();
  const { isEn, pick } = useI18n();
  const { loginUser } = useAppStore();
  const { recordAuditAction } = useAdminStore();
  const { keyboardHeight } = useKeyboardOffset(true);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { isStandalone } = usePWAInstall();
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const redirectCheckedRef = useRef(false);
  const sessionCompletedRef = useRef(false);

  const finalizeSessionAndRedirect = useCallback(
    (
      uid: string,
      email: string | null,
      name: string,
      role: UserRole,
      photoURL?: string | null,
      usernameOverride?: string,
      organizationOrUniversityOverride?: string,
      returnToOverride?: string | null
    ) => {
      if (sessionCompletedRef.current) return;
      sessionCompletedRef.current = true;

      const isSuper = isSuperAdminEmail(email);
      const effectiveRole: UserRole = isSuper ? 'admin' : role;
      const resolvedOrg =
        organizationOrUniversityOverride ||
        (isSuper
          ? pick('إدارة منصة SEFT Lab', 'SEFT Lab Administration')
          : pick('جامعة الزرقاء', 'Zarqa University'));

      setClientRoleCookies(effectiveRole, email);

      const session: UserSession = {
        id: uid,
        name,
        username: usernameOverride || extractSlugFromEmail(email, uid),
        email: email || '',
        role: effectiveRole,
        organizationOrUniversity: resolvedOrg,
        approvalStatus: 'approved',
        avatarUrl: photoURL || undefined,
        photoURL: photoURL || undefined,
      };
      loginUser(session);

      recordAuditAction(
        'تسجيل دخول',
        `تسجيل دخول ناجح (${effectiveRole}): ${name}`,
        name,
        effectiveRole
      );

      triggerHaptic('success');
      toast.success(pick(`مرحباً بك، ${name}`, `Welcome back, ${name}`));

      const fromParam = returnToOverride ?? readFromSearchParam();
      router.replace(getSafePostLoginPath(effectiveRole, fromParam));
    },
    [loginUser, pick, recordAuditAction, router]
  );

  const completeFirebaseUserSession = useCallback(
    async (user: FirebaseUser, returnToOverride?: string | null) => {
      const resolved = await ensureFirestoreUserDocument({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL,
        createdAt: user.metadata?.creationTime || undefined,
      });

      const isSuper = isSuperAdminEmail(resolved.email || user.email);
      const initialRole: UserRole = isSuper ? 'admin' : resolved.role;

      const syncRes = await syncServerSessionWithFirebaseUser(user, {
        name: resolved.displayName,
        role: initialRole,
        photoURL: resolved.photoURL || user.photoURL || undefined,
        organizationOrUniversity: resolved.organizationOrUniversity,
      });

      if (!syncRes.ok) {
        const msg =
          syncRes.error ||
          pick(
            'تعذر تثبيت جلسة المصادقة مع الخادم. يرجى المحاولة مرة أخرى.',
            'Unable to verify your authentication session with the server. Please try again.'
          );
        setErrorMessage(msg);
        toast.error(msg);
        triggerHaptic('error');
        return;
      }

      const authoritativeRole: UserRole = isSuper
        ? 'admin'
        : syncRes.role || initialRole;

      finalizeSessionAndRedirect(
        user.uid,
        resolved.email || user.email,
        resolved.displayName,
        authoritativeRole,
        resolved.photoURL || user.photoURL,
        syncRes.username || resolved.slug,
        resolved.organizationOrUniversity,
        returnToOverride
      );
    },
    [finalizeSessionAndRedirect, pick]
  );

  const completeFirebaseUserSessionRef = useRef(completeFirebaseUserSession);
  useEffect(() => {
    completeFirebaseUserSessionRef.current = completeFirebaseUserSession;
  });

  const showGoogleAuthError = useCallback((err: unknown) => {
    triggerHaptic('error');
    const msg = formatFirebaseGoogleAuthError(err);
    setErrorMessage(msg);
    toast.error(msg);
    setShowRedirectFallback(true);
  }, []);

  // 1. Check OAuth redirect result on mount (critical for PWA standalone mode)
  useEffect(() => {
    if (redirectCheckedRef.current) return;
    redirectCheckedRef.current = true;

    getSharedRedirectResult()
      .then(async (result) => {
        if (!result?.user) return;
        const pending = consumePendingAuthRedirect();
        setGoogleLoading(true);
        try {
          await completeFirebaseUserSessionRef.current(
            result.user,
            pending?.returnTo
          );
        } catch (err) {
          showGoogleAuthError(err);
        } finally {
          setGoogleLoading(false);
        }
      })
      .catch((err) => {
        showGoogleAuthError(err);
      });
  }, [showGoogleAuthError]);

  // 2. Recover valid IndexedDB Firebase session when returning from OAuth redirect or middleware `?from=`
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser || sessionCompletedRef.current || isRecentExplicitLogout()) {
        return;
      }
      const pending = peekPendingAuthRedirect();
      const fromParam = readFromSearchParam();
      if (!pending && !fromParam) {
        return;
      }

      setGoogleLoading(true);
      try {
        const consumed = pending ? consumePendingAuthRedirect() : null;
        await completeFirebaseUserSessionRef.current(
          fbUser,
          consumed?.returnTo || fromParam
        );
      } catch (err) {
        showGoogleAuthError(err);
      } finally {
        setGoogleLoading(false);
      }
    });

    return () => unsubscribe();
  }, [showGoogleAuthError]);

  const tryServerLogin = async (
    identifierVal: string,
    passwordVal: string
  ): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifierVal, password: passwordVal }),
      });
      const data = await res.json();
      if (data.ok && data.session) {
        finalizeSessionAndRedirect(
          data.session.id,
          data.session.email,
          data.session.name,
          data.session.role,
          data.session.avatarUrl,
          data.session.username,
          data.session.organizationOrUniversity
        );
        return true;
      }
    } catch {}
    return false;
  };

  // تسجيل الدخول بالبريد وكلمة المرور
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    clearExplicitLogoutMark();

    const email = identifier.trim();
    if (!email || !password) {
      toast.error(
        pick(
          'يرجى إدخال البريد الإلكتروني وكلمة المرور.',
          'Please enter your email address and password.'
        )
      );
      return;
    }

    setLoading(true);

    try {
      const cleanId = email.toLowerCase();
      const isDoctorAccount = /^dr\d*@seftlab\.com$/i.test(cleanId);
      if (
        cleanId === 'admin' ||
        isSuperAdminEmail(cleanId) ||
        isDoctorAccount ||
        !cleanId.includes('@')
      ) {
        if (await tryServerLogin(email, password)) {
          return;
        }
      }

      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      await completeFirebaseUserSession(userCredential.user);
    } catch (err: unknown) {
      const authError = err as { code?: string; message?: string };
      const code = authError?.code || '';

      if (code === 'auth/invalid-credential' || code === 'auth/user-not-found') {
        if (await tryServerLogin(email, password)) {
          return;
        }
      }

      triggerHaptic('error');

      if (
        code === 'auth/wrong-password' ||
        code === 'auth/invalid-credential' ||
        code === 'auth/user-not-found'
      ) {
        const msg = pick(
          'البريد الإلكتروني غير مسجل أو كلمة المرور غير صحيحة. يمكنك إنشاء حساب جديد أو استخدام زر الدخول بواسطة Google.',
          'Incorrect email or password. You can create a new account or sign in with Google.'
        );
        setErrorMessage(msg);
        toast.error(msg);
      } else if (code === 'auth/invalid-email') {
        const msg = pick(
          'صيغة البريد الإلكتروني غير صحيحة.',
          'Please enter a valid email address.'
        );
        setErrorMessage(msg);
        toast.error(msg);
      } else if (code === 'auth/too-many-requests') {
        const msg = pick(
          'تم حظر المحاولات مؤقتاً بسبب تكرار المحاولات الخاطئة. يرجى الانتظار والمحاولة لاحقاً.',
          'Too many failed attempts. Please wait a moment and try again.'
        );
        setErrorMessage(msg);
        toast.error(msg);
      } else if (code === 'auth/network-request-failed') {
        const msg = pick(
          'تعذر الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت.',
          'Network error. Please check your internet connection.'
        );
        setErrorMessage(msg);
        toast.error(msg);
      } else {
        const msg = pick(
          'حدث خطأ أثناء تسجيل الدخول. يرجى التأكد من البيانات والمحاولة مجدداً.',
          'Sign-in failed. Please verify your details and try again.'
        );
        setErrorMessage(msg);
        toast.error(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // تسجيل الدخول بواسطة Google (ذكي ومتوافق مع المتصفح ووضع PWA المستقل)
  const handleGoogleSignIn = async (forceRedirect = false) => {
    setErrorMessage(null);
    setGoogleLoading(true);
    const fromParam = readFromSearchParam() || undefined;

    try {
      const authResult = await startGoogleAuth({
        mode: 'login',
        returnTo: fromParam,
        forceRedirect,
      });
      if (authResult.kind === 'popup') {
        await completeFirebaseUserSession(authResult.user, fromParam);
      }
    } catch (err: unknown) {
      showGoogleAuthError(err);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div
      style={{ paddingBottom: keyboardHeight > 0 ? keyboardHeight + 16 : undefined }}
      className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-lg items-center px-4 py-6 sm:px-6 sm:py-12"
    >
      <div className="w-full rounded-[24px] border border-[#E3E8F0] bg-white p-6 sm:p-9 shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div className="mb-6 text-center">
          <Link
            href="/"
            aria-label={pick('SEFT Lab - الصفحة الرئيسية', 'SEFT Lab - Homepage')}
            className="mb-4 inline-flex justify-center"
          >
            <TadreebakLogo variant="horizontal" themeMode="auto" className="h-11 w-auto" />
          </Link>
          <p className="mb-2 font-tabular text-xs font-semibold tracking-wider text-[#2F6BFF] uppercase">
            UNIFIED AUTHENTICATION
          </p>
          <h1 className="text-2xl font-bold text-[#0A1630] sm:text-3xl dark:text-[#FAFBFC]">
            {pick('تسجيل الدخول', 'Sign In')}
          </h1>
          <p className="mt-1.5 text-sm text-[#526077] dark:text-[#94A3B8]">
            {pick(
              'أدخل بريدك أو سجّل بواسطة Google للانتقال تلقائياً إلى لوحتك المخصصة.',
              'Enter your email or continue with Google to jump directly into your workspace.'
            )}
          </p>
        </div>

        {errorMessage && (
          <div className="mb-5 rounded-[14px] border border-red-200 bg-red-50/90 p-4 text-xs font-semibold leading-relaxed text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#0A1630] dark:text-[#FAFBFC]">
              {pick('البريد الإلكتروني', 'Email Address')}
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-[#526077]" />
              <Input
                type="text"
                inputMode="email"
                autoComplete="username"
                enterKeyHint="next"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                dir="ltr"
                required
                placeholder="name@domain.com"
                className={isEn ? 'pl-10 text-left' : 'pr-10 text-right'}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#0A1630] dark:text-[#FAFBFC]">
              {pick('كلمة المرور', 'Password')}
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-[#526077]" />
              <Input
                type="password"
                autoComplete="current-password"
                enterKeyHint="go"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                dir="ltr"
                required
                placeholder="••••••••"
                className={isEn ? 'pl-10 text-left' : 'pr-10 text-right'}
              />
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={loading || googleLoading}
            className="w-full gap-2 font-bold shadow-xs min-h-[48px] text-base"
          >
            <LogIn className="h-4 w-4 stroke-[1.5]" />
            <span>
              {loading
                ? pick('جارٍ تسجيل الدخول...', 'Signing in...')
                : pick('دخول إلى اللوحة', 'Sign In to Workspace')}
            </span>
          </Button>

          <div className="relative my-4 flex items-center justify-center">
            <span className="w-full border-t border-[#E2E8F0] dark:border-[#1E325C]" />
            <span className="absolute bg-white px-3 text-xs font-semibold text-[#64748B] dark:bg-[#0A1630] dark:text-[#94A3B8]">
              {pick('أو', 'OR')}
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => handleGoogleSignIn(false)}
            disabled={loading || googleLoading}
            className="w-full gap-3 border-2 border-[#CBD5E1] bg-white min-h-[48px] text-sm font-bold text-[#0A1630] shadow-sm hover:bg-[#F8FAFC] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white dark:hover:bg-[#0F1E3E]"
          >
            <GoogleIcon />
            <span>
              {googleLoading
                ? pick('جارٍ الاتصال بـ Google...', 'Connecting to Google...')
                : pick('الدخول بواسطة Google', 'Continue with Google')}
            </span>
          </Button>

          {(isStandalone || showRedirectFallback) && (
            <button
              type="button"
              onClick={() => handleGoogleSignIn(true)}
              disabled={loading || googleLoading}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[12px] border border-[#E3E8F0] bg-[#F8FAFC] px-3 text-xs font-medium text-[#2F6BFF] transition-colors hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F]"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0 stroke-[1.5]" />
              <span>
                {pick(
                  'الدخول عبر إعادة التوجيه المباشر (مناسب للتطبيق المثبّت)',
                  'Sign in via Direct Redirect (Recommended for Installed App)'
                )}
              </span>
            </button>
          )}
        </form>

        <p className="mt-6 text-center text-xs text-[#526077] dark:text-[#94A3B8]">
          {pick('ليس لديك حساب بعد؟', "Don't have an account yet?")}{' '}
          <Link
            href="/register"
            className="font-bold text-[#2F6BFF] hover:underline"
          >
            {pick('أنشئ حساباً جديداً', 'Create a free account')}
          </Link>
        </p>

        <p className="mt-4 border-t border-[#E3E8F0] pt-4 text-center text-[11px] leading-relaxed text-[#64748B] dark:border-[#1E325C] dark:text-[#94A3B8]">
          {pick(
            'بتسجيل الدخول إلى منصة SEFT Lab، فإنك تقر بالالتزام بـ',
            'By signing in to SEFT Lab, you agree to the'
          )}{' '}
          <Link href="/terms" className="font-medium text-[#2F6BFF] hover:underline">
            {pick('الشروط والأحكام', 'Terms & Conditions')}
          </Link>{' '}
          {pick('و', '&')}{' '}
          <Link href="/privacy" className="font-medium text-[#2F6BFF] hover:underline">
            {pick('سياسة الخصوصية', 'Privacy Policy')}
          </Link>{' '}
          {pick('و', '&')}{' '}
          <Link href="/disclaimer" className="font-medium text-[#2F6BFF] hover:underline">
            {pick('إخلاء المسؤولية', 'Disclaimer')}
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
