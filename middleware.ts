import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@/types';
import {
  createSignedSessionToken,
  verifySignedSessionToken,
} from '@/lib/session';
import { isSuperAdminEmail } from '@/lib/auth-constants';

const VALID_ROLES: UserRole[] = ['student', 'teacher', 'company', 'admin'];

function getRequiredRoleForPath(pathname: string): UserRole | null {
  if (pathname === '/student' || pathname.startsWith('/student/')) {
    return 'student';
  }
  if (pathname === '/teacher' || pathname.startsWith('/teacher/')) {
    return 'teacher';
  }
  if (pathname === '/company' || pathname.startsWith('/company/')) {
    return 'company';
  }
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return 'admin';
  }
  return null;
}

/**
 * لما التحقق المحلي يفشل والكوكي موجود: بنسأل /api/auth/me على نفس السيرفر.
 * على كلاودفلير الـ middleware أحياناً ما بيقرأ SESSION_SECRET مثل باقي الـ API،
 * فالكوكي السليم كان ينرفض وينرجع الطالب لصفحة الدخول.
 * التحقق نفسه (توقيع HMAC) بيصير بالـ API، فالأمان ما بيتغيّر.
 */
async function verifySessionViaApi(
  request: NextRequest
): Promise<{ role: UserRole; email?: string } | null> {
  try {
    const res = await fetch(new URL('/api/auth/me', request.url), {
      headers: { cookie: request.headers.get('cookie') ?? '' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      authenticated?: boolean;
      user?: { role?: string; email?: string } | null;
    };
    const role = data?.user?.role as UserRole | undefined;
    if (data?.authenticated && role && VALID_ROLES.includes(role)) {
      return { role, email: data.user?.email?.toLowerCase().trim() };
    }
  } catch (err) {
    console.warn('[middleware] session fallback failed:', err);
  }
  return null;
}

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const requiredRole = getRequiredRoleForPath(pathname);

  if (!requiredRole) {
    return NextResponse.next();
  }

  const isDev = process.env.NODE_ENV === 'development';
  const isProd = process.env.NODE_ENV === 'production';

  // Dev-only explicit role preview switch (?role=...)
  if (isDev) {
    const forcedRole = searchParams.get('role') as UserRole | null;
    if (forcedRole && VALID_ROLES.includes(forcedRole)) {
      const cleanUrl = request.nextUrl.clone();
      cleanUrl.searchParams.delete('role');
      const devToken = await createSignedSessionToken({
        id: `dev-${forcedRole}`,
        role: forcedRole,
        email:
          forcedRole === 'admin'
            ? 'admin@seftlab.com'
            : `dev-${forcedRole}@seftlab.local`,
      });
      const response = NextResponse.redirect(cleanUrl);
      response.cookies.set('seftlab_session', devToken, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
      response.cookies.set('seftlab_role', forcedRole, {
        httpOnly: false,
        secure: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
      return response;
    }
  }

  const sessionCookie = request.cookies.get('seftlab_session')?.value;
  const seftlabRoleCookie = request.cookies.get('seftlab_role')?.value;
  const tadreebakRoleCookie = request.cookies.get('tadreebak_role')?.value;
  const roleCookie = (seftlabRoleCookie || tadreebakRoleCookie) as
    | UserRole
    | undefined;

  // Verify cryptographic HMAC-SHA256 session token (never trust unsigned cookies or query params)
  let sessionRole: UserRole | undefined;
  let sessionEmail: string | undefined;
  let hasValidSession = false;

  if (sessionCookie) {
    try {
      const verified = await verifySignedSessionToken<{
        id?: string;
        role?: string;
        email?: string;
      }>(sessionCookie);
      if (verified) {
        sessionEmail =
          typeof verified.email === 'string'
            ? verified.email.toLowerCase().trim()
            : undefined;
        if (isSuperAdminEmail(sessionEmail)) {
          sessionRole = 'admin';
          hasValidSession = true;
        } else if (
          typeof verified.role === 'string' &&
          VALID_ROLES.includes(verified.role as UserRole)
        ) {
          sessionRole = verified.role as UserRole;
          hasValidSession = true;
        }
      }
    } catch {
      hasValidSession = false;
    }
  }

  if (!hasValidSession && sessionCookie) {
    const viaApi = await verifySessionViaApi(request);
    if (viaApi) {
      sessionEmail = viaApi.email;
      sessionRole = isSuperAdminEmail(sessionEmail) ? 'admin' : viaApi.role;
      hasValidSession = true;
    } else {
      console.warn('[middleware] session cookie present but not valid');
    }
  }

  // Handle unauthenticated requests
  if (!hasValidSession) {
    if (isProd) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('from', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Development-only fallback behavior
    if (requiredRole === 'admin') {
      const unauthorizedUrl = new URL('/unauthorized', request.url);
      unauthorizedUrl.searchParams.set('required', 'admin');
      unauthorizedUrl.searchParams.set('from', pathname);
      return NextResponse.redirect(unauthorizedUrl);
    }

    if (roleCookie === requiredRole) {
      return NextResponse.next();
    }

    if (roleCookie && VALID_ROLES.includes(roleCookie)) {
      const unauthorizedUrl = new URL('/unauthorized', request.url);
      unauthorizedUrl.searchParams.set('required', requiredRole);
      unauthorizedUrl.searchParams.set('from', pathname);
      return NextResponse.redirect(unauthorizedUrl);
    }

    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const isSuperAdmin = isSuperAdminEmail(sessionEmail);
  const effectiveRole: UserRole = isSuperAdmin
    ? 'admin'
    : (sessionRole as UserRole);

  // Admin / Super Admin users have access to all dashboards
  if (effectiveRole === 'admin') {
    const response = NextResponse.next();
    if (seftlabRoleCookie !== 'admin' || tadreebakRoleCookie !== 'admin') {
      response.cookies.set('seftlab_role', 'admin', {
        httpOnly: false,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
      response.cookies.set('tadreebak_role', 'admin', {
        httpOnly: false,
        secure: isProd,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 7,
      });
    }
    return response;
  }

  // Cross-role protection based strictly on the cryptographically verified session role
  if (effectiveRole !== requiredRole) {
    const unauthorizedUrl = new URL('/unauthorized', request.url);
    unauthorizedUrl.searchParams.set('required', requiredRole);
    unauthorizedUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(unauthorizedUrl);
  }

  const response = NextResponse.next();
  if (roleCookie !== effectiveRole) {
    response.cookies.set('seftlab_role', effectiveRole, {
      httpOnly: false,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  return response;
}

export const config = {
  matcher: [
    '/student/:path*',
    '/teacher/:path*',
    '/company/:path*',
    '/admin/:path*',
  ],
};
