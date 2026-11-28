'use client';

import React, { useState, useSyncExternalStore } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Send,
  Smartphone,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/store/use-app-store';
import { useI18n } from '@/lib/i18n';
import {
  disableNotifications,
  getNotificationSupportState,
  NotificationSupportInfo,
  requestNotificationPermissionAndSubscribe,
  showAppNotification,
} from '@/lib/pwa-notifications';
import { cn } from '@/lib/utils';

type Listener = () => void;
const notificationListeners = new Set<Listener>();
let cachedSupportSnapshot: NotificationSupportInfo | null = null;
let domListenersAttached = false;

function refreshNotificationSupportSnapshot() {
  if (typeof window === 'undefined') {
    cachedSupportSnapshot = null;
  } else {
    cachedSupportSnapshot = getNotificationSupportState();
  }
  for (const listener of notificationListeners) {
    listener();
  }
}

function subscribeNotificationSupport(listener: Listener) {
  notificationListeners.add(listener);

  if (typeof window !== 'undefined' && !domListenersAttached) {
    const onRefresh = () => refreshNotificationSupportSnapshot();
    window.addEventListener('focus', onRefresh);
    document.addEventListener('visibilitychange', onRefresh);
    domListenersAttached = true;
  }

  return () => {
    notificationListeners.delete(listener);
  };
}

function getNotificationSupportSnapshot(): NotificationSupportInfo | null {
  if (typeof window === 'undefined') return null;
  if (!cachedSupportSnapshot) {
    cachedSupportSnapshot = getNotificationSupportState();
  }
  return cachedSupportSnapshot;
}

export function NotificationPermissionControl({
  variant = 'card',
  className,
}: {
  variant?: 'compact' | 'card';
  className?: string;
}) {
  const user = useAppStore((s) => s.user);
  const { pick } = useI18n();
  const support = useSyncExternalStore(
    subscribeNotificationSupport,
    getNotificationSupportSnapshot,
    () => null
  );
  const [busy, setBusy] = useState(false);

  if (!support) {
    return null;
  }

  const handleEnable = async () => {
    setBusy(true);
    try {
      const result = await requestNotificationPermissionAndSubscribe(user?.id);
      refreshNotificationSupportSnapshot();

      if (result.ok) {
        toast.success(
          result.mode === 'fcm'
            ? pick(
                'تم تفعيل الإشعارات الفورية وربط الجهاز بنجاح.',
                'Push notifications enabled and device registered.'
              )
            : pick(
                'تم تفعيل إشعارات التطبيق بنجاح.',
                'App notifications enabled successfully.'
              )
        );
        return;
      }

      if (result.reason === 'requires-standalone-ios') {
        toast.info(
          pick(
            'على أجهزة iPhone وiPad، ثبّت التطبيق على الشاشة الرئيسية أولاً لتفعيل الإشعارات.',
            'On iPhone & iPad, add the app to your Home Screen first to enable notifications.'
          )
        );
      } else if (result.reason === 'denied') {
        toast.info(
          pick(
            'الإشعارات محظورة من إعدادات المتصفح. يمكنك السماح بها من إعدادات الموقع.',
            'Notifications are blocked in your browser settings. Allow them in site settings.'
          )
        );
      } else if (result.reason === 'unsupported') {
        toast.info(
          pick(
            'المتصفح الحالي لا يدعم إشعارات الويب.',
            'Web notifications are not supported in this browser.'
          )
        );
      } else {
        toast.info(
          pick(
            'لم يتم منح إذن الإشعارات حالياً.',
            'Notification permission was not granted.'
          )
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    setBusy(true);
    try {
      await disableNotifications(user?.id);
      refreshNotificationSupportSnapshot();
      toast.success(
        pick(
          'تم إيقاف استقبال الإشعارات على هذا الجهاز.',
          'Notifications paused on this device.'
        )
      );
    } finally {
      setBusy(false);
    }
  };

  const handleTest = async () => {
    const shown = await showAppNotification({
      title: pick('SEFT Lab — تنبيه تجريبي', 'SEFT Lab — Test Alert'),
      body: pick(
        'إشعارات المختبرات ولوحة المتابعة تعمل بنجاح على جهازك.',
        'Lab and dashboard notifications are working properly on your device.'
      ),
      url: user?.role === 'admin' ? '/admin/notifications' : '/student',
      tag: 'seftlab-test-notification',
    });

    if (shown) {
      toast.success(
        pick(
          'تم إرسال إشعار تجريبي إلى نظام الجهاز.',
          'Test notification dispatched to your device.'
        )
      );
    } else {
      toast.info(
        pick(
          'تأكد من السماح بإذن الإشعارات في المتصفح لعرض التنبيه التجريبي.',
          'Make sure notification permission is allowed in your browser.'
        )
      );
    }
  };

  if (variant === 'compact') {
    if (!support.supported) {
      return (
        <div
          className={cn(
            'rounded-[10px] border border-[#E3E8F0] bg-[#FAFBFC] px-3 py-2 text-[11px] text-[#526077] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#94A3B8]',
            className
          )}
        >
          {pick(
            'متصفحك الحالي لا يدعم إشعارات النظام الفورية.',
            'Your current browser does not support push notifications.'
          )}
        </div>
      );
    }

    if (support.requiresStandaloneIOS) {
      return (
        <div
          className={cn(
            'flex items-center gap-2 rounded-[10px] border border-[#2F6BFF]/25 bg-[#2F6BFF]/[0.06] px-3 py-2 text-[11px] text-[#0A1630] dark:border-[#2F6BFF]/35 dark:bg-[#2F6BFF]/10 dark:text-[#CBD5E1]',
            className
          )}
        >
          <Smartphone className="h-3.5 w-3.5 shrink-0 stroke-[1.75] text-[#2F6BFF]" />
          <span>
            {pick(
              'أضف التطبيق للشاشة الرئيسية على iOS لتفعيل الإشعارات.',
              'Add to Home Screen on iOS to enable notifications.'
            )}
          </span>
        </div>
      );
    }

    if (support.permission === 'denied') {
      return (
        <div
          className={cn(
            'flex items-center gap-2 rounded-[10px] border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300',
            className
          )}
        >
          <BellOff className="h-3.5 w-3.5 shrink-0 stroke-[1.75]" />
          <span>
            {pick(
              'إذن الإشعارات محظور من المتصفح (يمكن تغييره من إعدادات الموقع).',
              'Notifications blocked in browser site settings.'
            )}
          </span>
        </div>
      );
    }

    if (support.permission === 'granted' && support.enabled) {
      return (
        <div
          className={cn(
            'flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-emerald-200/80 bg-emerald-50/60 px-3 py-2 text-[11px] dark:border-emerald-900/40 dark:bg-emerald-950/25',
            className
          )}
        >
          <span className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 stroke-[1.75]" />
            <span>
              {support.hasVapidKey
                ? pick('إشعارات FCM مفعّلة', 'FCM Push Enabled')
                : pick('الإشعارات الفورية مفعّلة', 'Notifications Enabled')}
            </span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleTest}
              className="font-semibold text-[#2F6BFF] hover:underline"
            >
              {pick('تجربة', 'Test')}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleDisable}
              className="text-[#526077] hover:text-red-600 dark:text-[#94A3B8]"
            >
              {pick('إيقاف', 'Disable')}
            </button>
          </div>
        </div>
      );
    }

    return (
      <div
        className={cn(
          'flex items-center justify-between gap-2 rounded-[10px] border border-[#E3E8F0] bg-[#FAFBFC] px-3 py-2 text-[11px] dark:border-[#1E325C] dark:bg-[#070D1F]',
          className
        )}
      >
        <span className="text-[#526077] dark:text-[#94A3B8]">
          {pick(
            'فعّل تنبيهات الواجبات والشهادات',
            'Enable assignment & badge alerts'
          )}
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={handleEnable}
          className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-[8px] bg-[#2F6BFF] px-2.5 text-[11px] font-semibold text-white hover:bg-[#1E56E8]"
        >
          <BellRing className="h-3 w-3 stroke-[1.75]" />
          <span>
            {busy ? pick('جارٍ...', 'Enabling...') : pick('تفعيل', 'Enable')}
          </span>
        </button>
      </div>
    );
  }

  // Card variant
  return (
    <div
      className={cn(
        'rounded-[16px] border border-[#E3E8F0] bg-white p-5 dark:border-[#1E325C] dark:bg-[#0F1E3E]',
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#2F6BFF]/10 text-[#2F6BFF]">
          <Bell className="h-5 w-5 stroke-[1.5]" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#0A1630] dark:text-[#FAFBFC]">
              {pick(
                'إشعارات التطبيق والتنبيهات الفورية',
                'App & Push Notifications'
              )}
            </h3>
            {support.permission === 'granted' && support.enabled && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5 stroke-[1.75]" />
                <span>
                  {support.hasVapidKey
                    ? pick('FCM Push جاهز', 'FCM Push Ready')
                    : pick('مُفعّل محلياً', 'Local Active')}
                </span>
              </span>
            )}
          </div>

          {!support.supported ? (
            <p className="mt-1.5 text-xs leading-relaxed text-[#526077] dark:text-[#94A3B8]">
              {pick(
                'المتصفح الحالي لا يدعم واجهة إشعارات الويب (Web Notifications / Service Worker). لن تتأثر باقي خصائص المنصة.',
                'Your browser does not support Web Notifications / Service Workers. All other platform features work normally.'
              )}
            </p>
          ) : support.requiresStandaloneIOS ? (
            <p className="mt-1.5 text-xs leading-relaxed text-[#526077] dark:text-[#94A3B8]">
              {pick(
                'على أجهزة iPhone وiPad (Safari)، يجب أولاً تثبيت التطبيق عبر «إضافة إلى الشاشة الرئيسية» ثم فتحه من الأيقونة لتفعيل الإشعارات.',
                'On iPhone and iPad (Safari), install the app via "Add to Home Screen" first, then open it from the icon to enable notifications.'
              )}
            </p>
          ) : support.permission === 'denied' ? (
            <p className="mt-1.5 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
              {pick(
                'تم رفض إذن الإشعارات سابقاً في إعدادات المتصفح. لتفعيلها لاحقاً افتح أيقونة القفل/الإعدادات بجانب رابط الموقع واسمح بالإشعارات لـ SEFT Lab.',
                'Notification permission was previously blocked. Open your browser site settings next to the address bar and allow notifications for SEFT Lab.'
              )}
            </p>
          ) : support.permission === 'granted' && support.enabled ? (
            <div className="mt-2 space-y-3">
              <p className="text-xs leading-relaxed text-[#526077] dark:text-[#94A3B8]">
                {support.hasVapidKey
                  ? pick(
                      'جهازك مسجل لاستقبال إشعارات الواجبات ودعوات الشركات الفورية حتى عند إغلاق التطبيق.',
                      'Your device is registered to receive instant alerts for assignments and employer invitations even when closed.'
                    )
                  : pick(
                      'إشعارات التطبيق الفورية مفعّلة عبر مشغّل الخدمة (Service Worker)، ويمكنك تجربة تنبيه محلي الآن.',
                      'Local Service Worker notifications are active. You can send a test alert below.'
                    )}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleTest}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] bg-[#2F6BFF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E56E8]"
                >
                  <Send className="h-3.5 w-3.5 stroke-[1.75]" />
                  <span>{pick('تجربة إشعار', 'Send Test')}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDisable}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[#E3E8F0] px-3.5 py-2 text-xs font-medium text-[#526077] hover:border-red-300 hover:text-red-600 dark:border-[#1E325C] dark:text-[#94A3B8]"
                >
                  <BellOff className="h-3.5 w-3.5 stroke-[1.5]" />
                  <span>{pick('إيقاف الإشعارات', 'Disable Alerts')}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-2 space-y-3">
              <p className="text-xs leading-relaxed text-[#526077] dark:text-[#94A3B8]">
                {pick(
                  'استقبل تنبيهات فورية عند تصحيح الواجبات العملية، إصدار الشهادات، أو وصول دعوات من أصحاب العمل.',
                  'Get instant alerts for auto-graded assignments, certificates, and employer messages.'
                )}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={handleEnable}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-[#2F6BFF] px-4 py-2 text-xs font-semibold text-white transition-transform hover:bg-[#1E56E8] active:scale-[0.98]"
              >
                <BellRing className="h-4 w-4 stroke-[1.75]" />
                <span>
                  {busy
                    ? pick('جارٍ التفعيل...', 'Enabling...')
                    : pick('تفعيل الإشعارات', 'Enable Notifications')}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
