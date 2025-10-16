'use client';

import { useState, useEffect, memo, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  MessageSquarePlus,
  FileText,
  BarChart3,
  User,
  Settings,
  LogOut
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useChatSessions } from '@/lib/hooks/useChatSessions';
import { formatDistanceToNow } from 'date-fns';
import type { ChatSession } from '@/lib/stores/chatStore';

interface DashboardSidebarProps {
  isOpen?: boolean;
  onToggle?: () => void;
}

// Memoize chat session item to prevent unnecessary re-renders
const ChatSessionItem = memo(({
  session,
  isActive
}: {
  session: ChatSession;
  isActive: boolean;
}) => {
  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  return (
    <Link
      href={`/chat/${session.id}`}
      className={`block p-3 rounded-md transition-colors duration-200 ${
        isActive
          ? 'bg-primary/10 text-primary'
          : 'hover:bg-card/80 text-secondary hover:text-primary'
      }`}
      role="listitem"
    >
      <div className="text-sm font-medium text-primary mb-1">
        {truncateText(session.title, 30)}
      </div>
      <div className="text-xs text-muted">
        {formatDistanceToNow(new Date(session.updated_at), { addSuffix: true })}
      </div>
    </Link>
  );
});

ChatSessionItem.displayName = 'ChatSessionItem';

// Memoize navigation link item
const NavigationLinkItem = memo(({
  link,
  isActive
}: {
  link: { href: string; label: string; icon: React.ComponentType<{ className?: string }>; disabled?: boolean };
  isActive: boolean;
}) => {
  const Icon = link.icon;

  return (
    <Link
      href={link.href}
      className={`flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors duration-200 ${
        link.disabled
          ? 'text-muted opacity-50 cursor-not-allowed'
          : isActive
          ? 'bg-primary/10 text-primary'
          : 'text-secondary hover:text-primary hover:bg-card/80'
      }`}
      aria-disabled={link.disabled}
      aria-current={isActive ? 'page' : undefined}
    >
      <Icon className="h-4 w-4" />
      {link.label}
    </Link>
  );
});

NavigationLinkItem.displayName = 'NavigationLinkItem';

export function DashboardSidebar({ isOpen = true, onToggle }: DashboardSidebarProps) {
  const pathname = usePathname();
  const { sessions, isLoading } = useChatSessions();
  const [isSidebarOpen, setIsSidebarOpen] = useState(isOpen);

  // Close sidebar on escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isSidebarOpen) {
        setIsSidebarOpen(false);
        onToggle?.();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isSidebarOpen, onToggle]);

  // Sync with parent prop
  useEffect(() => {
    setIsSidebarOpen(isOpen);
  }, [isOpen]);

  const handleBackdropClick = () => {
    setIsSidebarOpen(false);
    onToggle?.();
  };

  // Memoize navigation links to prevent recreation on every render
  const navigationLinks = useMemo(() => [
    { href: '/documents', label: 'Documents', icon: FileText },
    { href: '/usage', label: 'Usage & Limits', icon: BarChart3 },
    { href: '/profile', label: 'Profile', icon: User },
    { href: '/settings', label: 'Settings', icon: Settings, disabled: true },
  ], []);

  // Memoize active link check
  const isActiveLink = useMemo(() => {
    return (href: string) => {
      if (href === '/chat') {
        return pathname === href || pathname.startsWith('/chat/');
      }
      return pathname === href;
    };
  }, [pathname]);

  // Memoize mock user data
  const mockUser = useMemo(() => ({
    name: 'John Doe',
    plan: 'Trial' as const,
  }), []);

  // Memoize user initials
  const userInitials = useMemo(() => {
    return mockUser.name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }, [mockUser.name]);

  // Memoize sessions to limit to 10 most recent
  const recentSessions = useMemo(() => {
    return sessions.slice(0, 10);
  }, [sessions]);

  const handleLogout = () => {
    // TODO: Implement logout logic
    localStorage.removeItem('auth_token');
    window.location.href = '/login';
  };

  const sidebarContent = (
    <aside
      className={`w-[260px] h-screen flex flex-col border-r bg-card/50 backdrop-blur-md transition-transform duration-300 ${
        isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      } lg:flex fixed lg:relative z-50`}
      role="navigation"
      aria-label="Main navigation"
    >
      {/* Top Section: New Chat */}
      <div className="p-4">
        <Link href="/chat">
          <Button
            className="w-full"
            size="lg"
            aria-label="Start new chat"
          >
            <MessageSquarePlus className="mr-2 h-4 w-4" />
            New Chat
          </Button>
        </Link>
      </div>

      {/* Recent Chat Sessions */}
      <ScrollArea className="flex-1 px-2">
        <div className="space-y-1" role="list">
          {isLoading ? (
            // Loading skeleton
            Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="p-3 rounded-md bg-card/30">
                <div className="h-4 bg-muted rounded animate-pulse mb-2"></div>
                <div className="h-3 bg-muted rounded animate-pulse w-20"></div>
              </div>
            ))
          ) : recentSessions.length > 0 ? (
            recentSessions.map((session: ChatSession) => (
              <ChatSessionItem
                key={session.id}
                session={session}
                isActive={pathname === `/chat/${session.id}`}
              />
            ))
          ) : (
            // Empty state
            <div className="p-4 text-center text-muted">
              <MessageSquarePlus className="mx-auto h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm">No conversations yet.</p>
              <p className="text-xs">Start your first chat!</p>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Navigation Links */}
      <nav className="border-t p-2" aria-label="Site navigation">
        <div className="space-y-1">
          {navigationLinks.map((link) => (
            <NavigationLinkItem
              key={link.href}
              link={link}
              isActive={isActiveLink(link.href)}
            />
          ))}
        </div>
      </nav>

      {/* User Info Section */}
      <div className="border-t p-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="w-full justify-start h-auto p-2 hover:bg-card/80"
              aria-label="User menu"
            >
              <div className="flex items-center gap-3 w-full">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary/20 text-primary text-xs">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 text-left">
                  <div className="text-sm font-medium text-primary">
                    {mockUser.name.length > 20 ? `${mockUser.name.substring(0, 20)}...` : mockUser.name}
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {mockUser.plan}
                  </Badge>
                </div>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );

  return (
    <>
      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={handleBackdropClick}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      {sidebarContent}
    </>
  );
}