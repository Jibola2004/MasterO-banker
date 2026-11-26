import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

function getHomeRouteForRole(role: string | null): string {
  if (role === 'Superuser' || role === 'Admin') return '/admin';
  if (role === 'HOD') return '/hod';
  if (role === 'Teacher') return '/questions';
  return '/pending-approval';
}

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          supabaseResponse = NextResponse.next({
            request: { headers: request.headers },
          });
          supabaseResponse.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: '', ...options });
          supabaseResponse = NextResponse.next({
            request: { headers: request.headers },
          });
          supabaseResponse.cookies.set({ name, value: '', ...options });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  const isAuthPage =
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/forgot-password');

  const isVerifyOtpPage = pathname.startsWith('/verify-otp');

  const isPasswordResetPage =
    pathname.startsWith('/reset-password') ||
    pathname.startsWith('/update-password');

  const isPublicRoute = pathname === '/' || isAuthPage || isVerifyOtpPage;

  // 1. Block unauthenticated access to all non-public routes
  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  // 2. Enforce role-based routing for authenticated users
  if (user && pathname !== '/') {
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('roles(name)')
      .eq('user_id', user.id)
      .maybeSingle();

    const rolesField = roleData?.roles as unknown as
      | { name?: string }
      | { name?: string }[]
      | null
      | undefined;

    const roleName = Array.isArray(rolesField)
      ? rolesField[0]?.name
      : rolesField?.name;

    const effectiveRole = roleName || 'Unassigned';
    const defaultHome = getHomeRouteForRole(effectiveRole);

    // Redirect logged-in users away from auth pages to their dashboard
    if (isAuthPage) {
      const url = request.nextUrl.clone();
      url.pathname = defaultHome;
      return NextResponse.redirect(url);
    }

    // Lock Unassigned users strictly inside /pending-approval (except during OTP / password reset)
    if (
      effectiveRole === 'Unassigned' &&
      !pathname.startsWith('/pending-approval') &&
      !isPasswordResetPage &&
      !isVerifyOtpPage
    ) {
      const url = request.nextUrl.clone();
      url.pathname = '/pending-approval';
      return NextResponse.redirect(url);
    }

    // Prevent approved users from getting stuck on /pending-approval
    if (effectiveRole !== 'Unassigned' && pathname.startsWith('/pending-approval')) {
      const url = request.nextUrl.clone();
      url.pathname = defaultHome;
      return NextResponse.redirect(url);
    }

    // Protect /admin/* from non-Admin/Superuser roles
    if (
      pathname.startsWith('/admin') &&
      effectiveRole !== 'Admin' &&
      effectiveRole !== 'Superuser'
    ) {
      const url = request.nextUrl.clone();
      url.pathname = defaultHome;
      return NextResponse.redirect(url);
    }

    // Protect /hod/* from roles below HOD
    if (
      pathname.startsWith('/hod') &&
      effectiveRole !== 'HOD' &&
      effectiveRole !== 'Admin' &&
      effectiveRole !== 'Superuser'
    ) {
      const url = request.nextUrl.clone();
      url.pathname = defaultHome;
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};