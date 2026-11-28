'use client';

import { useCallback } from 'react';
import { AppLocale, useAppStore } from '@/store/use-app-store';
import { useStudentDashboardStore } from '@/store/use-student-dashboard-store';

export type Locale = AppLocale;

export function syncLocaleEverywhere(nextLocale: Locale): void {
  useAppStore.getState().setLocale(nextLocale);
  try {
    useStudentDashboardStore.getState().updatePrivacy({
      preferredLanguage: nextLocale,
    });
  } catch {
    // ignore optional student store sync error
  }
}

export function useI18n() {
  const locale = useAppStore((s) => s.locale);
  const setAppLocale = useAppStore((s) => s.setLocale);
  const toggleAppLocale = useAppStore((s) => s.toggleLocale);

  const isEn = locale === 'en';
  const isAr = locale === 'ar';
  const dir: 'ltr' | 'rtl' = isEn ? 'ltr' : 'rtl';

  const setLocale = useCallback(
    (next: Locale) => {
      setAppLocale(next);
      try {
        useStudentDashboardStore.getState().updatePrivacy({
          preferredLanguage: next,
        });
      } catch {
        // ignore optional sync error
      }
    },
    [setAppLocale]
  );

  const toggleLocale = useCallback(() => {
    const next: Locale = locale === 'ar' ? 'en' : 'ar';
    toggleAppLocale();
    try {
      useStudentDashboardStore.getState().updatePrivacy({
        preferredLanguage: next,
      });
    } catch {
      // ignore optional sync error
    }
  }, [locale, toggleAppLocale]);

  const pick = useCallback(
    <T,>(ar: T, en: T): T => (locale === 'en' ? en : ar),
    [locale]
  );

  return {
    locale,
    isEn,
    isAr,
    dir,
    setLocale,
    toggleLocale,
    pick,
  };
}
