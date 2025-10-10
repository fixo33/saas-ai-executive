'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  MessageSquare,
  Plus,
  Trash2,
  Edit3,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  useChatSessions,
  useCreateSession,
  useDeleteSession,
  useRenameSession
} from '@/lib/api/chat';
import { ChatSessionWithStats } from '@saas-ai-executive/shared';

interface SessionSidebarProps {
  currentSessionId: string | null;
  onSessionSelect: (sessionId: string) => void;
  className?: string;
}

export function SessionSidebar({
  currentSessionId,
  onSessionSelect,
  className
}: SessionSidebarProps) {
  const t = useTranslations('chat.sessions');
  const router = useRouter();
  const { data: sessionsData, isLoading, error } = useChatSessions();
  const createSessionMutation = useCreateSession();
  const deleteSessionMutation = useDeleteSession();
  const renameSessionMutation = useRenameSession();

  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);
  const [sessionToRename, setSessionToRename] = useState<ChatSessionWithStats | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const sessions = sessionsData?.sessions || [];

  const handleCreateSession = async () => {
    try {
      const result = await createSessionMutation.mutateAsync({});
      onSessionSelect(result.id);

      // Navigate to the new session
      router.push(`/chat/${result.id}`);
    } catch (error) {
      console.error('Failed to create session:', error);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      await deleteSessionMutation.mutateAsync(sessionId);
      setSessionToDelete(null);

      // If the deleted session was the current one, navigate to base chat page
      if (sessionId === currentSessionId) {
        router.push('/chat');
        onSessionSelect('');
      }
    } catch (error) {
      console.error('Failed to delete session:', error);
    }
  };

  const handleRenameSession = async () => {
    if (!sessionToRename || !renameValue.trim()) return;

    try {
      await renameSessionMutation.mutateAsync({
        sessionId: sessionToRename.id,
        title: renameValue.trim(),
      });
      setSessionToRename(null);
      setRenameValue('');
    } catch (error) {
      console.error('Failed to rename session:', error);
    }
  };

  const handleSessionClick = (sessionId: string) => {
    onSessionSelect(sessionId);
    router.push(`/chat/${sessionId}`);
  };

  const openRenameDialog = (session: ChatSessionWithStats) => {
    setSessionToRename(session);
    setRenameValue(session.title);
  };

  const formatRelativeTime = (date: Date | string) => {
    const now = new Date();
    const messageDate = new Date(date);
    const diffMs = now.getTime() - messageDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return t('time.justNow');
    if (diffMins < 60) return t('time.minutesAgo', { count: diffMins });
    if (diffHours < 24) return t('time.hoursAgo', { count: diffHours });
    if (diffDays < 7) return t('time.daysAgo', { count: diffDays });

    return messageDate.toLocaleDateString();
  };

  if (error) {
    return (
      <div className="w-64 h-full bg-gray-50 border-r border-gray-200 p-4">
        <div className="text-red-500 text-sm">
          {t('errorLoading')}
        </div>
      </div>
    );
  }

  return (
    <div className={`w-64 h-full bg-white border-r border-gray-200 flex flex-col ${className}`}>
      <div className="p-4 border-b border-gray-200">
        <Button
          onClick={handleCreateSession}
          className="w-full"
          disabled={createSessionMutation.isPending}
        >
          <Plus className="h-4 w-4 mr-2" />
          {t('newChat')}
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4">
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-gray-100 rounded animate-pulse" />
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="text-sm">{t('startConversation')}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {sessions.map((session) => (
                <SessionListItem
                  key={session.id}
                  session={session}
                  isActive={session.id === currentSessionId}
                  onSelect={() => handleSessionClick(session.id)}
                  onDelete={() => setSessionToDelete(session.id)}
                  onRename={() => openRenameDialog(session)}
                  formatRelativeTime={formatRelativeTime}
                />
              ))}
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!sessionToDelete} onOpenChange={() => setSessionToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('delete.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('delete.description')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('delete.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => sessionToDelete && handleDeleteSession(sessionToDelete)}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteSessionMutation.isPending}
            >
              {deleteSessionMutation.isPending ? t('delete.deleting') : t('delete.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rename Dialog */}
      <AlertDialog open={!!sessionToRename} onOpenChange={() => setSessionToRename(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('rename.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('rename.description')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Input
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              placeholder={t('rename.placeholder')}
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter' && renameValue.trim()) {
                  handleRenameSession();
                }
              }}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setSessionToRename(null)}>
              {t('rename.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRenameSession}
              disabled={!renameValue.trim() || renameSessionMutation.isPending}
            >
              {renameSessionMutation.isPending ? t('rename.renaming') : t('rename.confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

interface SessionListItemProps {
  session: ChatSessionWithStats;
  isActive: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onRename: () => void;
  formatRelativeTime: (date: Date | string) => string;
}

function SessionListItem({
  session,
  isActive,
  onSelect,
  onDelete,
  onRename,
  formatRelativeTime
}: SessionListItemProps) {
  const t = useTranslations('chat.sessions');
  const [showActions, setShowActions] = useState(false);

  return (
    <Card
      className={`cursor-pointer transition-all hover:shadow-sm ${
        isActive
          ? 'bg-blue-50 border-blue-200 shadow-sm'
          : 'hover:bg-gray-50 border-gray-200'
      }`}
      onClick={onSelect}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className="p-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-sm truncate pr-2">
              {session.title}
            </h3>
            {session.last_message_preview && (
              <p className="text-xs text-gray-500 mt-1 truncate">
                {session.last_message_preview}
              </p>
            )}
            <div className="flex items-center justify-between mt-2">
              <span className="text-xs text-gray-400">
                {formatRelativeTime(session.updated_at)}
              </span>
              {session.message_count > 0 && (
                <span className="text-xs text-gray-400">
                  {t('messageCount', { count: session.message_count })}
                </span>
              )}
            </div>
          </div>

          {showActions && (
            <div className="flex items-center space-x-1" onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 hover:bg-gray-100"
                onClick={onRename}
                title="Rename"
              >
                <Edit3 className="h-3 w-3" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 hover:bg-red-100 text-red-600"
                onClick={onDelete}
                title="Delete"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}