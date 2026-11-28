import type { PrecacheEntry, RuntimeCaching, SerwistGlobalConfig } from 'serwist';
import {
  CacheFirst,
  ExpirationPlugin,
  NetworkOnly,
  Serwist,
  StaleWhileRevalidate,
} from 'serwist';

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const BYPASS_PREFIXES = [
  '/api/',
  '/__/auth',
  '/__/firebase',
  '/login',
  '/register',
  '/student',
  '/teacher',
  '/company',
  '/admin',
];

const runtimeCaching: RuntimeCaching[] = [
  {
    matcher: ({ url, sameOrigin }) => {
      if (!sameOrigin) {
        return (
          url.hostname !== 'fonts.googleapis.com' &&
          url.hostname !== 'fonts.gstatic.com'
        );
      }
      return (
        url.pathname === '/sw.js' ||
        url.pathname === '/manifest.webmanifest' ||
        url.pathname === '/unauthorized' ||
        BYPASS_PREFIXES.some(
          (prefix) =>
            url.pathname === prefix || url.pathname.startsWith(prefix)
        )
      );
    },
    handler: new NetworkOnly(),
  },
  {
    matcher: ({ url }) =>
      url.hostname === 'fonts.googleapis.com' ||
      url.hostname === 'fonts.gstatic.com',
    handler: new StaleWhileRevalidate({
      cacheName: 'seftlab-fonts-v3',
      plugins: [
        new ExpirationPlugin({
          maxEntries: 8,
          maxAgeSeconds: 60 * 60 * 24 * 365,
        }),
      ],
    }),
  },
  {
    matcher: ({ url, sameOrigin }) =>
      sameOrigin && url.pathname.startsWith('/_next/static/'),
    handler: new CacheFirst({
      cacheName: 'seftlab-static-v3',
      plugins: [
        new ExpirationPlugin({
          maxEntries: 64,
          maxAgeSeconds: 60 * 60 * 24 * 30,
        }),
      ],
    }),
  },
  {
    matcher: ({ url, sameOrigin }) =>
      sameOrigin &&
      /\.(?:png|jpg|jpeg|webp|svg|ico|woff2|woff)$/i.test(url.pathname),
    handler: new StaleWhileRevalidate({
      cacheName: 'seftlab-assets-v3',
      plugins: [
        new ExpirationPlugin({
          maxEntries: 64,
          maxAgeSeconds: 60 * 60 * 24 * 30,
        }),
      ],
    }),
  },
];

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching,
  fallbacks: {
    entries: [
      {
        url: '/~offline',
        matcher({ request }) {
          return request.destination === 'document';
        },
      },
    ],
  },
});

function sanitizeTargetUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return '/student';
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed, self.location.origin);
    if (parsed.origin === self.location.origin) {
      return `${parsed.pathname}${parsed.search}${parsed.hash}` || '/student';
    }
  } catch {
    // ignore malformed URL
  }
  return '/student';
}

self.addEventListener('push', (event) => {
  let parsed: Record<string, unknown> = {};
  if (event.data) {
    try {
      const jsonVal = event.data.json();
      if (jsonVal && typeof jsonVal === 'object') {
        parsed = jsonVal as Record<string, unknown>;
      }
    } catch {
      parsed = { body: event.data.text() };
    }
  }

  const notificationObj =
    parsed.notification && typeof parsed.notification === 'object'
      ? (parsed.notification as Record<string, unknown>)
      : {};
  const dataObj =
    parsed.data && typeof parsed.data === 'object'
      ? (parsed.data as Record<string, unknown>)
      : {};
  const fcmOptions =
    parsed.fcmOptions && typeof parsed.fcmOptions === 'object'
      ? (parsed.fcmOptions as Record<string, unknown>)
      : {};

  const title = String(
    notificationObj.title || parsed.title || dataObj.title || 'SEFT Lab'
  );
  const body = String(
    notificationObj.body ||
      parsed.body ||
      dataObj.body ||
      'لديك إشعار جديد داخل المختبرات العملية.'
  );
  const icon = String(
    notificationObj.icon || parsed.icon || dataObj.icon || '/pwa-192x192.png'
  );
  const targetUrl = sanitizeTargetUrl(
    fcmOptions.link || parsed.url || dataObj.url || dataObj.link
  );

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon,
      badge: '/favicon-64.png',
      dir: 'rtl',
      lang: 'ar',
      tag: String(parsed.tag || dataObj.tag || 'seftlab-notification'),
      data: { url: targetUrl },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = new URL(
    sanitizeTargetUrl(event.notification?.data?.url),
    self.location.origin
  ).href;

  event.waitUntil(
    (async () => {
      const clientsList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of clientsList) {
        const clientUrl = new URL(client.url);
        if (clientUrl.origin === self.location.origin && 'focus' in client) {
          await client.focus();
          if ('navigate' in client) {
            await client.navigate(targetUrl).catch(() => {});
          }
          return;
        }
      }
      await self.clients.openWindow(targetUrl);
    })()
  );
});

serwist.addEventListeners();
