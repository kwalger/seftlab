'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import {
  isAndroidDevice,
  isIOSDevice,
  isSafariBrowser,
  isStandalonePWA,
} from '@/lib/pwa-utils';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

const DISMISS_UNTIL_KEY = 'seftlab_pwa_banner_dismissed_until_v2';
const DISMISS_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;
const noopSubscribe = () => () => {};

type PwaStoreListener = () => void;

const pwaStoreListeners = new Set<PwaStoreListener>();
let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let sharedInstalledDuringSession = false;
let sharedDismissedSession = false;
let windowListenersAttached = false;
let subscriberCount = 0;

function notifyPwaStoreListeners() {
  for (const listener of pwaStoreListeners) {
    listener();
  }
}

function getStandaloneSnapshot(): boolean {
  return isStandalonePWA();
}

function getIOSSnapshot(): boolean {
  return isIOSDevice();
}

function getAndroidSnapshot(): boolean {
  return isAndroidDevice();
}

function getSafariSnapshot(): boolean {
  return isSafariBrowser();
}

function getDismissedSnapshot(): boolean {
  if (typeof window === 'undefined') return true;
  if (sharedDismissedSession) return true;
  try {
    const raw = window.localStorage.getItem(DISMISS_UNTIL_KEY);
    if (!raw) return false;
    const until = Number(raw);
    if (!Number.isFinite(until)) {
      window.localStorage.removeItem(DISMISS_UNTIL_KEY);
      return false;
    }
    if (Date.now() < until) {
      return true;
    }
    window.localStorage.removeItem(DISMISS_UNTIL_KEY);
    return false;
  } catch {
    return false;
  }
}

function getDeferredPromptSnapshot(): BeforeInstallPromptEvent | null {
  return sharedDeferredPrompt;
}

function getInstalledDuringSessionSnapshot(): boolean {
  return sharedInstalledDuringSession;
}

function handleSharedBeforeInstallPrompt(e: Event) {
  if (typeof window === 'undefined' || isStandalonePWA()) {
    return;
  }
  e.preventDefault();
  sharedDeferredPrompt = e as BeforeInstallPromptEvent;
  notifyPwaStoreListeners();
}

function handleSharedAppInstalled() {
  sharedInstalledDuringSession = true;
  sharedDeferredPrompt = null;
  notifyPwaStoreListeners();
}

function subscribeStandalone(callback: () => void) {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const hasMatchMedia = typeof window.matchMedia === 'function';
  const mq = hasMatchMedia
    ? window.matchMedia('(display-mode: standalone)')
    : null;
  const onChange = () => callback();
  if (mq && typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', onChange);
  }
  window.addEventListener('appinstalled', onChange);
  return () => {
    if (mq && typeof mq.removeEventListener === 'function') {
      mq.removeEventListener('change', onChange);
    }
    window.removeEventListener('appinstalled', onChange);
  };
}

function subscribePwaStore(listener: PwaStoreListener) {
  pwaStoreListeners.add(listener);
  subscriberCount += 1;

  if (typeof window !== 'undefined' && !windowListenersAttached) {
    window.addEventListener(
      'beforeinstallprompt',
      handleSharedBeforeInstallPrompt
    );
    window.addEventListener('appinstalled', handleSharedAppInstalled);
    windowListenersAttached = true;
  }

  return () => {
    pwaStoreListeners.delete(listener);
    subscriberCount = Math.max(0, subscriberCount - 1);
    if (
      subscriberCount === 0 &&
      typeof window !== 'undefined' &&
      windowListenersAttached
    ) {
      window.removeEventListener(
        'beforeinstallprompt',
        handleSharedBeforeInstallPrompt
      );
      window.removeEventListener('appinstalled', handleSharedAppInstalled);
      windowListenersAttached = false;
    }
  };
}

function subscribeOnline(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getOnlineSnapshot(): boolean {
  return typeof window === 'undefined' ? true : window.navigator.onLine;
}

export function usePWAInstall() {
  const [hasEngaged, setHasEngaged] = useState(false);

  const deferredPrompt = useSyncExternalStore(
    subscribePwaStore,
    getDeferredPromptSnapshot,
    () => null
  );
  const installedDuringSession = useSyncExternalStore(
    subscribePwaStore,
    getInstalledDuringSessionSnapshot,
    () => false
  );
  const isStandalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    () => false
  );
  const isIOS = useSyncExternalStore(noopSubscribe, getIOSSnapshot, () => false);
  const isAndroid = useSyncExternalStore(
    noopSubscribe,
    getAndroidSnapshot,
    () => false
  );
  const isSafari = useSyncExternalStore(
    noopSubscribe,
    getSafariSnapshot,
    () => false
  );
  const isBannerDismissed = useSyncExternalStore(
    subscribePwaStore,
    getDismissedSnapshot,
    () => true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleEngagement = () => {
      setHasEngaged(true);
    };

    const timer = window.setTimeout(() => setHasEngaged(true), 3000);

    window.addEventListener('scroll', handleEngagement, {
      once: true,
      passive: true,
    });
    window.addEventListener('pointerdown', handleEngagement, {
      once: true,
      passive: true,
    });

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', handleEngagement);
      window.removeEventListener('pointerdown', handleEngagement);
    };
  }, []);

  const dismissBanner = useCallback(() => {
    sharedDismissedSession = true;
    try {
      window.localStorage.setItem(
        DISMISS_UNTIL_KEY,
        String(Date.now() + DISMISS_COOLDOWN_MS)
      );
    } catch {
      // ignore storage errors
    }
    notifyPwaStoreListeners();
  }, []);

  const triggerInstall = async (): Promise<
    'prompted' | 'ios' | 'unavailable'
  > => {
    const promptEvent = sharedDeferredPrompt ?? deferredPrompt;
    if (promptEvent) {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        sharedInstalledDuringSession = true;
        sharedDeferredPrompt = null;
      }
      dismissBanner();
      return 'prompted';
    }
    if (isIOS) {
      return 'ios';
    }
    return 'unavailable';
  };

  return {
    canPromptInstall: Boolean(deferredPrompt),
    isInstalled: isStandalone || installedDuringSession,
    isStandalone,
    isIOS,
    isAndroid,
    isSafari,
    hasEngaged,
    isBannerDismissed,
    dismissBanner,
    triggerInstall,
  };
}

export function useOnlineStatus() {
  return useSyncExternalStore(subscribeOnline, getOnlineSnapshot, () => true);
}
