'use client';

import {
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  User as FirebaseUser,
  UserCredential,
} from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase';
import { getDashboardHomeForUser } from '@/lib/auth-constants';
import {
  buildClientCookieString,
  isStandalonePWA,
  shouldPreferRedirectAuth,
} from '@/lib/pwa-utils';
import { UserRole } from '@/types';

const PENDING_REDIRECT_KEY = 'seftlab_pwa_auth_redirect_v1';
const PENDING_REDIRECT_TTL_MS = 10 * 60 * 1000;
const EXPLICIT_LOGOUT_KEY = 'seftlab_explicit_logout_at';
const EXPLICIT_LOGOUT_WINDOW_MS = 8000;
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export interface PendingAuthRedirect {
  mode: 'login' | 'register';
  returnTo?: string;
  role?: 'student' | 'company';
  organizationOrUniversity?: string;
  name?: string;
  timestamp: number;
}

export type GoogleAuthStartResult =
  | { kind: 'popup'; user: FirebaseUser }
  | { kind: 'redirected' };

export interface SyncServerSessionResult {
  ok: boolean;
  status: number;
  role?: UserRole;
  username?: string;
  syncedToFirestore?: boolean;
  profile?: {
    email: string;
    displayName: string;
    organizationOrUniversity: string;
    photoURL: string;
  } | null;
  error?: string;
}

let sharedRedirectResultPromise: Promise<UserCredential | null> | null = null;

export function setPendingAuthRedirect(
  payload: Omit<PendingAuthRedirect, 'timestamp'>
): void {
  if (typeof window === 'undefined') return;
  const fullPayload: PendingAuthRedirect = {
    ...payload,
    timestamp: Date.now(),
  };
  const serialized = JSON.stringify(fullPayload);
  try {
    window.localStorage.setItem(PENDING_REDIRECT_KEY, serialized);
  } catch {
    // ignore storage errors
  }
  try {
    window.sessionStorage.setItem(PENDING_REDIRECT_KEY, serialized);
  } catch {
    // ignore storage errors
  }
}

export function clearPendingAuthRedirect(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PENDING_REDIRECT_KEY);
  } catch {
    // ignore storage errors
  }
  try {
    window.sessionStorage.removeItem(PENDING_REDIRECT_KEY);
  } catch {
    // ignore storage errors
  }
}

export function peekPendingAuthRedirect(): PendingAuthRedirect | null {
  if (typeof window === 'undefined') return null;

  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(PENDING_REDIRECT_KEY);
  } catch {
    // ignore storage errors
  }
  if (!raw) {
    try {
      raw = window.sessionStorage.getItem(PENDING_REDIRECT_KEY);
    } catch {
      // ignore storage errors
    }
  }
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<PendingAuthRedirect>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      (parsed.mode !== 'login' && parsed.mode !== 'register') ||
      typeof parsed.timestamp !== 'number'
    ) {
      clearPendingAuthRedirect();
      return null;
    }
    if (Date.now() - parsed.timestamp > PENDING_REDIRECT_TTL_MS) {
      clearPendingAuthRedirect();
      return null;
    }
    return parsed as PendingAuthRedirect;
  } catch {
    clearPendingAuthRedirect();
    return null;
  }
}

export function consumePendingAuthRedirect(): PendingAuthRedirect | null {
  const existing = peekPendingAuthRedirect();
  clearPendingAuthRedirect();
  return existing;
}

export function markExplicitLogout(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(EXPLICIT_LOGOUT_KEY, String(Date.now()));
  } catch {
    // ignore storage errors
  }
}

export function clearExplicitLogoutMark(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(EXPLICIT_LOGOUT_KEY);
  } catch {
    // ignore storage errors
  }
}

export function isRecentExplicitLogout(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.sessionStorage.getItem(EXPLICIT_LOGOUT_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    if (!Number.isFinite(ts)) {
      window.sessionStorage.removeItem(EXPLICIT_LOGOUT_KEY);
      return false;
    }
    if (Date.now() - ts <= EXPLICIT_LOGOUT_WINDOW_MS) {
      return true;
    }
    window.sessionStorage.removeItem(EXPLICIT_LOGOUT_KEY);
    return false;
  } catch {
    return false;
  }
}

export function getSharedRedirectResult(): Promise<UserCredential | null> {
  if (typeof window === 'undefined') {
    return Promise.resolve(null);
  }
  if (!sharedRedirectResultPromise) {
    sharedRedirectResultPromise = getRedirectResult(auth);
  }
  return sharedRedirectResultPromise;
}

export function resetSharedRedirectResultCache(): void {
  sharedRedirectResultPromise = null;
}

export function setClientRoleCookies(
  role: UserRole,
  email?: string | null
): void {
  if (typeof document === 'undefined') return;
  document.cookie = buildClientCookieString(
    'seftlab_role',
    role,
    COOKIE_MAX_AGE_SECONDS
  );
  document.cookie = buildClientCookieString(
    'tadreebak_role',
    role,
    COOKIE_MAX_AGE_SECONDS
  );
  if (email) {
    document.cookie = buildClientCookieString(
      'seftlab_email',
      encodeURIComponent(email.toLowerCase().trim()),
      COOKIE_MAX_AGE_SECONDS
    );
  }
}

export function clearClientRoleCookies(): void {
  if (typeof document === 'undefined') return;
  document.cookie = buildClientCookieString('seftlab_role', '', 0);
  document.cookie = buildClientCookieString('tadreebak_role', '', 0);
  document.cookie = buildClientCookieString('seftlab_email', '', 0);
}

const VALID_POST_LOGIN_PREFIXES = [
  '/student',
  '/teacher',
  '/company',
  '/admin',
  '/lab',
  '/labs',
];

function isPathCompatibleWithRole(pathname: string, role: UserRole): boolean {
  if (role === 'admin') {
    return VALID_POST_LOGIN_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
  }
  if (role === 'student') {
    return (
      pathname === '/student' ||
      pathname.startsWith('/student/') ||
      pathname === '/lab' ||
      pathname.startsWith('/lab/') ||
      pathname === '/labs' ||
      pathname.startsWith('/labs/')
    );
  }
  if (role === 'teacher') {
    return (
      pathname === '/teacher' ||
      pathname.startsWith('/teacher/') ||
      pathname === '/lab' ||
      pathname.startsWith('/lab/') ||
      pathname === '/labs' ||
      pathname.startsWith('/labs/')
    );
  }
  return pathname === '/company' || pathname.startsWith('/company/');
}

export function getSafePostLoginPath(
  role: UserRole,
  fromParam?: string | null
): string {
  const fallback = getDashboardHomeForUser({ role });
  if (!fromParam) return fallback;
  const trimmed = fromParam.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    trimmed.includes('://')
  ) {
    return fallback;
  }

  const pathnameOnly = trimmed.split('?')[0].split('#')[0] || '/';
  if (!isPathCompatibleWithRole(pathnameOnly, role)) {
    return fallback;
  }
  return trimmed;
}

export async function syncServerSessionWithFirebaseUser(
  fbUser: FirebaseUser,
  metadata?: {
    name?: string;
    role?: UserRole | string;
    photoURL?: string;
    organizationOrUniversity?: string;
  }
): Promise<SyncServerSessionResult> {
  if (typeof fetch === 'undefined') {
    return { ok: false, status: 0, error: 'fetch_unavailable' };
  }

  const sendSyncRequest = async (token: string) => {
    const res = await fetch('/api/auth/sync-session', {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idToken: token,
        name: metadata?.name,
        role: metadata?.role,
        photoURL: metadata?.photoURL,
        organizationOrUniversity: metadata?.organizationOrUniversity,
      }),
    });
    return res;
  };

  try {
    let idToken = await fbUser.getIdToken();
    let res = await sendSyncRequest(idToken);

    if (res.status === 401) {
      idToken = await fbUser.getIdToken(true);
      res = await sendSyncRequest(idToken);
    }

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        status: res.status,
        error:
          (data && typeof data.error === 'string' && data.error) ||
          'تعذر تثبيت جلسة المصادقة مع الخادم.',
      };
    }

    return {
      ok: true,
      status: res.status,
      role: data.role as UserRole | undefined,
      username: typeof data.username === 'string' ? data.username : undefined,
      syncedToFirestore: Boolean(data.syncedToFirestore),
      profile:
        data.profile && typeof data.profile === 'object' ? data.profile : null,
    };
  } catch (err) {
    console.warn('[AuthClient] sync-session request failed:', err);
    return {
      ok: false,
      status: 0,
      error: 'تعذر الاتصال بخادم الجلسات. يرجى التحقق من اتصال الإنترنت.',
    };
  }
}

export async function startGoogleAuth(options: {
  mode: 'login' | 'register';
  returnTo?: string;
  role?: 'student' | 'company';
  organizationOrUniversity?: string;
  name?: string;
  forceRedirect?: boolean;
}): Promise<GoogleAuthStartResult> {
  clearExplicitLogoutMark();

  const pendingPayload: Omit<PendingAuthRedirect, 'timestamp'> = {
    mode: options.mode,
    returnTo: options.returnTo,
    role: options.role,
    organizationOrUniversity: options.organizationOrUniversity,
    name: options.name,
  };

  if (options.forceRedirect || shouldPreferRedirectAuth()) {
    setPendingAuthRedirect(pendingPayload);
    await signInWithRedirect(auth, googleProvider);
    return { kind: 'redirected' };
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    return { kind: 'popup', user: result.user };
  } catch (err: unknown) {
    const authError = err as { code?: string };
    const code = authError?.code || '';
    const shouldFallbackToRedirect =
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment' ||
      code === 'auth/web-storage-unsupported' ||
      (isStandalonePWA() && code === 'auth/internal-error');

    if (shouldFallbackToRedirect) {
      setPendingAuthRedirect(pendingPayload);
      await signInWithRedirect(auth, googleProvider);
      return { kind: 'redirected' };
    }

    throw err;
  }
}

export function formatFirebaseGoogleAuthError(err: unknown): string {
  const authError = err as { code?: string; message?: string };
  const code = authError?.code || '';

  if (code === 'auth/popup-closed-by-user') {
    return 'تم إغلاق نافذة تسجيل الدخول بواسطة Google قبل إتمامها.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'تم إلغاء طلب تسجيل الدخول عبر Google.';
  }
  if (code === 'auth/popup-blocked') {
    return isStandalonePWA()
      ? 'تم حظر النافذة المنبثقة داخل وضع التطبيق المستقل. يمكنك استخدام خيار إعادة التوجيه المباشر أدناه.'
      : 'تم حظر النافذة المنبثقة من قبل المتصفح. يرجى السماح بالنوافذ المنبثقة لموقع SEFT Lab.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'خدمة الدخول بواسطة Google غير مفعّلة في إعدادات Firebase Authentication.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'تعذر تسجيل الدخول من هذا النطاق. يرجى إضافة النطاق الحالي إلى Authorized Domains في لوحة Firebase.';
  }
  if (code === 'auth/network-request-failed') {
    return 'تعذر الاتصال بخوادم Google أو Firebase. يرجى التحقق من اتصال الإنترنت.';
  }
  if (code === 'auth/web-storage-unsupported') {
    return 'المتصفح الحالي يقيّد التخزين اللازم للنوافذ المنبثقة. جرّب فتح التطبيق عبر المتصفح الأساسي أو استخدام البريد وكلمة المرور.';
  }

  return 'تعذر إتمام الدخول بواسطة Google. يمكنك المحاولة مجدداً أو استخدام خيار إعادة التوجيه المباشر.';
}
