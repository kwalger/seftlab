'use client';

import { useCallback, useEffect, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { toast } from 'sonner';
import { auth } from '@/lib/firebase';
import { isSuperAdminEmail } from '@/lib/auth-constants';
import {
  consumePendingAuthRedirect,
  getSafePostLoginPath,
  getSharedRedirectResult,
  isRecentExplicitLogout,
  peekPendingAuthRedirect,
  PendingAuthRedirect,
  setClientRoleCookies,
  syncServerSessionWithFirebaseUser,
} from '@/lib/auth-client';
import { ensureFirestoreUserDocument } from '@/lib/client-user-sync';
import { useAppStore } from '@/store/use-app-store';
import { UserRole, UserSession } from '@/types';

const EXT_HYDRATION_ATTRS = ['bis_skin_checked', 'bis_register', 'bis_size', 'bis_id'] as const;
const EXT_HYDRATION_SELECTOR = '[bis_skin_checked],[bis_register],[bis_size],[bis_id]';

function stripExtensionHydrationAttrs() {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const win = window as Window & { __seftlabCleanExtAttrs?: () => void };
  if (typeof win.__seftlabCleanExtAttrs === 'function') {
    win.__seftlabCleanExtAttrs();
    return;
  }
  const cleanNode = (el: Element) => {
    for (const attr of EXT_HYDRATION_ATTRS) {
      if (el.hasAttribute(attr)) {
        el.removeAttribute(attr);
      }
    }
    const attrs = el.attributes;
    for (let i = attrs.length - 1; i >= 0; i--) {
      const name = attrs[i]?.name;
      if (name && name.startsWith('__processed_')) {
        el.removeAttribute(name);
      }
    }
  };
  cleanNode(document.documentElement);
  const hits = document.documentElement.querySelectorAll(EXT_HYDRATION_SELECTOR);
  for (const el of hits) {
    cleanNode(el);
  }
}

if (typeof document !== 'undefined') {
  stripExtensionHydrationAttrs();
}

function readRoleCookie(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  return document.cookie.match(/(?:^|;\s*)seftlab_role=([^;]+)/)?.[1];
}

export function FirebaseAuthSync() {
  const pathname = usePathname();
  const router = useRouter();
  const { loginUser, hasHydrated } = useAppStore();
  const reconciledRef = useRef(false);
  const redirectCheckedRef = useRef(false);
  const redirectNavigatedRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      (
        window as Window & { __seftlabStopExtGuard?: () => void }
      ).__seftlabStopExtGuard?.();
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const hydrateAndSyncFirebaseUser = useCallback(
    async (
      fbUser: FirebaseUser,
      pending?: PendingAuthRedirect | null
    ): Promise<UserRole> => {
      const userEmail = fbUser.email?.toLowerCase().trim() || '';
      const isSuper = isSuperAdminEmail(userEmail);

      if (isSuper) {
        setClientRoleCookies('admin', userEmail);
      }

      const resolved = await ensureFirestoreUserDocument({
        uid: fbUser.uid,
        email: userEmail,
        displayName: pending?.name?.trim() || fbUser.displayName,
        photoURL: fbUser.photoURL,
        role: isSuper ? 'admin' : pending?.role,
        organizationOrUniversity: pending?.organizationOrUniversity,
        createdAt: fbUser.metadata?.creationTime || undefined,
      });

      const resolvedRole: UserRole = isSuper ? 'admin' : resolved.role;
      const finalEmail = resolved.email || userEmail;

      const syncResult = await syncServerSessionWithFirebaseUser(fbUser, {
        name: resolved.displayName,
        role: resolvedRole,
        photoURL: resolved.photoURL || undefined,
        organizationOrUniversity: resolved.organizationOrUniversity,
      });

      const authoritativeRole: UserRole = isSuper
        ? 'admin'
        : syncResult.ok && syncResult.role
        ? syncResult.role
        : resolvedRole;

      setClientRoleCookies(authoritativeRole, finalEmail);

      const session: UserSession = {
        id: fbUser.uid,
        name: resolved.displayName,
        username: syncResult.username || resolved.slug,
        email: finalEmail,
        role: authoritativeRole,
        organizationOrUniversity: resolved.organizationOrUniversity,
        approvalStatus: 'approved',
        avatarUrl: resolved.photoURL || undefined,
        photoURL: resolved.photoURL || undefined,
      };

      loginUser(session);
      return authoritativeRole;
    },
    [loginUser]
  );

  // Global redirect handler for PWA standalone flows that land on `/` or non-auth routes
  useEffect(() => {
    if (redirectCheckedRef.current) return;
    redirectCheckedRef.current = true;

    if (
      typeof window !== 'undefined' &&
      (window.location.pathname === '/login' ||
        window.location.pathname === '/register')
    ) {
      return;
    }

    getSharedRedirectResult()
      .then(async (result) => {
        if (!result?.user || isRecentExplicitLogout()) return;
        const pending = consumePendingAuthRedirect();
        const finalRole = await hydrateAndSyncFirebaseUser(result.user, pending);
        if (!redirectNavigatedRef.current) {
          redirectNavigatedRef.current = true;
          toast.success(`مرحباً بك، ${result.user.displayName || 'في SEFT Lab'}`);
          router.replace(getSafePostLoginPath(finalRole, pending?.returnTo));
        }
      })
      .catch((err) => {
        console.warn('[FirebaseAuthSync] Redirect recovery warning:', err);
      });
  }, [hydrateAndSyncFirebaseUser, router]);

  useEffect(() => {
    if (!hasHydrated) return;
    if (pathname === '/login' || pathname === '/register') {
      return;
    }

    const currentUser = useAppStore.getState().user;
    const cookieRole = readRoleCookie();
    const roleMismatch = Boolean(cookieRole && currentUser?.role !== cookieRole);

    if (reconciledRef.current && !roleMismatch) {
      return;
    }

    let cancelled = false;
    reconciledRef.current = true;

    fetch('/api/auth/me', {
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data) => {
        if (cancelled || !data) return;

        if (!data.authenticated || !data.user) {
          if (auth.currentUser && !isRecentExplicitLogout()) {
            const pending = consumePendingAuthRedirect();
            await hydrateAndSyncFirebaseUser(auth.currentUser, pending);
          }
          return;
        }

        const serverUser = data.user as UserSession;
        const latestUser = useAppStore.getState().user;
        const sameEmail = Boolean(
          latestUser?.email &&
            serverUser.email &&
            latestUser.email.toLowerCase() === serverUser.email.toLowerCase()
        );

        if (
          !latestUser ||
          latestUser.role !== serverUser.role ||
          (serverUser.email &&
            latestUser.email?.toLowerCase() !== serverUser.email.toLowerCase())
        ) {
          loginUser({
            ...serverUser,
            avatarUrl: sameEmail ? latestUser?.avatarUrl : undefined,
            photoURL: sameEmail ? latestUser?.photoURL : undefined,
          });
        }

        setClientRoleCookies(serverUser.role, serverUser.email);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [hasHydrated, pathname, loginUser, hydrateAndSyncFirebaseUser]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser || isRecentExplicitLogout()) {
        return;
      }

      if (
        typeof window !== 'undefined' &&
        (window.location.pathname === '/login' ||
          window.location.pathname === '/register')
      ) {
        return;
      }

      const pending = peekPendingAuthRedirect();
      const consumedPending = pending ? consumePendingAuthRedirect() : null;
      const finalRole = await hydrateAndSyncFirebaseUser(
        fbUser,
        consumedPending
      );

      if (consumedPending && !redirectNavigatedRef.current) {
        redirectNavigatedRef.current = true;
        router.replace(
          getSafePostLoginPath(finalRole, consumedPending.returnTo)
        );
      }
    });

    return () => unsubscribe();
  }, [hydrateAndSyncFirebaseUser, router]);

  // Refresh session cookies when standalone PWA resumes from background
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (!auth.currentUser || isRecentExplicitLogout()) return;
      if (!readRoleCookie()) {
        hydrateAndSyncFirebaseUser(auth.currentUser).catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [hydrateAndSyncFirebaseUser]);

  return null;
}
