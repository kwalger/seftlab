'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  registerAppServiceWorker,
  subscribeForegroundFcmMessages,
} from '@/lib/pwa-notifications';

export function PWARuntimeManager() {
  const router = useRouter();

  useEffect(() => {
    registerAppServiceWorker().catch(() => {});

    let unsubscribe = () => {};
    let cancelled = false;

    subscribeForegroundFcmMessages(({ title, body, url }) => {
      if (cancelled) return;
      toast.info(title, {
        description: body,
        action: url
          ? {
              label: 'عرض',
              onClick: () => {
                if (url.startsWith('/')) {
                  router.push(url);
                }
              },
            }
          : undefined,
      });
    })
      .then((unsub) => {
        if (cancelled) {
          unsub();
        } else {
          unsubscribe = unsub;
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [router]);

  return null;
}
