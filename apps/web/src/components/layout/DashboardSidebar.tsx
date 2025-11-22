'use client';

import { useEffect, memo, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import {
  MessageSquarePlus,
  FileText,
  BarChart3,
  User,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Search,
  Bot,
  MoreHorizontal,
  Trash2,
  Loader2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useChatSessions, useDeleteSession } from '@/lib/api/chat';
import { formatDistanceToNow } from 'date-fns';
import type { ChatSessionWithStats } from '@saas-ai-executive/shared';

import { useNavigation } from '@/lib/hooks/useNavigation';
import { useResponsiveSidebar } from '@/lib/hooks/useResponsiveSidebar';
import { AllChatsSheet } from '@/components/chat/AllChatsSheet';
import { useAuth } from '@/lib/contexts/auth-context';
import { useToast } from '@/components/ui/use-toast';
import type { EnhancedApiError } from '@/lib/api/api-client';

// Memoize chat session item to prevent unnecessary re-renders
const ChatSessionItem = memo(({
  session,
  isActive,
  isCollapsed
}: {
  session: ChatSessionWithStats;
  isActive: boolean;
  isCollapsed: boolean;
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const deleteSession = useDeleteSession();
  const pathname = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const { toast } = useToast();

  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    // Don't hide the menu if it's open - let the user interact with the dropdown
    if (!isMenuOpen) {
      setIsHovered(false);
    }
  };

  const handleMenuOpenChange = (open: boolean) => {
    setIsMenuOpen(open);
    if (!open) {
      // Small delay to allow menu to close before hiding the trigger
      setTimeout(() => {
        setIsHovered(false);
      }, 100);
    }
  };

  const handleDeleteSession = async () => {
    try {
      // Check if we're deleting the current session
      const isDeletingCurrentSession = pathname === `/${locale}/chat/${session.id}`;
      
      await deleteSession.mutateAsync(session.id);
      setShowDeleteDialog(false);
      setIsMenuOpen(false);
      setIsHovered(false);

      // Show success toast
      toast({
        title: 'Conversación eliminada',
        description: 'La conversación se eliminó correctamente.',
        variant: 'default',
      });

      // If deleted session was current, redirect to new chat
      if (isDeletingCurrentSession) {
        router.push(`/${locale}/chat`);
        router.refresh(); // Force a refresh to clear any cached data
      }
    } catch (error) {
      console.error('Failed to delete session:', error);
      setShowDeleteDialog(false);
      setIsMenuOpen(false);
      setIsHovered(false);

      // Handle specific error cases
      const apiError = error as EnhancedApiError;

      if (apiError.errorCode === 'NOT_FOUND') {
        // Session already deleted - the optimistic update will handle UI removal
        toast({
          title: 'Conversación no encontrada',
          description: 'La conversación ya fue eliminada.',
          variant: 'default',
        });

        if (pathname === `/${locale}/chat/${session.id}`) {
          router.push(`/${locale}/chat`);
          router.refresh();
        }
      } else {
        // Show error toast for other errors
        toast({
          title: 'Error al eliminar conversación',
          description: apiError.userMessage || 'No se pudo eliminar la conversación. Por favor, intenta de nuevo.',
          variant: 'destructive',
        });
      }
    }
  };

  const content = (
    <div
      className={`group relative block p-3 rounded-md transition-colors duration-200 ${
        isActive
          ? 'bg-primary/10 text-primary'
          : 'hover:bg-card/80 text-sidebar-accent-foreground hover:text-primary'
      } ${isCollapsed ? 'flex justify-center' : ''}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      role="listitem"
    >
      <Link
        href={`/${locale}/chat/${session.id}`}
        className="block"
      >
        {isCollapsed ? (
          <MessageSquarePlus className="h-4 w-4" />
        ) : (
          <>
            <div className="text-sm font-medium text-primary mb-1">
              {truncateText(session.title, 30)}
            </div>
            <div className="text-xs text-muted">
              {formatDistanceToNow(new Date(session.updated_at), { addSuffix: true })}
            </div>
          </>
        )}
      </Link>

      {/* Three-dots menu - Only show when not collapsed and hovered */}
      {!isCollapsed && isHovered && (
        <div className="absolute top-2 right-2">
          <DropdownMenu open={isMenuOpen} onOpenChange={handleMenuOpenChange}>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 hover:bg-card/60"
                onClick={(e) => e.preventDefault()}
                aria-label="Session options"
              >
                <MoreHorizontal className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-36">
              <DropdownMenuItem
                onClick={(e) => {
                  e.preventDefault();
                  setShowDeleteDialog(true);
                }}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={showDeleteDialog}
        onOpenChange={(open) => {
          setShowDeleteDialog(open);
          if (!open) {
            setIsMenuOpen(false);
            setIsHovered(false);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Conversation</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{truncateText(session.title, 40)}"?
              This action cannot be undone and all messages in this conversation will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowDeleteDialog(false);
                setIsMenuOpen(false);
                setIsHovered(false);
              }}
              disabled={deleteSession.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteSession}
              disabled={deleteSession.isPending}
            >
              {deleteSession.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  if (isCollapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {content}
        </TooltipTrigger>
        <TooltipContent side="right">
          <p className="font-medium">{truncateText(session.title, 50)}</p>
          <p className="text-xs text-muted-foreground">
            {formatDistanceToNow(new Date(session.updated_at), { addSuffix: true })}
          </p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return content;
});

ChatSessionItem.displayName = 'ChatSessionItem';

// Memoize navigation link item
const NavigationLinkItem = memo(({
  link,
  isActive,
  isCollapsed
}: {
  link: { href: string; label: string; icon: React.ComponentType<{ className?: string }>; disabled?: boolean };
  isActive: boolean;
  isCollapsed: boolean;
}) => {
  const Icon = link.icon;

  const content = (
    <Link
      href={link.href}
      className={`flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors duration-200 ${
        link.disabled
          ? 'text-muted opacity-50 cursor-not-allowed'
          : isActive
          ? 'bg-primary/10 text-primary'
          : 'text-sidebar-accent-foreground hover:text-primary hover:bg-card/80'
      } ${isCollapsed ? 'justify-center' : ''}`}
      aria-disabled={link.disabled}
      aria-current={isActive ? 'page' : undefined}
    >
      <Icon className="h-4 w-4" />
      {!isCollapsed && link.label}
    </Link>
  );

  if (isCollapsed) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {content}
        </TooltipTrigger>
        <TooltipContent side="right">
          <p>{link.label}</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return content;
});

NavigationLinkItem.displayName = 'NavigationLinkItem';

export function DashboardSidebar() {
  const pathname = usePathname();
  const locale = useLocale();
  const { data: sessionsData, isLoading } = useChatSessions();
  const sessions = sessionsData?.sessions || [];
  const { isSidebarOpen, closeSidebar, isCollapsed, toggleCollapse } = useNavigation();
  const { user } = useAuth();

  // Handle responsive sidebar behavior
  useResponsiveSidebar();

  // Close sidebar on escape key and toggle collapse on Ctrl+B/Cmd+B
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Handle escape key for mobile sidebar
      if (event.key === 'Escape' && isSidebarOpen) {
        closeSidebar();
      }

      // Handle Ctrl+B (Windows/Linux) or Cmd+B (Mac) for toggle collapse
      if ((event.ctrlKey || event.metaKey) && event.key === 'b') {
        event.preventDefault();
        toggleCollapse();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarOpen, closeSidebar, toggleCollapse]);

  const handleBackdropClick = () => {
    closeSidebar();
  };

  // Memoize navigation links to prevent recreation on every render
  const navigationLinks = useMemo(() => [
    { href: `/${locale}/documents`, label: 'Documents', icon: FileText },
    { href: `/${locale}/usage`, label: 'Usage & Limits', icon: BarChart3 },
  ], [locale]);

  // Memoize active link check
  const isActiveLink = useMemo(() => {
    return (href: string) => {
      if (href === `/${locale}/chat`) {
        return pathname === href || pathname.startsWith(`/${locale}/chat/`);
      }
      return pathname === href;
    };
  }, [pathname, locale]);

  // Memoize user data from auth context
  const userData = useMemo(() => ({
    name: user?.name || 'Guest User',
    plan: user?.subscription_status || 'trial' as const,
  }), [user]);

  // Memoize user initials
  const userInitials = useMemo(() => {
    return userData.name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }, [userData.name]);

  // Memoize sessions to limit to 10 most recent
  const recentSessions = useMemo(() => {
    return sessions.slice(0, 10);
  }, [sessions]);

  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  const sidebarContent = (
    <TooltipProvider>
      <aside
        className={`h-[100vh] flex flex-col border-r bg-card/50 backdrop-blur-md transition-all duration-200 ease-in-out overflow-y-auto overflow-x-hidden ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } lg:flex fixed lg:relative z-50 ${
          isCollapsed ? 'lg:w-16' : 'lg:w-[260px]'
        } w-[260px]`}
        role="navigation"
        aria-label="Main navigation"
      >
      {/* Header Section */}
      {!isCollapsed ? (
        // Expanded state - header with collapse button on left and search button on right
        <div className="flex items-center justify-between p-4 border-b">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleCollapse}
            className="h-8 w-8 p-0 hover:bg-card/80"
            aria-label="Toggle sidebar"
            aria-expanded={false}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 bg-primary/10 rounded-lg">
              <Bot className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-primary">AI Asistente</h1>
              <p className="text-xs text-muted-foreground">Tu ayudante virtual</p>
            </div>
          </div>
          <AllChatsSheet>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 hover:bg-card/80"
              aria-label="Search conversations"
            >
              <Search className="h-4 w-4" />
            </Button>
          </AllChatsSheet>
        </div>
      ) : (
        // Collapsed state - toggle button centered at top
        <div className="flex justify-center py-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleCollapse}
            className="h-8 w-8 p-0 hover:bg-card/80"
            aria-label="Toggle sidebar"
            aria-expanded={true}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* New Chat Button - Only show when expanded */}
      {!isCollapsed && (
        <div className="p-4">
          <Link href={`/${locale}/chat`}>
            <Button
              className="w-full justify-center"
              size="lg"
              aria-label="Start new chat"
            >
              <MessageSquarePlus className="mr-2 h-4 w-4" />
              New Chat
            </Button>
          </Link>
        </div>
      )}

      {/* Recent Chat Sessions - Only show when expanded */}
      {!isCollapsed && (
        <div className="flex flex-col flex-1 min-h-0">
          <div className="px-4 py-2 flex-shrink-0">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Recent Chats
            </h3>
          </div>
          <ScrollArea className="flex-1 px-2 max-h-[calc(100vh-420px)]">
            <div className="space-y-1 pb-2" role="list">
              {isLoading ? (
                // Loading skeleton
                Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="p-3 rounded-md bg-card/30">
                    <div className="h-4 bg-muted rounded animate-pulse mb-2"></div>
                    <div className="h-3 bg-muted rounded animate-pulse w-20"></div>
                  </div>
                ))
              ) : recentSessions.length > 0 ? (
                <>
                  {recentSessions.map((session: ChatSessionWithStats) => (
                    <ChatSessionItem
                      key={session.id}
                      session={session}
                      isActive={pathname === `/${locale}/chat/${session.id}`}
                      isCollapsed={isCollapsed}
                    />
                  ))}
                  {/* "See all" button - only show when expanded and there are sessions */}
                  {sessions.length > 10 && (
                    <div className="px-2 pt-2 border-t">
                      <AllChatsSheet>
                        <Button
                          variant="ghost"
                          className="w-full justify-start text-sm h-8 hover:bg-card/80"
                        >
                          See all ({sessions.length})
                        </Button>
                      </AllChatsSheet>
                    </div>
                  )}
                </>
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
        </div>
      )}

      {/* Collapsed state - Show new chat and search buttons */}
      {isCollapsed && (
        <div className="flex-1 flex flex-col items-center py-4 space-y-2">
          <Link href={`/${locale}/chat`}>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 hover:bg-card/80"
              aria-label="Start new chat"
            >
              <MessageSquarePlus className="h-4 w-4" />
            </Button>
          </Link>
          <AllChatsSheet>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 hover:bg-card/80"
              aria-label="Search conversations"
            >
              <Search className="h-4 w-4" />
            </Button>
          </AllChatsSheet>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="border-t" aria-label="Main menu">
        {!isCollapsed && (
          <div className="px-4 py-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Navigation
            </h3>
          </div>
        )}
        <div className="p-2 space-y-1">
          {navigationLinks.map((link) => (
            <NavigationLinkItem
              key={link.href}
              link={link}
              isActive={isActiveLink(link.href)}
              isCollapsed={isCollapsed}
            />
          ))}
        </div>
      </nav>

      {/* User Info Section */}
      <div className={`border-t ${isCollapsed ? 'p-2' : 'p-4'}`}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className={`w-full h-auto p-2 hover:bg-card/80 ${isCollapsed ? 'justify-center' : 'justify-start'}`}
              aria-label="User menu"
            >
              <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3 w-full'}`}>
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary/20 text-primary text-xs">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                {!isCollapsed && (
                  <div className="flex-1 text-left">
                    <div className="text-sm font-medium text-primary">
                      {userData.name.length > 20 ? `${userData.name.substring(0, 20)}...` : userData.name}
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {userData.plan}
                    </Badge>
                  </div>
                )}
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem asChild>
              <Link href="/profile" className="flex items-center">
                <User className="mr-2 h-4 w-4" />
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/settings" className="flex items-center">
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      </aside>
    </TooltipProvider>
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