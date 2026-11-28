'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  Download,
  Share,
  PlusSquare,
  CheckCircle2,
  X,
  Compass,
  MoreVertical,
} from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/lib/i18n';
import { usePWAInstall } from '@/hooks/use-pwa-install';
import { BottomSheet } from '@/components/ui/bottom-sheet';
import { cn } from '@/lib/utils';

export function PWAInstallButton({
  variant = 'menu',
  className,
  onAfterAction,
}: {
  variant?: 'menu' | 'footer' | 'compact' | 'navbar' | 'card';
  className?: string;
  onAfterAction?: () => void;
}) {
  const { isInstalled, isIOS, canPromptInstall, triggerInstall } =
    usePWAInstall();
  const { pick } = useI18n();
  const [guideOpen, setGuideOpen] = useState(false);

  const handleClick = async () => {
    const outcome = await triggerInstall();
    if (outcome === 'ios') {
      setGuideOpen(true);
      return;
    }
    if (outcome === 'unavailable') {
      setGuideOpen(true);
      if (!isIOS) {
        toast.info(
          pick(
            'يمكنك تثبيت تطبيق SEFT Lab من أيقونة التثبيت في شريط العنوان أو قائمة المتصفح.',
            'You can install SEFT Lab from your browser address bar icon or browser menu.'
          )
        );
      }
      return;
    }
    onAfterAction?.();
  };

  if (variant === 'card') {
    return (
      <>
        <div
          className={cn(
            'rounded-[16px] border border-[#E3E8F0] bg-white p-5 dark:border-[#1E325C] dark:bg-[#0F1E3E]',
            className
          )}
        >
          <div className="flex items-start gap-3.5">
            <Image
              src="/pwa-192x192.png"
              alt="SEFT Lab"
              width={48}
              height={48}
              className="h-12 w-12 shrink-0 rounded-[12px] border border-[#E3E8F0]/70 object-cover dark:border-[#1E325C]"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
                  {pick('تطبيق SEFT Lab على جهازك (PWA)', 'SEFT Lab App (PWA)')}
                </h3>
                {isInstalled && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5 stroke-[1.75]" />
                    <span>{pick('مُثبّت', 'Installed')}</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#526077] dark:text-[#94A3B8]">
                {isInstalled
                  ? pick(
                      'التطبيق مثبّت وتعمل الآن بوضع التطبيق المستقل مع حفظ تلقائي للمختبرات.',
                      'Installed in standalone app mode with automatic lab progress saving.'
                    )
                  : pick(
                      'ثبّت SEFT Lab على شاشة هاتفك أو حاسوبك لفتح المختبرات بملء الشاشة وبسرعة التطبيق الأصلي.',
                      'Install SEFT Lab on your phone or desktop to launch labs full-screen like a native app.'
                    )}
              </p>

              {!isInstalled && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleClick}
                    className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-[10px] bg-[#2F6BFF] px-4 py-2 text-xs font-semibold text-white transition-transform hover:bg-[#1E56E8] active:scale-[0.98]"
                  >
                    <Download className="h-4 w-4 shrink-0 stroke-[1.75]" />
                    <span>
                      {canPromptInstall
                        ? pick('تثبيت التطبيق الآن', 'Install App Now')
                        : isIOS
                        ? pick('خطوات الإضافة على iPhone / iPad', 'iOS Install Steps')
                        : pick('تثبيت تطبيق SEFT Lab', 'Install SEFT Lab App')}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <InstallGuideSheet
          open={guideOpen}
          onOpenChange={setGuideOpen}
          isIOS={isIOS}
        />
      </>
    );
  }

  if (isInstalled) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          'flex items-center justify-center gap-2 font-medium transition-transform active:scale-[0.97] cursor-pointer select-none',
          variant === 'menu' &&
            'min-h-[44px] w-full rounded-[10px] border border-[#2F6BFF]/30 bg-[#2F6BFF]/10 px-4 py-2.5 text-xs text-[#2F6BFF] hover:bg-[#2F6BFF]/15',
          variant === 'footer' &&
            'min-h-[44px] rounded-[10px] border border-[#1E325C] bg-[#0A1630] px-4 py-2 text-xs text-[#FAFBFC] hover:border-[#2F6BFF]',
          variant === 'compact' &&
            'min-h-[40px] rounded-[10px] border border-[#E3E8F0] bg-white px-3 py-2 text-xs text-[#0A1630] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#FAFBFC]',
          variant === 'navbar' &&
            'h-9 shrink-0 whitespace-nowrap rounded-full border border-[#2F6BFF]/30 bg-[#2F6BFF]/10 px-3 text-xs font-semibold text-[#2F6BFF] transition-colors hover:bg-[#2F6BFF]/15 dark:border-[#2F6BFF]/40 dark:bg-[#2F6BFF]/15 dark:text-[#8BB2FF]',
          className
        )}
      >
        <Download className="h-4 w-4 shrink-0 stroke-[1.75]" />
        <span>
          {variant === 'navbar'
            ? pick('تثبيت التطبيق', 'Install App')
            : pick('تثبيت تطبيق SEFT Lab', 'Install SEFT Lab App')}
        </span>
      </button>

      <InstallGuideSheet
        open={guideOpen}
        onOpenChange={setGuideOpen}
        isIOS={isIOS}
      />
    </>
  );
}

const BANNER_HIDDEN_PATHS = ['/login', '/register', '/~offline'];

export function SmartPWAInstallBanner() {
  const pathname = usePathname();
  const { pick } = useI18n();
  const {
    isInstalled,
    canPromptInstall,
    isIOS,
    hasEngaged,
    isBannerDismissed,
    dismissBanner,
    triggerInstall,
  } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  const isHiddenRoute =
    pathname.startsWith('/admin') ||
    BANNER_HIDDEN_PATHS.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`)
    );

  if (isInstalled || isBannerDismissed || !hasEngaged || isHiddenRoute) {
    return null;
  }

  if (!canPromptInstall && !isIOS) {
    return null;
  }

  const handleInstall = async () => {
    const outcome = await triggerInstall();
    if (outcome === 'ios' || outcome === 'unavailable') {
      setGuideOpen(true);
    }
  };

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md px-3 lg:bottom-6">
        <div className="pointer-events-auto flex items-center gap-3 rounded-[16px] border border-[#E3E8F0] bg-white/95 p-3 shadow-lg backdrop-blur-md dark:border-[#1E325C] dark:bg-[#0A1630]/95">
          <Image
            src="/pwa-192x192.png"
            alt="SEFT Lab"
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 rounded-[10px] border border-[#E3E8F0]/70 object-cover dark:border-[#1E325C]"
          />
          <div className="min-w-0 flex-1 text-start">
            <p className="truncate text-xs font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
              {pick('ثبّت تطبيق SEFT Lab', 'Install SEFT Lab App')}
            </p>
            <p className="truncate text-[11px] text-[#526077] dark:text-[#94A3B8]">
              {isIOS
                ? pick(
                    'أضف التطبيق إلى الشاشة الرئيسية في Safari بملء الشاشة',
                    'Add to Home Screen in Safari for a full-screen experience'
                  )
                : pick(
                    'وصول مباشر للمختبرات وبلا شريط متصفح',
                    'Instant access to labs without browser chrome'
                  )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleInstall}
            className="min-h-[40px] shrink-0 rounded-[10px] bg-[#2F6BFF] px-3.5 text-xs font-medium text-white active:scale-[0.97]"
          >
            {canPromptInstall
              ? pick('ثبّت الآن', 'Install')
              : pick('طريقة التثبيت', 'How to Install')}
          </button>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label={pick('إخفاء إشعار التثبيت', 'Dismiss install banner')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-[#526077] hover:bg-[#F1F4F9] dark:text-[#94A3B8] dark:hover:bg-[#070D1F]"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>
      </div>

      <InstallGuideSheet
        open={guideOpen}
        onOpenChange={(v) => {
          setGuideOpen(v);
          if (!v) dismissBanner();
        }}
        isIOS={isIOS}
      />
    </>
  );
}

function InstallGuideSheet({
  open,
  onOpenChange,
  isIOS,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isIOS: boolean;
}) {
  const { pick } = useI18n();

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      title={pick(
        'تثبيت SEFT Lab كتطبيق مستقل',
        'Install SEFT Lab as an App'
      )}
      description={pick(
        'احصل على تجربة تطبيق كامل وبملء الشاشة على جهازك',
        'Enjoy a full-screen, standalone experience on your device'
      )}
    >
      <div className="space-y-3 text-xs text-[#0A1630] dark:text-[#FAFBFC]">
        <div className="flex items-center gap-3 rounded-[12px] border border-[#E3E8F0] bg-[#F8FAFC] p-3 dark:border-[#1E325C] dark:bg-[#070D1F]">
          <Image
            src="/pwa-192x192.png"
            alt="SEFT Lab"
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 rounded-[10px] object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#0A1630] dark:text-[#FAFBFC]">
              {pick('SEFT Lab - المختبرات العملية', 'SEFT Lab - Practical Labs')}
            </p>
            <p className="text-[11px] text-[#526077] dark:text-[#94A3B8]">
              {pick(
                'يعمل بوضع التطبيق المستقل (Standalone) مع حفظ الجلسة والتقدم',
                'Runs in standalone mode with preserved session and progress'
              )}
            </p>
          </div>
        </div>

        {isIOS ? (
          <>
            <div className="flex items-center gap-3 rounded-[12px] border border-[#E3E8F0] bg-[#FAFBFC] p-3.5 dark:border-[#1E325C] dark:bg-[#070D1F]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#2F6BFF]/10 font-tabular font-semibold text-[#2F6BFF]">
                1
              </span>
              <p className="flex-1 font-medium">
                {pick(
                  'تأكد من فتح المنصة عبر متصفح Safari الرسمي على iPhone أو iPad.',
                  'Open SEFT Lab in Safari on your iPhone or iPad.'
                )}
              </p>
              <Compass className="h-4 w-4 shrink-0 stroke-[1.5] text-[#2F6BFF]" />
            </div>

            <div className="flex items-center gap-3 rounded-[12px] border border-[#E3E8F0] bg-[#FAFBFC] p-3.5 dark:border-[#1E325C] dark:bg-[#070D1F]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#2F6BFF]/10 font-tabular font-semibold text-[#2F6BFF]">
                2
              </span>
              <p className="flex-1 font-medium">
                {pick(
                  'اضغط على زر المشاركة (Share) أسفل أو أعلى شريط Safari.',
                  'Tap the Share icon in the Safari toolbar.'
                )}
              </p>
              <Share className="h-4 w-4 shrink-0 stroke-[1.5] text-[#2F6BFF]" />
            </div>

            <div className="flex items-center gap-3 rounded-[12px] border border-[#E3E8F0] bg-[#FAFBFC] p-3.5 dark:border-[#1E325C] dark:bg-[#070D1F]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#2F6BFF]/10 font-tabular font-semibold text-[#2F6BFF]">
                3
              </span>
              <p className="flex-1 font-medium">
                {pick(
                  'اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen) ثم اضغط إضافة.',
                  'Select "Add to Home Screen" and tap Add.'
                )}
              </p>
              <PlusSquare className="h-4 w-4 shrink-0 stroke-[1.5] text-[#2F6BFF]" />
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-3 rounded-[12px] border border-[#E3E8F0] bg-[#FAFBFC] p-3.5 dark:border-[#1E325C] dark:bg-[#070D1F]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#2F6BFF]/10 font-tabular font-semibold text-[#2F6BFF]">
                1
              </span>
              <p className="flex-1 font-medium">
                {pick(
                  'على الكمبيوتر (Chrome / Edge): اضغط أيقونة التثبيت في شريط العنوان، أو افتح قائمة المتصفح (⋮) على الهاتف.',
                  'On desktop (Chrome/Edge): click the install icon in the address bar, or open the browser menu (⋮) on mobile.'
                )}
              </p>
              <MoreVertical className="h-4 w-4 shrink-0 stroke-[1.5] text-[#2F6BFF]" />
            </div>

            <div className="flex items-center gap-3 rounded-[12px] border border-[#E3E8F0] bg-[#FAFBFC] p-3.5 dark:border-[#1E325C] dark:bg-[#070D1F]">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-[#2F6BFF]/10 font-tabular font-semibold text-[#2F6BFF]">
                2
              </span>
              <p className="flex-1 font-medium">
                {pick(
                  'اختر «تثبيت التطبيق» (Install App) أو «إضافة إلى الشاشة الرئيسية» لتشغيله كبرنامج مستقل.',
                  'Choose "Install App" or "Add to Home Screen" to launch SEFT Lab standalone.'
                )}
              </p>
              <Download className="h-4 w-4 shrink-0 stroke-[1.5] text-[#2F6BFF]" />
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="mt-2 flex min-h-[46px] w-full items-center justify-center rounded-[10px] bg-[#0A1630] text-sm font-medium text-white dark:bg-[#2F6BFF]"
        >
          {pick('حسناً، فهمت', 'Got it')}
        </button>
      </div>
    </BottomSheet>
  );
}
