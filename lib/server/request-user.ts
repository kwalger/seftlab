import type { NextRequest } from 'next/server';
import { getEffectiveUserRole, isSuperAdminEmail } from '@/lib/auth-constants';
import { verifySignedSessionToken } from '@/lib/session';
import { extractSlugFromEmail } from '@/lib/student-profile';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  username: string;
  role: string;
  isAdmin: boolean;
}

/** المستخدم من كوكي الجلسة الموقّعة (بدون أي ثقة بالمتصفح). */
export async function getSessionUser(request: NextRequest): Promise<SessionUser | null> {
  const token = request.cookies.get('seftlab_session')?.value;
  if (!token) return null;
  const v = await verifySignedSessionToken<{ id?: string; email?: string; name?: string; username?: string; role?: string }>(token);
  if (!v || !v.id) return null;
  const email = (v.email || '').trim().toLowerCase();
  const isSuper = isSuperAdminEmail(email);
  const role = isSuper ? 'admin' : getEffectiveUserRole({ email, role: v.role });
  const username = v.username || extractSlugFromEmail(email, v.id);
  return {
    id: v.id,
    email,
    name: (typeof v.name === 'string' && v.name.trim()) || username,
    username,
    role,
    isAdmin: role === 'admin',
  };
}
