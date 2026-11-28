'use client';

export function isStandalonePWA(): boolean {
  if (typeof window === 'undefined') return false;

  const hasMatchMedia = typeof window.matchMedia === 'function';
  const matchesDisplayMode =
    hasMatchMedia &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: fullscreen)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      window.matchMedia('(display-mode: window-controls-overlay)').matches);

  const nav = window.navigator as Navigator & { standalone?: boolean };
  const iosStandalone = nav.standalone === true;

  const androidReferrer =
    typeof document !== 'undefined' &&
    document.referrer.startsWith('android-app://');

  return Boolean(matchesDisplayMode || iosStandalone || androidReferrer);
}

export function isIOSDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  const hasMSStream = Boolean(
    (window as Window & { MSStream?: unknown }).MSStream
  );
  if (hasMSStream) return false;

  const classicIOS = /iPad|iPhone|iPod/.test(ua);
  const ipadOS =
    window.navigator.platform === 'MacIntel' &&
    (window.navigator.maxTouchPoints || 0) > 1;

  return classicIOS || ipadOS;
}

export function isAndroidDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return /Android/i.test(window.navigator.userAgent || '');
}

export function isSafariBrowser(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  return (
    /Safari/i.test(ua) &&
    !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|EdgA|OPiOS|OPR|Android/i.test(ua)
  );
}

export function isInAppOrRestrictedWebView(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  return /FBAN|FBAV|Instagram|Line\/|MicroMessenger|; wv\)/i.test(ua);
}

export function shouldPreferRedirectAuth(): boolean {
  if (typeof window === 'undefined') return false;
  const standalone = isStandalonePWA();
  if (isIOSDevice() && standalone) {
    return true;
  }
  if (isInAppOrRestrictedWebView()) {
    return true;
  }
  if (
    standalone &&
    process.env.NEXT_PUBLIC_FIREBASE_USE_SAME_ORIGIN_AUTH === 'true'
  ) {
    return true;
  }
  return false;
}

export function buildClientCookieString(
  name: string,
  value: string,
  maxAgeSeconds: number
): string {
  const isSecure =
    typeof window !== 'undefined' && window.location?.protocol === 'https:';
  return `${name}=${value}; path=/; max-age=${maxAgeSeconds}; SameSite=Lax${
    isSecure ? '; Secure' : ''
  }`;
}
