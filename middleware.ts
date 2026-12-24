import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

function injectTokenFromHeader(request: NextRequest): void {
  const token = request.headers.get('x-sb-token');
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!token || !projectUrl) return;
  const projectRef = projectUrl.match(/^https:\/\/([^.]+)\./)?.[1];
  if (!projectRef) return;
  const hasAuthCookie = request.cookies.getAll().some(cookie => cookie.name.includes('auth-token'));
  if (!hasAuthCookie) request.cookies.set(`sb-${projectRef}-auth-token`, token);
}

const ADMIN_ROUTE_PREFIXES = [
  '/overview-dashboard',
  '/orders-management',
  '/admin/',
];

const ROLE_PERMISSIONS: Record<string, string[]> = {
  super_admin: ['/overview-dashboard', '/orders-management', '/admin/'],
  admin: ['/overview-dashboard', '/orders-management', '/admin/'],
  sales_staff: ['/overview-dashboard', '/orders-management', '/admin/pos'],
  orders_specialist: ['/overview-dashboard', '/orders-management'],
  inventory_manager: ['/overview-dashboard', '/admin/products', '/admin/inventory'],
  marketing_manager: ['/overview-dashboard', '/admin/marketing', '/admin/blog'],
  customer_support: ['/overview-dashboard', '/orders-management', '/admin/customers'],
};

function isAdminRoute(pathname: string): boolean {
  return pathname === '/admin' || ADMIN_ROUTE_PREFIXES.some(prefix =>
    prefix === '/admin/' ? pathname.startsWith(prefix) : pathname === prefix || pathname.startsWith(prefix + '/')
  );
}

function hasRoleAccess(role: string, pathname: string): boolean {
  if (role === 'super_admin' || role === 'admin') return true;
  const allowedRoutes = ROLE_PERMISSIONS[role] || [];
  return allowedRoutes.some(route => pathname === route || pathname.startsWith(route + '/'));
}

export async function middleware(request: NextRequest) {
  injectTokenFromHeader(request);
  let response = NextResponse.next({ request });
  const { pathname } = request.nextUrl;

  if (pathname === '/admin') {
    const destination = request.nextUrl.clone();
    destination.pathname = '/overview-dashboard';
    return NextResponse.redirect(destination);
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    if (isAdminRoute(pathname)) {
      const destination = request.nextUrl.clone();
      destination.pathname = '/admin-login';
      return NextResponse.redirect(destination);
    }
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() { return request.cookies.getAll(); },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user } } = await supabase.auth.getUser();
  let adminRecord: { role: string; is_active: boolean } | null = null;

  if (user) {
    const byAuthId = await supabase
      .from('admin_users')
      .select('role, is_active')
      .eq('auth_user_id', user.id)
      .maybeSingle();
    adminRecord = byAuthId.data;

    if (!adminRecord && user.email) {
      const byEmail = await supabase
        .from('admin_users')
        .select('role, is_active')
        .eq('email', user.email)
        .maybeSingle();
      adminRecord = byEmail.data;
    }
  }

  if (isAdminRoute(pathname)) {
    if (!user || !adminRecord || !adminRecord.is_active) {
      const destination = request.nextUrl.clone();
      destination.pathname = '/admin-login';
      if (!user) destination.searchParams.set('redirect', pathname);
      else destination.searchParams.set('error', 'admin_access_required');
      return NextResponse.redirect(destination);
    }

    if (!hasRoleAccess(adminRecord.role, pathname)) {
      const destination = request.nextUrl.clone();
      destination.pathname = hasRoleAccess(adminRecord.role, '/overview-dashboard') ? '/overview-dashboard' : '/admin-login';
      destination.searchParams.set('error', 'insufficient_permissions');
      return NextResponse.redirect(destination);
    }
  }

  if ((pathname === '/admin-login' || pathname === '/admin/login') && user && adminRecord?.is_active) {
    const destination = request.nextUrl.clone();
    destination.pathname = '/overview-dashboard';
    return NextResponse.redirect(destination);
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
