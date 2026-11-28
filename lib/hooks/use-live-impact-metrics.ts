'use client';

import { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, getCountFromServer, getDocs } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useTeacherStore } from '@/store/use-teacher-store';
import { PublicImpactMetrics } from '@/lib/voluntary-impact-data';

function isUserActiveStatus(rawStatus: unknown): boolean {
  if (typeof rawStatus !== 'string' || !rawStatus.trim()) return true;
  const s = rawStatus.toLowerCase().trim();
  if (
    s === 'suspended' ||
    s === 'blocked' ||
    s === 'معلّق' ||
    s === 'معلق' ||
    s === 'موقوف' ||
    s === 'pending' ||
    s === 'بانتظار الموافقة' ||
    s === 'قيد المراجعة'
  ) {
    return false;
  }
  return true;
}

export function useLiveImpactMetrics(
  initialMetrics: PublicImpactMetrics
): PublicImpactMetrics {
  const { assignments } = useTeacherStore();
  const [clientLiveOverlay, setClientLiveOverlay] = useState<{
    registeredUsersCount: number | null;
    activeUsersCount: number | null;
    labSubmissionsCount: number | null;
    snapshotIso: string;
  } | null>(null);

  const publishedAssignmentsCount = assignments.filter(
    (a) => a.status === 'منشور'
  ).length;

  useEffect(() => {
    if (initialMetrics.sourceStatus === 'live') {
      return;
    }

    let isMounted = true;
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser || !isMounted) {
        return;
      }

      void (async () => {
        try {
          const [usersSnapRes, usersCountRes, subsCountRes] =
            await Promise.allSettled([
              getDocs(collection(db, 'users')),
              getCountFromServer(collection(db, 'users')),
              getCountFromServer(collection(db, 'accounting_lab_submissions')),
            ]);

          if (!isMounted) return;

          let registeredUsersCount: number | null = null;
          let activeUsersCount: number | null = null;
          let labSubmissionsCount: number | null = null;

          if (usersSnapRes.status === 'fulfilled') {
            const docs = usersSnapRes.value.docs;
            registeredUsersCount = docs.length;
            activeUsersCount = docs.filter((d) =>
              isUserActiveStatus(d.data()?.status)
            ).length;
          }

          if (usersCountRes.status === 'fulfilled') {
            const countVal = usersCountRes.value.data().count;
            registeredUsersCount = Math.max(
              registeredUsersCount ?? 0,
              countVal
            );
            if (activeUsersCount === null) {
              activeUsersCount = countVal;
            }
          }

          if (subsCountRes.status === 'fulfilled') {
            labSubmissionsCount = subsCountRes.value.data().count;
          }

          if (registeredUsersCount !== null || labSubmissionsCount !== null) {
            setClientLiveOverlay({
              registeredUsersCount,
              activeUsersCount,
              labSubmissionsCount,
              snapshotIso: new Date().toISOString(),
            });
          }
        } catch {
          // Silently retain initial server fallback when client lacks read privileges
        }
      })();
    });

    return () => {
      isMounted = false;
      unsub();
    };
  }, [initialMetrics.sourceStatus]);

  return {
    ...initialMetrics,
    publishedPracticalAssignmentsCount:
      publishedAssignmentsCount > 0
        ? publishedAssignmentsCount
        : initialMetrics.publishedPracticalAssignmentsCount,
    ...(clientLiveOverlay
      ? {
          sourceStatus: 'live' as const,
          registeredUsersCount:
            clientLiveOverlay.registeredUsersCount ??
            initialMetrics.registeredUsersCount,
          activeUsersCount:
            clientLiveOverlay.activeUsersCount ??
            initialMetrics.activeUsersCount,
          labSubmissionsCount:
            clientLiveOverlay.labSubmissionsCount ??
            initialMetrics.labSubmissionsCount,
          snapshotIso: clientLiveOverlay.snapshotIso,
        }
      : {}),
  };
}
