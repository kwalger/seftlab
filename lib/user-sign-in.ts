'use client';

import type { User as FirebaseUser } from 'firebase/auth';
import {
  syncServerSessionWithFirebaseUser,
  type SyncServerSessionResult,
} from '@/lib/auth-client';
import { ensureFirestoreUserDocument } from '@/lib/client-user-sync';
import type { ResolvedUserProfile } from '@/lib/student-profile';
import type { UserRole } from '@/types';

/**
 * تثبيت ملف المستخدم بفايرستور وجلسة السيرفر عند الدخول أو التسجيل.
 *
 * السيرفر أول: هو اللي بيكتب `users/{uid}` بمفتاح الإدارة بطلب واحد سريع، فحتى
 * على نت ضعيف ما بيضل حساب دخول بدون ملف. القراءة/الكتابة من المتصفح (اللي
 * ممكن تستنى لـ 12 ثانية وتفشل) صارت احتياط بس إذا السيرفر ما قدر يكتب.
 */
export async function syncProfileAndSession(
  fbUser: FirebaseUser,
  input: {
    displayName?: string | null;
    photoURL?: string | null;
    role?: UserRole;
    organizationOrUniversity?: string;
  }
): Promise<{ syncRes: SyncServerSessionResult; resolved: ResolvedUserProfile }> {
  const email = (fbUser.email || '').trim().toLowerCase();
  const displayName = input.displayName?.trim() || fbUser.displayName || '';
  const photoURL = input.photoURL || fbUser.photoURL || '';

  const first = await syncServerSessionWithFirebaseUser(fbUser, {
    name: displayName || undefined,
    role: input.role,
    photoURL: photoURL || undefined,
    organizationOrUniversity: input.organizationOrUniversity || undefined,
  });

  if (first.ok && first.syncedToFirestore && first.profile) {
    const slug = first.username || '';
    return {
      syncRes: first,
      resolved: {
        uid: fbUser.uid,
        email: first.profile.email || email,
        displayName: first.profile.displayName || displayName,
        slug,
        username: slug,
        profileUrl: `/students/${slug}`,
        role: first.role || 'student',
        status: 'نشط',
        organizationOrUniversity: first.profile.organizationOrUniversity,
        photoURL: first.profile.photoURL || photoURL,
        createdAt: fbUser.metadata?.creationTime || '',
      },
    };
  }

  // احتياط: السيرفر ما كتب الملف، فبنكتبه من المتصفح
  const resolved = await ensureFirestoreUserDocument({
    uid: fbUser.uid,
    email,
    displayName: displayName || null,
    photoURL: photoURL || null,
    role: input.role,
    organizationOrUniversity: input.organizationOrUniversity,
    createdAt: fbUser.metadata?.creationTime || undefined,
  });

  // الجلسة الأولى انعملت بدور مطلوب بس؛ بنعيدها بالدور المحفوظ فعلياً
  if (first.ok && resolved.role !== (first.role || 'student')) {
    const second = await syncServerSessionWithFirebaseUser(fbUser, {
      name: resolved.displayName,
      role: resolved.role,
      photoURL: resolved.photoURL || undefined,
      organizationOrUniversity: resolved.organizationOrUniversity,
    });
    return { syncRes: second, resolved };
  }
  return { syncRes: first, resolved };
}
