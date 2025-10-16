import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Custom middleware with next-intl integration and dashboard redirect (Story 7.3)
 *
 * Features:
 * - Handles internationalization routing
 * - Redirects /dashboard to /usage for backward compatibility
 * - Maintains locale during redirects
 */
function customMiddleware(request: NextRequest) {
  // Get the pathname
  const pathname = request.nextUrl.pathname;

  // Story 7.3: Redirect /dashboard to /usage for backward compatibility
  // Handle both with and without locale prefix
  if (pathname === '/dashboard' || pathname.endsWith('/dashboard')) {
    // Extract locale if present
    const segments = pathname.split('/').filter(Boolean);
    const hasLocale = routing.locales.includes(segments[0] as any);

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
