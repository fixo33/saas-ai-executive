import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Custom middleware with next-intl integration, authentication, and dashboard redirect
 *
 * Features:
 * - Handles internationalization routing
 * - Protects authenticated routes and redirects based on auth status
 * - Redirects authenticated users from marketing to dashboard
 * - Redirects /dashboard to /usage for backward compatibility
 * - Maintains locale during redirects
 */
function customMiddleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const segments = pathname.split('/').filter(Boolean);
  const hasLocale = routing.locales.includes(segments[0] as 'es' | 'en');

  // Check authentication token
  const token = request.cookies.get('auth_token')?.value;
  const isAuthenticated = !!token;

  // Protected routes patterns
  const protectedRoutes = ['/usage', '/dashboard', '/chat', '/profile', '/documents'];
  const isProtectedRoute = protectedRoutes.some(route =>
    pathname === route || pathname.endsWith(route)
  );

  // Marketing pages patterns (exclude login/register)
  const marketingRoutes = ['/', '/es', '/en'];
  const isMarketingRoute = marketingRoutes.includes(pathname) ||
    (hasLocale && segments.length === 1);

  // Redirect authenticated users from marketing to dashboard
  if (isAuthenticated && isMarketingRoute) {
    // User is authenticated but accessing marketing pages
    const locale = hasLocale ? segments[0] : routing.defaultLocale;
    const newUrl = new URL(`/${locale}/usage`, request.url);
    return NextResponse.redirect(newUrl);
  }

  // Redirect unauthenticated users from protected routes to login
  if (!isAuthenticated && isProtectedRoute) {
    const locale = hasLocale ? segments[0] : routing.defaultLocale;
    const newUrl = new URL(`/${locale}/login`, request.url);
    return NextResponse.redirect(newUrl);
  }

  // Story 7.3: Redirect /dashboard to /usage for backward compatibility
  // Handle both with and without locale prefix
  if (pathname === '/dashboard' || pathname.endsWith('/dashboard')) {
    if (hasLocale && segments.length === 2 && segments[1] === 'dashboard') {
      // Redirect /[locale]/dashboard to /[locale]/usage
      const newUrl = new URL(`/${segments[0]}/usage`, request.url);
      return NextResponse.redirect(newUrl);
    } else if (!hasLocale && pathname === '/dashboard') {
      // Redirect /dashboard to /usage (will be handled by default locale)
      const newUrl = new URL('/usage', request.url);
      return NextResponse.redirect(newUrl);
    }
  }

  // Continue with next-intl middleware
  return createMiddleware(routing)(request);
}

export default customMiddleware;

export const config = {
  // Match all pathnames except for
  // - … if they start with `/api`, `/_next` or `/_vercel`
  // - … the ones containing a dot (e.g. `favicon.ico`)
  // - … the /health endpoint
  matcher: ['/((?!api|_next|_vercel|health|.*\\..*).*)']
};
