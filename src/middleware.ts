import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const ADMIN_ROUTE_PREFIXES = [
  '/admin',
  '/overview-dashboard',
  '/orders-management',
  '/add-product',
];

const ROLE_PERMISSIONS: Record<string, string[]> = {
  super_admin: ADMIN_ROUTE_PREFIXES,
  admin: ADMIN_ROUTE_PREFIXES,
  inventory_manager: ['/admin/products', '/admin/inventory', '/add-product', '/overview-dashboard'],
  sales_staff: ['/orders-management', '/overview-dashboard'],
  customer_support: ['/admin/customers', '/orders-management', '/overview-dashboard'],
  marketing_manager: ['/admin/marketing', '/admin/blog', '/overview-dashboard'],
};

const LOGIN_PATHS = new Set(['/admin-login', '/admin/login']);

function isAdminPath(pathname: string): boolean {
  return ADMIN_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function hasRoleAccess(role: string, pathname: string): boolean {
  return (ROLE_PERMISSIONS[role] ?? []).some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function redirectWithCookies(
  request: NextRequest,
  response: NextResponse,
  pathname: string,
  search = '',
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = search;
  const redirect = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    // Fail closed for administrative routes if authentication configuration is missing.
    if (isAdminPath(request.nextUrl.pathname) && !LOGIN_PATHS.has(request.nextUrl.pathname)) {
      return NextResponse.json({ error: 'Authentication service unavailable' }, { status: 503 });
    }
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  const pathname = request.nextUrl.pathname;
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError && isAdminPath(pathname) && !LOGIN_PATHS.has(pathname)) {
    return redirectWithCookies(request, response, '/admin-login');
  }

  if (isAdminPath(pathname) && !LOGIN_PATHS.has(pathname)) {
    if (!user) {
      return redirectWithCookies(request, response, '/admin-login');
    }

    // Never trust user-editable user_metadata for authorization.
    // The role is loaded from the server-controlled admin_users record.
    const { data: admin, error: adminError } = await supabase
      .from('admin_users')
      .select('role, is_active')
      .eq('auth_user_id', user.id)
      .maybeSingle();

    if (adminError || !admin || !admin.is_active) {
      return redirectWithCookies(request, response, '/admin-login');
    }

    if (!hasRoleAccess(String(admin.role), pathname)) {
      return redirectWithCookies(request, response, '/overview-dashboard', '?error=insufficient_permissions');
    }
  }

  if (LOGIN_PATHS.has(pathname) && user) {
    const { data: admin } = await supabase
      .from('admin_users')
      .select('role, is_active')
      .eq('auth_user_id', user.id)
      .maybeSingle();

    if (admin?.is_active) {
      return redirectWithCookies(request, response, '/overview-dashboard');
    }
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
