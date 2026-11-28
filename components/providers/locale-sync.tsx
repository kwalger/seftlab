'use client';

import React, { useEffect } from 'react';
import { Globe } from 'lucide-react';
import { Toaster } from 'sonner';
import { useI18n } from '@/lib/i18n';
import { applyDocumentLocale } from '@/store/use-app-store';
import { cn } from '@/lib/utils';

export function LocaleSyncToaster() {
  const { locale, dir } = useI18n();

  useEffect(() => {
    applyDocumentLocale(locale);
  }, [locale]);

  return (
    <Toaster
      position="top-center"
      dir={dir}
      toastOptions={{
        className:
          'mt-[env(safe-area-inset-top)] rounded-[12px] border border-[#E3E8F0] bg-white text-[#0A1630] font-sans text-sm font-medium shadow-lg dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#FAFBFC]',
      }}
    />
  );
}

export function LanguageToggleButton({
  variant = 'pill',
  className,
}: {
  variant?: 'pill' | 'menu';
  className?: string;
}) {
  const { locale, isEn, toggleLocale } = useI18n();

  if (variant === 'menu') {
    return (
      <button
        type="button"
        onClick={toggleLocale}
        aria-label={isEn ? 'التبديل إلى العربية' : 'Switch to English'}
        className={cn(
          'flex min-h-[44px] w-full items-center justify-between rounded-[10px] border border-[#E3E8F0] bg-white px-3 py-2 text-xs font-medium text-[#0A1630] transition-colors hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]',
          className
        )}
      >
        <span className="flex items-center gap-2">
          <Globe className="h-4 w-4 shrink-0 stroke-[1.5] text-[#2F6BFF]" />
          <span>{isEn ? 'Language' : 'اللغة'}</span>
        </span>
        <span className="font-tabular rounded-full bg-[#2F6BFF]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#2F6BFF]">
          {locale === 'ar' ? 'العربية · EN' : 'English · عربي'}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleLocale}
      data-testid="language-toggle-btn"
      aria-label={isEn ? 'التبديل إلى العربية' : 'Switch to English'}
      title={isEn ? 'التبديل إلى العربية' : 'Switch to English'}
      className={cn(
        'inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#E3E8F0] bg-white px-2.5 text-xs font-bold text-[#0A1630] transition-colors hover:border-[#2F6BFF] active:scale-[0.97] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#FAFBFC]',
        className
      )}
    >
      <Globe className="h-3.5 w-3.5 shrink-0 stroke-[1.75] text-[#2F6BFF]" />
      <span className="font-tabular leading-none">
        {locale === 'ar' ? 'EN' : 'عربي'}
      </span>
    </button>
  );
}
