'use client';

import { isIOSDevice, isStandalonePWA } from '@/lib/pwa-utils';

export type NotificationPermissionState = NotificationPermission | 'unsupported';

export interface NotificationSupportInfo {
  supported: boolean;
  supportsPushManager: boolean;
  requiresStandaloneIOS: boolean;
  hasVapidKey: boolean;
  permission: NotificationPermissionState;
  enabled: boolean;
}

export interface EnableNotificationsResult {
  ok: boolean;
  permission: NotificationPermissionState;
  fcmToken?: string | null;
  mode?: 'fcm' | 'local-sw';
  reason?: 'unsupported' | 'requires-standalone-ios' | 'denied' | 'dismissed';
}

export interface ForegroundNotificationPayload {
  title: string;
  body: string;
  url?: string;
}

const NOTIF_ENABLED_KEY = 'seftlab_notifications_enabled_v1';
const FCM_TOKEN_KEY = 'seftlab_fcm_token_v1';

let swRegisterPromise: Promise<ServiceWorkerRegistration | null> | null = null;

function readEnabledPreference(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(NOTIF_ENABLED_KEY) === '1';
  } catch {
    return false;
  }
}

function writeEnabledPreference(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (enabled) {
      window.localStorage.setItem(NOTIF_ENABLED_KEY, '1');
    } else {
      window.localStorage.removeItem(NOTIF_ENABLED_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export async function registerAppServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  if (!swRegisterPromise) {
    swRegisterPromise = navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((registration) => {
        registration.update().catch(() => {});
        return registration;
      })
      .catch((err) => {
        console.warn('[PWA] Service Worker registration skipped:', err);
        return null;
      });
  }
  return swRegisterPromise;
}

export function getNotificationSupportState(): NotificationSupportInfo {
  if (typeof window === 'undefined') {
    return {
      supported: false,
      supportsPushManager: false,
      requiresStandaloneIOS: false,
      hasVapidKey: false,
      permission: 'unsupported',
      enabled: false,
    };
  }

  const supportsNotification = 'Notification' in window;
  const supportsServiceWorker = 'serviceWorker' in navigator;
  const supportsPushManager = 'PushManager' in window;
  const requiresStandaloneIOS = isIOSDevice() && !isStandalonePWA();
  const hasVapidKey = Boolean(
    (process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || '').trim()
  );
  const permission: NotificationPermissionState = supportsNotification
    ? Notification.permission
    : 'unsupported';
  const storedEnabled = readEnabledPreference();

  return {
    supported: supportsNotification && supportsServiceWorker,
    supportsPushManager,
    requiresStandaloneIOS,
    hasVapidKey,
    permission,
    enabled:
      permission === 'granted' && (storedEnabled || !requiresStandaloneIOS),
  };
}

export async function requestNotificationPermissionAndSubscribe(
  userId?: string
): Promise<EnableNotificationsResult> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, permission: 'unsupported', reason: 'unsupported' };
  }

  if (isIOSDevice() && !isStandalonePWA()) {
    return {
      ok: false,
      permission: Notification.permission,
      reason: 'requires-standalone-ios',
    };
  }

  if (Notification.permission === 'denied') {
    writeEnabledPreference(false);
    return { ok: false, permission: 'denied', reason: 'denied' };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission !== 'granted') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    writeEnabledPreference(false);
    return {
      ok: false,
      permission,
      reason: permission === 'denied' ? 'denied' : 'dismissed',
    };
  }

  writeEnabledPreference(true);
  const registration = await registerAppServiceWorker();
  const vapidKey = (process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || '').trim();

  if (vapidKey && 'PushManager' in window) {
    try {
      const [{ isSupported, getMessaging, getToken }, { app, db }, { doc, setDoc, arrayUnion }] =
        await Promise.all([
          import('firebase/messaging'),
          import('@/lib/firebase'),
          import('firebase/firestore'),
        ]);

      if (await isSupported()) {
        const messaging = getMessaging(app);
        const token = await getToken(messaging, {
          vapidKey,
          serviceWorkerRegistration: registration || undefined,
        });

        if (token) {
          try {
            window.localStorage.setItem(FCM_TOKEN_KEY, token);
          } catch {
            // ignore storage error
          }

          if (userId) {
            try {
              await setDoc(
                doc(db, 'users', userId),
                {
                  fcmTokens: arrayUnion(token),
                  notificationsEnabled: true,
                  notificationUpdatedAt: new Date().toISOString(),
                },
                { merge: true }
              );
            } catch {
              // ignore Firestore rule errors so local notification flow remains intact
            }
          }

          return {
            ok: true,
            permission: 'granted',
            fcmToken: token,
            mode: 'fcm',
          };
        }
      }
    } catch (err) {
      console.warn('[PWA Notifications] FCM subscription fallback to local SW:', err);
    }
  } else if (userId) {
    try {
      const [{ db }, { doc, setDoc }] = await Promise.all([
        import('@/lib/firebase'),
        import('firebase/firestore'),
      ]);
      await setDoc(
        doc(db, 'users', userId),
        {
          notificationsEnabled: true,
          notificationUpdatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch {
      // ignore Firestore rule errors
    }
  }

  return {
    ok: true,
    permission: 'granted',
    fcmToken: null,
    mode: 'local-sw',
  };
}

export async function disableNotifications(userId?: string): Promise<void> {
  writeEnabledPreference(false);

  if (typeof window !== 'undefined') {
    let hasToken = false;
    try {
      hasToken = Boolean(window.localStorage.getItem(FCM_TOKEN_KEY));
      window.localStorage.removeItem(FCM_TOKEN_KEY);
    } catch {
      // ignore storage errors
    }

    if (hasToken) {
      try {
        const [{ isSupported, getMessaging, deleteToken }, { app }] =
          await Promise.all([
            import('firebase/messaging'),
            import('@/lib/firebase'),
          ]);
        if (await isSupported()) {
          await deleteToken(getMessaging(app)).catch(() => {});
        }
      } catch {
        // ignore FCM token deletion errors
      }
    }
  }

  if (userId) {
    try {
      const [{ db }, { doc, setDoc }] = await Promise.all([
        import('@/lib/firebase'),
        import('firebase/firestore'),
      ]);
      await setDoc(
        doc(db, 'users', userId),
        {
          notificationsEnabled: false,
          notificationUpdatedAt: new Date().toISOString(),
        },
        { merge: true }
      );
    } catch {
      // ignore Firestore rule errors
    }
  }
}

export async function showAppNotification({
  title,
  body,
  url = '/student',
  tag = 'seftlab-local',
}: {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}): Promise<boolean> {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const registration =
        (await navigator.serviceWorker.getRegistration('/')) ||
        (await registerAppServiceWorker());
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/favicon-64.png',
          dir: 'rtl',
          lang: 'ar',
          tag,
          data: { url },
        });
        return true;
      }
    }

    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      dir: 'rtl',
      lang: 'ar',
      tag,
    });
    return true;
  } catch {
    return false;
  }
}

export async function subscribeForegroundFcmMessages(
  onMessageCallback: (payload: ForegroundNotificationPayload) => void
): Promise<() => void> {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return () => {};
  }

  const vapidKey = (process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || '').trim();
  if (!vapidKey) {
    return () => {};
  }

  try {
    const [{ isSupported, getMessaging, onMessage }, { app }] = await Promise.all([
      import('firebase/messaging'),
      import('@/lib/firebase'),
    ]);

    if (!(await isSupported())) {
      return () => {};
    }

    const messaging = getMessaging(app);
    return onMessage(messaging, (payload) => {
      const title =
        payload.notification?.title || payload.data?.title || 'SEFT Lab';
      const body =
        payload.notification?.body ||
        payload.data?.body ||
        'لديك تحديث جديد داخل المنصة.';
      const url = payload.fcmOptions?.link || payload.data?.url || undefined;
      onMessageCallback({ title, body, url });
    });
  } catch {
    return () => {};
  }
}
