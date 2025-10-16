'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, LogOut, BarChart3, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LanguageSelectorCompact } from './LanguageSelectorCompact';
import { useNavigation } from '@/lib/hooks/useNavigation';

/**
 * DashboardNavbar - Top navigation bar for authenticated users
 *
 * Features:
 * - Hamburger menu for mobile sidebar toggle
 * - Logo linking to /chat (chat-first philosophy)
 * - Dynamic page title/breadcrumbs
 * - Compact language selector
 * - User avatar dropdown with navigation links
 * - Glassmorphism design with backdrop blur
 * - Fully responsive with mobile optimizations
 * - WCAG AA accessible with proper ARIA labels
 */
export function DashboardNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { toggleSidebar } = useNavigation();

  // Get current page title based on route - memoized for performance
  const pageTitle = useMemo(() => {
    if (pathname.startsWith('/chat')) return 'Chat';
    if (pathname.startsWith('/documents')) return 'Documents';
    if (pathname.startsWith('/usage')) return 'Usage & Limits';
    if (pathname.startsWith('/profile')) return 'Profile';
    return 'Dashboard';
  }, [pathname]);

  // Show breadcrumbs only on non-chat pages
  const showBreadcrumbs = !pathname.startsWith('/chat');

  // Handle logout functionality
  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    router.push('/login');
  };

  return (
    <nav
      className="fixed top-0 left-0 right-0 z-40 h-16 border-b border-input bg-card/50 backdrop-blur-md"
      role="navigation"
      aria-label="Main navigation"
    >
      <div className="flex h-full items-center justify-between px-4">
        {/* Left: Hamburger (mobile) + Logo */}
        <div className="flex items-center gap-4">
          {/* Hamburger button - mobile only */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={toggleSidebar}
            aria-label="Toggle sidebar"
            aria-controls="dashboard-sidebar"
          >
            <Menu className="h-5 w-5" />
          </Button>

          {/* Logo */}
          <Link
            href="/chat"
            className="flex items-center"
            aria-label="Go to Chat"
          >
            <span className="text-lg font-semibold text-primary">
              AI Advisor
            </span>
          </Link>
        </div>

        {/* Center: Page title or breadcrumbs (hidden on mobile) */}
        <div className="hidden md:block">
          {showBreadcrumbs ? (
            <span className="text-sm text-muted-foreground">
              {pageTitle}
            </span>
          ) : (
            <span className="text-sm font-medium text-primary">
              {pageTitle}
            </span>
          )}
        </div>

        {/* Right: Language selector + User avatar dropdown */}
        <div className="flex items-center gap-3">
          <LanguageSelectorCompact />

          {/* User dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="relative h-10 w-10 rounded-full"
                aria-label="User menu"
              >
                <Avatar className="h-10 w-10">
                  <AvatarImage src="/avatar-placeholder.png" alt="User" />
                  <AvatarFallback>JD</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/usage" className="flex items-center cursor-pointer">
                  <BarChart3 className="mr-2 h-4 w-4" />
                  <span>Usage & Limits</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/profile" className="flex items-center cursor-pointer">
                  <User className="mr-2 h-4 w-4" />
                  <span>Profile</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive cursor-pointer"
                onClick={handleLogout}
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
}