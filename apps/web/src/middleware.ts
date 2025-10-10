import createMiddleware from 'next-intl/middleware';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { locales, defaultLocale } from './i18n/config';

// Create next-intl middleware
const intlMiddleware = createMiddleware({
  locales,
  defaultLocale,
  localePrefix: 'always', // Always use locale prefix in URL (/es/chat, /en/chat)
  localeDetection: true, // Enable cookie-based locale detection for persistence
});

export default function middleware(request: NextRequest) {
  // First, handle internationalization
  const intlResponse = intlMiddleware(request);
  if (intlResponse) {
    // If intl middleware wants to redirect, handle auth logic after the redirect
    const url = intlResponse.headers.get('location') || request.nextUrl.pathname;
    const newUrl = new URL(url, request.url);

    const token = request.cookies.get('auth_token')?.value;
    // Check for auth pages with locale prefix (e.g., /es/login or /en/login)
    const isAuthPage = newUrl.pathname.includes('/login') ||
                       newUrl.pathname.includes('/register');
    // Check for protected pages with locale prefix (e.g., /es/dashboard or /en/dashboard)
    const isProtectedPage = newUrl.pathname.includes('/dashboard') ||
                           newUrl.pathname.includes('/documents') ||
                           newUrl.pathname.includes('/chat') ||
                           newUrl.pathname.includes('/profile') ||
                           newUrl.pathname.includes('/settings');

    // Redirect to login if accessing protected page without token
    if (isProtectedPage && !token) {
      return NextResponse.redirect(new URL(`/${defaultLocale}/login`, request.url));
    }

    // Redirect to dashboard if accessing auth page with valid token
    if (isAuthPage && token) {
      return NextResponse.redirect(new URL(`/${defaultLocale}/dashboard`, request.url));
    }

    return intlResponse;
  }

  // If no intl redirect, check auth logic for current path
  const token = request.cookies.get('auth_token')?.value;
  const pathname = request.nextUrl.pathname;
  // Check for auth pages with locale prefix
  const isAuthPage = pathname.includes('/login') ||
                     pathname.includes('/register');
  // Check for protected pages with locale prefix
  const isProtectedPage = pathname.includes('/dashboard') ||
                         pathname.includes('/documents') ||
                         pathname.includes('/chat') ||
                         pathname.includes('/profile') ||
                         pathname.includes('/settings');

  // Redirect to login if accessing protected page without token
  if (isProtectedPage && !token) {
    return NextResponse.redirect(new URL(`/${defaultLocale}/login`, request.url));
  }

  // Redirect to dashboard if accessing auth page with valid token
  if (isAuthPage && token) {
    return NextResponse.redirect(new URL(`/${defaultLocale}/dashboard`, request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Match all pathnames except API routes, static files, and images
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|health).*)'],
};
