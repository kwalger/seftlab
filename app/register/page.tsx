'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  GraduationCap,
  Building2,
  BookOpen,
  UserPlus,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import {
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  updateProfile,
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
import { useAppStore } from '@/store/use-app-store';
import { useKeyboardOffset } from '@/hooks/use-keyboard-offset';
import { triggerHaptic } from '@/lib/haptics';
import { UNIVERSITIES } from '@/data/mock-data';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TadreebakLogo } from '@/components/shared/tadreebak-logo';
import { useI18n } from '@/lib/i18n';
import { UserRole } from '@/types';

const DOCTOR_EMAIL_REGEX = /^dr\d*@seftlab\.com$/i;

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

export default function RegisterPage() {
  const router = useRouter();
  const { isEn, pick } = useI18n();
  const { loginUser } = useAppStore();
  const { keyboardHeight } = useKeyboardOffset(true);

  const NextArrow = isEn ? ArrowRight : ArrowLeft;
  const PrevArrow = isEn ? ArrowLeft : ArrowRight;

  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<'student' | 'teacher' | 'company'>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [organizationOrUniversity, setOrganizationOrUniversity] = useState(
    UNIVERSITIES[0]
  );
  const [departmentOrReg, setDepartmentOrReg] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { isStandalone } = usePWAInstall();
  const [showRedirectFallback, setShowRedirectFallback] = useState(false);
  const redirectCheckedRef = useRef(false);
  const registrationCompletedRef = useRef(false);

  const completeGoogleRegistration = useCallback(
    async (
      user: FirebaseUser,
      prefs?: {
        role?: 'student' | 'company';
        organizationOrUniversity?: string;
        name?: string;
        returnTo?: string;
      }
    ) => {
      if (registrationCompletedRef.current) return;

      const userEmail = user.email?.toLowerCase().trim() || '';
      const isSuper = isSuperAdminEmail(userEmail);
      const chosenRole: 'student' | 'company' =
        prefs?.role === 'company' || role === 'company' ? 'company' : 'student';

      const preferredRole: UserRole = isSuper ? 'admin' : chosenRole;
      const preferredDisplayName =
        prefs?.name?.trim() ||
        name.trim() ||
        user.displayName ||
        (userEmail ? userEmail.split('@')[0] : pick('مستخدم SEFT Lab', 'SEFT Lab Member'));
      const preferredOrg =
        prefs?.organizationOrUniversity?.trim() ||
        organizationOrUniversity.trim() ||
        UNIVERSITIES[0];
      const preferredPhoto = user.photoURL || '';

      const resolved = await ensureFirestoreUserDocument({
        uid: user.uid,
        email: userEmail,
        displayName: preferredDisplayName,
        photoURL: preferredPhoto,
        role: preferredRole,
        organizationOrUniversity: preferredOrg,
        createdAt: user.metadata?.creationTime || undefined,
      });

      const resolvedRole: UserRole = isSuper ? 'admin' : resolved.role;
      const syncRes = await syncServerSessionWithFirebaseUser(user, {
        name: resolved.displayName,
        role: resolvedRole,
        photoURL: resolved.photoURL || undefined,
        organizationOrUniversity: resolved.organizationOrUniversity,
      });

      if (!syncRes.ok) {
        toast.error(
          syncRes.error ||
            pick(
              'تعذر تثبيت جلسة المصادقة مع الخادم. يرجى المحاولة مرة أخرى.',
              'Unable to verify your authentication session with the server. Please try again.'
            )
        );
        triggerHaptic('error');
        return;
      }

      registrationCompletedRef.current = true;
      const finalRole: UserRole = isSuper
        ? 'admin'
        : syncRes.role || resolvedRole;

      setClientRoleCookies(finalRole, userEmail);

      loginUser({
        id: user.uid,
        name: resolved.displayName,
        username: syncRes.username || resolved.slug,
        email: resolved.email || userEmail,
        role: finalRole,
        organizationOrUniversity: resolved.organizationOrUniversity,
        approvalStatus: 'approved',
        avatarUrl: resolved.photoURL || undefined,
        photoURL: resolved.photoURL || undefined,
      });

      triggerHaptic('success');
      toast.success(
        pick(`مرحباً بك، ${resolved.displayName}`, `Welcome, ${resolved.displayName}`)
      );
      const returnTo = prefs?.returnTo ?? readFromSearchParam();
      router.replace(getSafePostLoginPath(finalRole, returnTo));
    },
    [loginUser, name, organizationOrUniversity, pick, role, router]
  );

  const completeGoogleRegistrationRef = useRef(completeGoogleRegistration);
  useEffect(() => {
    completeGoogleRegistrationRef.current = completeGoogleRegistration;
  });

  const showGoogleError = useCallback((err: unknown) => {
    triggerHaptic('error');
    toast.error(formatFirebaseGoogleAuthError(err));
    setShowRedirectFallback(true);
  }, []);

  useEffect(() => {
    if (redirectCheckedRef.current) return;
    redirectCheckedRef.current = true;

    getSharedRedirectResult()
      .then(async (result) => {
        if (!result?.user) return;
        setGoogleLoading(true);
        const pending = consumePendingAuthRedirect();

        try {
          await completeGoogleRegistrationRef.current(
            result.user,
            pending
              ? {
                  role: pending.role,
                  organizationOrUniversity: pending.organizationOrUniversity,
                  name: pending.name,
                  returnTo: pending.returnTo,
                }
              : undefined
          );
        } catch (err) {
          showGoogleError(err);
        } finally {
          setGoogleLoading(false);
        }
      })
      .catch((err) => {
        showGoogleError(err);
      });
  }, [showGoogleError]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (
        !fbUser ||
        registrationCompletedRef.current ||
        isRecentExplicitLogout()
      ) {
        return;
      }
      const pending = peekPendingAuthRedirect();
      if (!pending || pending.mode !== 'register') {
        return;
      }

      setGoogleLoading(true);
      try {
        const consumed = consumePendingAuthRedirect();
        await completeGoogleRegistrationRef.current(
          fbUser,
          consumed
            ? {
                role: consumed.role,
                organizationOrUniversity: consumed.organizationOrUniversity,
                name: consumed.name,
                returnTo: consumed.returnTo,
              }
            : undefined
        );
      } catch (err) {
        showGoogleError(err);
      } finally {
        setGoogleLoading(false);
      }
    });

    return () => unsubscribe();
  }, [showGoogleError]);

  const handleGoogleRegister = async (forceRedirect = false) => {
    if (role === 'teacher') {
      toast.error(
        pick(
          'التسجيل عبر Google متاح لحسابات الطلاب والشركات فقط.',
          'Google sign-up is available for Student and Employer accounts only.'
        )
      );
      return;
    }

    setGoogleLoading(true);
    const fromParam = readFromSearchParam() || undefined;
    const prefs = {
      role: role === 'company' ? ('company' as const) : ('student' as const),
      organizationOrUniversity: organizationOrUniversity.trim(),
      name: name.trim(),
      returnTo: fromParam,
    };

    try {
      const authResult = await startGoogleAuth({
        mode: 'register',
        returnTo: fromParam,
        role: prefs.role,
        organizationOrUniversity: prefs.organizationOrUniversity,
        name: prefs.name,
        forceRedirect,
      });
      if (authResult.kind === 'popup') {
        await completeGoogleRegistration(authResult.user, prefs);
      }
    } catch (err: unknown) {
      showGoogleError(err);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleNextStep = () => {
    if (name.trim().length < 3 || organizationOrUniversity.trim().length < 2) {
      triggerHaptic('error');
      toast.error(
        pick(
          'يرجى كتابة الاسم والمؤسسة أو الجامعة قبل المتابعة.',
          'Please enter your full name and university/organization first.'
        )
      );
      return;
    }
    triggerHaptic('tap');
    setStep(2);
  };

  const handleSubmit = async (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault();
    clearExplicitLogoutMark();

    if (name.trim().length < 3 || !email.includes('@') || password.length < 6) {
      triggerHaptic('error');
      toast.error(
        pick(
          'يرجى تعبئة كافة الحقول المطلوبة بشكل صحيح.',
          'Please complete all required fields accurately (password min 6 chars).'
        )
      );
      return;
    }
    if (!agreedToTerms) {
      triggerHaptic('error');
      toast.error(
        pick(
          'يرجى الإقرار بالموافقة على الشروط والأحكام وسياسة الخصوصية للمتابعة.',
          'Please agree to the Terms & Conditions and Privacy Policy to continue.'
        )
      );
      return;
    }

    if (role === 'teacher') {
      const normalizedEmail = email.trim().toLowerCase();
      if (!DOCTOR_EMAIL_REGEX.test(normalizedEmail)) {
        triggerHaptic('error');
        toast.error(
          pick(
            'يُسمح للدكاترة فقط ببريد dr@seftlab.com أو زيادة أرقام بعد dr مثل dr1@seftlab.com و dr2@seftlab.com.',
            'Faculty access requires an authorized email like dr@seftlab.com or dr1@seftlab.com.'
          )
        );
        return;
      }

      setSubmitting(true);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          credentials: 'same-origin',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: normalizedEmail,
            password,
            name: name.trim(),
            organizationOrUniversity: departmentOrReg.trim()
              ? `${organizationOrUniversity.trim()} — ${departmentOrReg.trim()}`
              : organizationOrUniversity.trim(),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          triggerHaptic('error');
          toast.error(
            data.error ||
              pick(
                'كلمة المرور المعتمدة لحساب الدكتور غير صحيحة.',
                'Invalid faculty passcode for this instructor account.'
              )
          );
          return;
        }

        registrationCompletedRef.current = true;
        loginUser(data.session);
        triggerHaptic('success');
        toast.success(
          pick(`مرحباً بك، ${data.session.name}`, `Welcome, ${data.session.name}`)
        );
        router.replace('/teacher');
      } catch {
        triggerHaptic('error');
        toast.error(
          pick('تعذر الاتصال بخادم المصادقة.', 'Unable to reach the authentication server.')
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();

      const userCredential = await createUserWithEmailAndPassword(
        auth,
        normalizedEmail,
        password
      );
      const user = userCredential.user;

      await updateProfile(user, {
        displayName: name.trim(),
      }).catch(() => {});

      const resolved = await ensureFirestoreUserDocument({
        uid: user.uid,
        email: normalizedEmail,
        displayName: name.trim(),
        role,
        organizationOrUniversity: organizationOrUniversity.trim(),
        createdAt: user.metadata?.creationTime || undefined,
      });

      const isSuper = isSuperAdminEmail(normalizedEmail);
      const initialRole: UserRole = isSuper ? 'admin' : resolved.role;

      const syncRes = await syncServerSessionWithFirebaseUser(user, {
        name: resolved.displayName,
        role: initialRole,
        organizationOrUniversity: resolved.organizationOrUniversity,
      });

      if (!syncRes.ok) {
        triggerHaptic('error');
        toast.error(
          syncRes.error ||
            pick(
              'تم إنشاء الحساب لكن تعذر تثبيت الجلسة مع الخادم. يرجى المحاولة مجدداً.',
              'Account created, but session sync failed. Please sign in again.'
            )
        );
        return;
      }

      registrationCompletedRef.current = true;
      const finalRole: UserRole = isSuper
        ? 'admin'
        : syncRes.role || initialRole;

      setClientRoleCookies(finalRole, normalizedEmail);

      loginUser({
        id: user.uid,
        name: resolved.displayName,
        username: syncRes.username || resolved.slug,
        email: resolved.email || normalizedEmail,
        role: finalRole,
        organizationOrUniversity: resolved.organizationOrUniversity,
        approvalStatus: 'approved',
      });

      triggerHaptic('success');
      toast.success(
        finalRole === 'student'
          ? pick('تم إنشاء حساب الطالب بنجاح', 'Student account created successfully')
          : pick('تم إنشاء الحساب بنجاح', 'Account created successfully')
      );
      router.replace(getSafePostLoginPath(finalRole, readFromSearchParam()));
    } catch (err: unknown) {
      triggerHaptic('error');
      const firebaseError = err as { code?: string; message?: string };
      const code = firebaseError?.code || '';

      if (code === 'auth/email-already-in-use') {
        toast.error(
          pick(
            'هذا البريد الإلكتروني مسجل بالفعل. يرجى التوجه لصفحة تسجيل الدخول.',
            'This email is already registered. Please sign in instead.'
          )
        );
      } else if (code === 'auth/weak-password') {
        toast.error(
          pick(
            'كلمة المرور ضعيفة. يجب أن تتكون من 6 أحرف على الأقل.',
            'Password is too weak. Use at least 6 characters.'
          )
        );
      } else if (code === 'auth/invalid-email') {
        toast.error(
          pick('صيغة البريد الإلكتروني غير صالحة.', 'Invalid email address format.')
        );
      } else {
        toast.error(
          pick(
            'تعذر إنشاء الحساب. يرجى التأكد من صحة البيانات والمحاولة مجدداً.',
            'Unable to create your account. Please verify your details and try again.'
          )
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{ paddingBottom: keyboardHeight > 0 ? keyboardHeight + 90 : undefined }}
      className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-xl flex-col justify-center px-4 pt-6 pb-28 sm:px-6 sm:py-12"
    >
      <div className="w-full rounded-[16px] border border-[#E3E8F0] bg-white p-5 sm:p-9 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div className="mb-4 flex justify-center">
          <Link
            href="/"
            aria-label={pick('SEFT Lab - الصفحة الرئيسية', 'SEFT Lab - Homepage')}
            className="inline-flex"
          >
            <TadreebakLogo variant="horizontal" themeMode="auto" className="h-11 w-auto" />
          </Link>
        </div>
        <div className="mb-5 flex items-center justify-between border-b border-[#E3E8F0] pb-4 dark:border-[#1E325C]">
          <div>
            <p className="font-tabular text-xs font-semibold tracking-wider text-[#2F6BFF] uppercase">
              CREATE ACCOUNT
            </p>
            <h1 className="mt-1 text-xl font-semibold text-[#0A1630] sm:text-2xl dark:text-[#FAFBFC]">
              {pick('إنشاء حساب جديد', 'Create a Free Account')}
            </h1>
          </div>
          <span className="font-tabular rounded-[10px] border border-[#E3E8F0] bg-[#FAFBFC] px-3 py-1.5 text-xs font-medium text-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F]">
            {pick(`الخطوة ${step} / 2`, `Step ${step} / 2`)}
          </span>
        </div>

        {/* Step Progress Bar */}
        <div className="mb-5 grid grid-cols-2 gap-2">
          <div className="h-1.5 rounded-full bg-[#2F6BFF]" />
          <div
            className={`h-1.5 rounded-full transition-colors ${
              step === 2 ? 'bg-[#2F6BFF]' : 'bg-[#E3E8F0] dark:bg-[#1E325C]'
            }`}
          />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 ? (
            <>
              <div>
                <label className="mb-2 block text-xs font-medium text-[#0A1630] dark:text-[#FAFBFC]">
                  {pick('نوع الحساب', 'Account Type')}
                </label>
                <div className="grid grid-cols-3 gap-1.5 rounded-[12px] bg-[#F1F4F9] p-1.5 dark:bg-[#070D1F]">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`flex min-h-[48px] flex-col sm:flex-row items-center justify-center gap-1 rounded-[10px] px-1.5 py-2 text-[11px] sm:text-xs font-semibold transition-all ${
                      role === 'student'
                        ? 'bg-white text-[#2F6BFF] shadow-xs dark:bg-[#0A1630]'
                        : 'text-[#526077] dark:text-[#94A3B8]'
                    }`}
                  >
                    <GraduationCap className="h-4 w-4 stroke-[1.5]" />
                    <span>{pick('طالب / خريج', 'Student / Grad')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('teacher')}
                    className={`flex min-h-[48px] flex-col sm:flex-row items-center justify-center gap-1 rounded-[10px] px-1.5 py-2 text-[11px] sm:text-xs font-semibold transition-all ${
                      role === 'teacher'
                        ? 'bg-white text-[#2F6BFF] shadow-xs dark:bg-[#0A1630]'
                        : 'text-[#526077] dark:text-[#94A3B8]'
                    }`}
                  >
                    <BookOpen className="h-4 w-4 stroke-[1.5]" />
                    <span>{pick('دكتور / معلم جامعي', 'Faculty / Instructor')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('company')}
                    className={`flex min-h-[48px] flex-col sm:flex-row items-center justify-center gap-1 rounded-[10px] px-1.5 py-2 text-[11px] sm:text-xs font-semibold transition-all ${
                      role === 'company'
                        ? 'bg-white text-[#2F6BFF] shadow-xs dark:bg-[#0A1630]'
                        : 'text-[#526077] dark:text-[#94A3B8]'
                    }`}
                  >
                    <Building2 className="h-4 w-4 stroke-[1.5]" />
                    <span>{pick('شركة توظيف', 'Employer')}</span>
                  </button>
                </div>
              </div>

              {role === 'teacher' && (
                <div className="rounded-[12px] border border-[#2F6BFF]/30 bg-[#2F6BFF]/[0.06] p-3.5 text-xs leading-relaxed text-[#0A1630] dark:border-[#2F6BFF]/40 dark:bg-[#2F6BFF]/10 dark:text-[#CBD5E1]">
                  {pick(
                    'دخول الدكاترة المعتمد: استخدم البريد المخصص لك بصيغة ',
                    'Authorized faculty sign-in: use your assigned institutional email such as '
                  )}
                  <code dir="ltr" className="font-tabular font-bold text-[#2F6BFF]">
                    dr@seftlab.com
                  </code>{' '}
                  {pick('أو بزيادة أرقام بعد ', 'or numbered variants after ')}
                  <code dir="ltr" className="font-tabular font-bold text-[#2F6BFF]">
                    dr
                  </code>{' '}
                  {pick('فقط (مثل ', 'only (e.g. ')}
                  <code dir="ltr" className="font-tabular font-bold text-[#2F6BFF]">
                    dr1@seftlab.com
                  </code>
                  {pick('، ', ', ')}
                  <code dir="ltr" className="font-tabular font-bold text-[#2F6BFF]">
                    dr2@seftlab.com
                  </code>
                  {pick(
                    ') وكلمة المرور المعتمدة للدخول المباشر إلى لوحة التحكم.',
                    ') with your approved passcode for direct instructor dashboard access.'
                  )}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  {role === 'student'
                    ? pick('الاسم الكامل', 'Full Name')
                    : role === 'teacher'
                    ? pick('الاسم الأكاديمي', 'Academic Name')
                    : pick('اسم مسؤول التوظيف', 'Recruiter Name')}
                </label>
                <Input
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder={
                    role === 'student'
                      ? pick('مثال: يزن النابلسي', 'e.g. Yazan Al-Nabulsi')
                      : role === 'teacher'
                      ? pick('د. أحمد خليل', 'Dr. Ahmad Khalil')
                      : pick('سارة الخطيب', 'Sara Al-Khatib')
                  }
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  {role === 'company'
                    ? pick('اسم الشركة أو المؤسسة', 'Company or Organization')
                    : pick('الجامعة', 'University')}
                </label>
                <Input
                  type="text"
                  autoComplete="organization"
                  enterKeyHint="next"
                  value={organizationOrUniversity}
                  onChange={(e) => setOrganizationOrUniversity(e.target.value)}
                  required
                  placeholder={
                    role === 'company'
                      ? pick('مثال: شركة التقنية الحديثة', 'e.g. Modern Tech Solutions')
                      : pick('جامعة الزرقاء', 'Zarqa University')
                  }
                />
              </div>

              <div className="hidden pt-2 sm:block">
                <Button
                  type="button"
                  size="lg"
                  onClick={handleNextStep}
                  className="w-full gap-2"
                >
                  <span>{pick('التالي: بيانات الدخول', 'Next: Account Credentials')}</span>
                  <NextArrow className="h-4 w-4 stroke-[1.5]" />
                </Button>
              </div>
            </>
          ) : (
            <>
              {role !== 'student' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium">
                    {role === 'teacher'
                      ? pick('الكلية / القسم الأكاديمي', 'Faculty / Academic Department')
                      : pick('رقم السجل التجاري', 'Commercial Registration Number')}
                  </label>
                  <Input
                    type="text"
                    enterKeyHint="next"
                    value={departmentOrReg}
                    onChange={(e) => setDepartmentOrReg(e.target.value)}
                    required
                    placeholder={
                      role === 'teacher'
                        ? pick('كلية الأعمال', 'Faculty of Business')
                        : '200184920'
                    }
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  {pick('البريد الإلكتروني الرسمي', 'Email Address')}
                </label>
                <Input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  enterKeyHint="next"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  dir="ltr"
                  required
                  placeholder={
                    role === 'teacher'
                      ? 'dr@seftlab.com / dr1@seftlab.com'
                      : 'name@university.edu'
                  }
                  className={isEn ? 'text-left' : 'text-right'}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  {pick('كلمة المرور (6 خانات على الأقل)', 'Password (min 6 characters)')}
                </label>
                <Input
                  type="password"
                  autoComplete="new-password"
                  enterKeyHint="done"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  dir="ltr"
                  required
                  placeholder="••••••••"
                  className={isEn ? 'text-left' : 'text-right'}
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-[14px] border border-[#E3E8F0] bg-[#FAFBFC] p-3 text-xs leading-relaxed text-[#334155] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CBD5E1] accent-[#2F6BFF]"
                />
                <span>
                  {pick('أقر بموافقتي الصريحة على ', 'I expressly agree to the ')}
                  <Link
                    href="/terms"
                    target="_blank"
                    className="font-semibold text-[#2F6BFF] underline underline-offset-2"
                  >
                    {pick('الشروط والأحكام القانونية', 'Legal Terms & Conditions')}
                  </Link>
                  {pick('، و', ', ')}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="font-semibold text-[#2F6BFF] underline underline-offset-2"
                  >
                    {pick('سياسة الخصوصية', 'Privacy Policy')}
                  </Link>
                  {pick('، و', ', and ')}
                  <Link
                    href="/disclaimer"
                    target="_blank"
                    className="font-semibold text-[#2F6BFF] underline underline-offset-2"
                  >
                    {pick('إخلاء المسؤولية وميثاق النزاهة', 'Disclaimer & Integrity Charter')}
                  </Link>{' '}
                  {pick('الخاصة بمنصة SEFT Lab (seftlab.com).', 'for SEFT Lab (seftlab.com).')}
                </span>
              </label>

              <div className="hidden grid-cols-3 gap-2.5 pt-2 sm:grid">
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={() => setStep(1)}
                >
                  {pick('السابق', 'Back')}
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting || googleLoading}
                  className="col-span-2 gap-2"
                >
                  <UserPlus className="h-4 w-4 stroke-[1.5]" />
                  <span>
                    {submitting
                      ? pick('جارٍ التحقق...', 'Verifying...')
                      : role === 'teacher'
                      ? pick('دخول مباشر للوحة الدكتور', 'Enter Instructor Workspace')
                      : pick('إنشاء الحساب', 'Create Account')}
                  </span>
                </Button>
              </div>
            </>
          )}
        </form>

        {role !== 'teacher' && (
          <div className="mt-5 space-y-2.5">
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
              onClick={() => handleGoogleRegister(false)}
              disabled={submitting || googleLoading}
              className="min-h-[48px] w-full gap-3 border-2 border-[#CBD5E1] bg-white text-sm font-bold text-[#0A1630] shadow-xs hover:bg-[#F8FAFC] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white dark:hover:bg-[#0F1E3E]"
            >
              <GoogleIcon />
              <span>
                {googleLoading
                  ? pick('جارٍ الاتصال بـ Google...', 'Connecting to Google...')
                  : pick('التسجيل السريع بواسطة Google', 'Quick Sign Up with Google')}
              </span>
            </Button>

            {(isStandalone || showRedirectFallback) && (
              <button
                type="button"
                onClick={() => handleGoogleRegister(true)}
                disabled={submitting || googleLoading}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-[12px] border border-[#E3E8F0] bg-[#F8FAFC] px-3 text-xs font-medium text-[#2F6BFF] transition-colors hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F]"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0 stroke-[1.5]" />
                <span>
                  {pick(
                    'التسجيل عبر إعادة التوجيه المباشر (مناسب للتطبيق المثبّت)',
                    'Sign up via Direct Redirect (Recommended for Installed App)'
                  )}
                </span>
              </button>
            )}
          </div>
        )}

        <p className="mt-6 text-center text-xs text-[#526077] dark:text-[#94A3B8]">
          {pick('لديك حساب بالفعل؟', 'Already have an account?')}{' '}
          <Link
            href="/login"
            className="font-semibold text-[#2F6BFF] hover:underline"
          >
            {pick('سجّل دخولك', 'Sign in')}
          </Link>
        </p>
      </div>

      {/* Sticky Mobile Bottom CTA Bar above Keyboard / Safe Area */}
      <div
        style={{ bottom: keyboardHeight > 0 ? keyboardHeight : 0 }}
        className="fixed inset-x-0 z-40 border-t border-[#E3E8F0] bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden dark:border-[#1E325C] dark:bg-[#0A1630]/95"
      >
        {step === 1 ? (
          <Button
            type="button"
            size="lg"
            onClick={handleNextStep}
            className="w-full gap-2"
          >
            <span>{pick('التالي: بيانات الدخول', 'Next: Account Credentials')}</span>
            <NextArrow className="h-4 w-4 stroke-[1.5]" />
          </Button>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => setStep(1)}
              className="gap-1"
            >
              <PrevArrow className="h-4 w-4 stroke-[1.5]" />
              <span>{pick('السابق', 'Back')}</span>
            </Button>
            <Button
              type="button"
              size="lg"
              disabled={submitting}
              onClick={handleSubmit}
              className="col-span-2 gap-2"
            >
              <UserPlus className="h-4 w-4 stroke-[1.5]" />
              <span>
                {submitting
                  ? pick('جارٍ التحقق...', 'Verifying...')
                  : role === 'teacher'
                  ? pick('دخول لوحة الدكتور', 'Instructor Login')
                  : pick('إنشاء الحساب', 'Create Account')}
              </span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
