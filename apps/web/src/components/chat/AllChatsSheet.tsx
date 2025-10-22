'use client';

import { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import {
  MessageSquarePlus,
  Search,
  Edit2,
  Trash2,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useChatSessions } from '@/lib/hooks/useChatSessions';
import { useRenameSession } from '@/lib/api/chat';
import { formatDistanceToNow } from 'date-fns';
import type { ChatSession } from '@/lib/stores/chatStore';
import Link from 'next/link';

interface AllChatsSheetProps {
  children: React.ReactNode;
}

export function AllChatsSheet({ children }: AllChatsSheetProps) {
  const t = useTranslations('common');
  const tChat = useTranslations('chat');
  const { sessions, isLoading } = useChatSessions();
  const renameSessionMutation = useRenameSession();
  const [searchQuery, setSearchQuery] = useState('');
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [pageSize] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);

  // Filter sessions based on search query
  const filteredSessions = useMemo(() => {
    if (!searchQuery.trim()) return sessions;

    const query = searchQuery.toLowerCase();
    return sessions.filter((session: ChatSession) =>
      session.title.toLowerCase().includes(query)
    );
  }, [sessions, searchQuery]);

  // Paginate sessions
  const paginatedSessions = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return filteredSessions.slice(startIndex, endIndex);
  }, [filteredSessions, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredSessions.length / pageSize);

  // Reset to page 1 when search changes
  useMemo(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const handleDeleteSession = async (sessionId: string) => {
    // TODO: Implement deleteSession functionality
    console.warn('Delete session functionality not yet implemented');
  };

  const handleRenameSession = async (sessionId: string, newTitle: string) => {
    try {
      await renameSessionMutation.mutateAsync({ sessionId, title: newTitle });
      setEditingSessionId(null);
      setEditingTitle('');
    } catch (error) {
      console.error('Failed to rename session:', error);
    }
  };

  const startEditing = (session: ChatSession) => {
    setEditingSessionId(session.id);
    setEditingTitle(session.title);
  };

  const cancelEditing = () => {
    setEditingSessionId(null);
    setEditingTitle('');
  };

  const saveEditing = () => {
    if (editingSessionId && editingTitle.trim()) {
      handleRenameSession(editingSessionId, editingTitle.trim());
    }
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        {children}
      </SheetTrigger>
      <SheetContent side="left" className="w-[400px] p-0 bg-card/50 backdrop-blur-md overflow-hidden">
        <SheetHeader className="p-6 border-b flex-shrink-0">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-lg font-semibold">
              All Conversations
            </SheetTitle>
            <div className="text-sm text-muted-foreground">
              {sessions.length} {sessions.length === 1 ? 'conversation' : 'conversations'}
            </div>
          </div>
        </SheetHeader>

        {/* Search Bar */}
        <div className="p-4 border-b flex-shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-background/50"
            />
          </div>
        </div>

        {/* Chat Sessions List */}
        <ScrollArea className="flex-1 h-[calc(100vh-280px)]">
          <div className="p-2 space-y-1">
            {isLoading ? (
              // Loading skeleton
              Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="p-3 rounded-md bg-card/30">
                  <div className="h-4 bg-muted rounded animate-pulse mb-2"></div>
                  <div className="h-3 bg-muted rounded animate-pulse w-20"></div>
                </div>
              ))
            ) : paginatedSessions.length > 0 ? (
              paginatedSessions.map((session: ChatSession) => (
                <div
                  key={session.id}
                  className="group relative p-3 rounded-md hover:bg-card/80 transition-colors duration-200"
                >
                  {editingSessionId === session.id ? (
                    // Edit mode
                    <div className="space-y-2">
                      <Input
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEditing();
                          if (e.key === 'Escape') cancelEditing();
                        }}
                        className="w-full"
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <Button size="sm" onClick={saveEditing}>
                          Save
                        </Button>
                        <Button size="sm" variant="outline" onClick={cancelEditing}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    // Display mode
                    <>
                      <Link
                        href={`/chat/${session.id}`}
                        className="block"
                        onClick={() => {
                          // Close the sheet when navigating to a session
                          const sheetElement = document.querySelector('[data-state="open"]');
                          if (sheetElement) {
                            (sheetElement as HTMLElement).click();
                          }
                        }}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-medium text-primary mb-1 truncate">
                              {session.title}
                            </h4>
                            <p className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(session.updated_at), { addSuffix: true })}
                            </p>
                          </div>
                        </div>
                      </Link>

                      {/* Action buttons - only show on hover */}
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            startEditing(session);
                          }}
                        >
                          <Edit2 className="h-3 w-3" />
                        </Button>

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 w-8 p-0 hover:bg-destructive/10"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                              }}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Conversation</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete "{session.title}"? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeleteSession(session.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </>
                  )}
                </div>
              ))
            ) : (
              // Empty state
              <div className="p-8 text-center text-muted-foreground">
                <MessageSquarePlus className="mx-auto h-12 w-12 mb-4 opacity-50" />
                <p className="text-sm font-medium mb-1">
                  {searchQuery ? 'No conversations found' : 'No conversations yet'}
                </p>
                <p className="text-xs">
                  {searchQuery ? 'Try a different search term' : 'Start your first chat!'}
                </p>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="border-t p-4 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, filteredSessions.length)} of {filteredSessions.length} conversations
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }

                    return (
                      <Button
                        key={pageNum}
                        variant={currentPage === pageNum ? "default" : "outline"}
                        size="sm"
                        className="w-8 h-8 p-0"
                        onClick={() => setCurrentPage(pageNum)}
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}