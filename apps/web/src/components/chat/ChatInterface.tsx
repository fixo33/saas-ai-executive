'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useChat } from '@ai-sdk/react';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { useChatHistory, useRenameSession } from '@/lib/api/chat';
import { useAuth } from '@/lib/hooks/useAuth';
import { cn } from '@/lib/utils';

interface ChatInterfaceProps {
  sessionId: string;
  className?: string;
}

export function ChatInterface({ sessionId, className }: ChatInterfaceProps) {
  const router = useRouter();
  const [hasRenamedSession, setHasRenamedSession] = useState(false);
  const [streamingError, setStreamingError] = useState<string | null>(null);

  const { token } = useAuth();
  const { data: historyData, isLoading: historyLoading, error: historyError } = useChatHistory(sessionId);
  const renameSessionMutation = useRenameSession();

  // Transform chat history to AI SDK Message format
  const initialMessages = historyData?.messages.map(msg => ({
    id: msg.id,
    role: msg.role as 'user' | 'assistant' | 'system',
    content: msg.content,
    createdAt: new Date(msg.created_at),
    ...(msg.citations && { metadata: { citations: msg.citations } })
  })) || [];

  const { messages, input, handleInputChange, handleSubmit, isLoading, error } = useChat({
    api: '/api/chat/stream',
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: {
      session_id: sessionId,
      language: 'es', // TODO: Get from user preferences
    },
    initialMessages,
    onError: (error) => {
      console.error('Chat error:', error);
      setStreamingError(error.message);

      // Handle specific error types
      if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        // Clear token and redirect to login
        localStorage.removeItem('auth_token');
        document.cookie = 'auth_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
        router.push('/login');
      } else if (error.message.includes('403') || error.message.includes('Forbidden')) {
        setStreamingError("You don't have permission to access this conversation.");
        setTimeout(() => router.push('/chat'), 3000);
      } else if (error.message.includes('503') || error.message.includes('Service Unavailable')) {
        setStreamingError("AI service temporarily unavailable. Please try again later.");
      } else {
        setStreamingError("Failed to send message. Please try again.");
      }
    },
    onFinish: (message) => {
      console.log('Streaming complete:', message);
      setStreamingError(null); // Clear any previous errors
    },
  });

  // Track messages from database to detect first user message
  const dbMessages = historyData?.messages || [];
  const userMessageCount = dbMessages.filter(msg => msg.role === 'user').length;

  useEffect(() => {
    // Only auto-rename if this is the first user message and we haven't renamed yet
    if (
      userMessageCount === 1 &&
      !hasRenamedSession &&
      dbMessages.length > 0 &&
      renameSessionMutation.isPending === false
    ) {
      const firstUserMessage = dbMessages.find(msg => msg.role === 'user');

      if (firstUserMessage && firstUserMessage.content) {
        const newTitle = firstUserMessage.content
          .substring(0, 50) // Truncate to 50 characters
          .trim();

        if (newTitle) {
          handleAutoRenameSession(newTitle);
        }
      }
    }
  }, [userMessageCount, dbMessages, hasRenamedSession, renameSessionMutation.isPending]);

  // Clear streaming error when user submits new message
  const handleFormSubmit = (e: React.FormEvent) => {
    setStreamingError(null);
    handleSubmit(e);
  };

  const handleAutoRenameSession = async (title: string) => {
    try {
      await renameSessionMutation.mutateAsync({
        sessionId,
        title,
      });
      setHasRenamedSession(true);
    } catch (error) {
      console.error('Failed to auto-rename session:', error);
      // Don't set hasRenamedSession to true on error, so we can retry
    }
  };

  // Loading state while fetching chat history
  if (historyLoading) {
    return (
      <Card className={cn("h-full flex flex-col items-center justify-center p-4", className)}>
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-2/3" />
          <div className="pt-4">
            <Skeleton className="h-10 w-full" />
          </div>
        </div>
      </Card>
    );
  }

  // Error state for history loading
  if (historyError) {
    return (
      <Card className={cn("h-full flex flex-col items-center justify-center p-4", className)}>
        <Alert variant="destructive" className="max-w-md">
          <AlertTitle>Error Loading Chat History</AlertTitle>
          <AlertDescription>
            {historyError.message || "Failed to load conversation history. Please refresh the page and try again."}
          </AlertDescription>
        </Alert>
      </Card>
    );
  }

  return (
    <Card className={cn("h-full flex flex-col", className)}>
      {/* History loading error */}
      {historyError && (
        <Alert variant="destructive" className="m-4">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            Failed to load chat history. Some messages may be missing.
          </AlertDescription>
        </Alert>
      )}

      {/* Streaming error display */}
      {streamingError && (
        <Alert variant="destructive" className="m-4">
          <AlertTitle>Connection Error</AlertTitle>
          <AlertDescription>
            {streamingError}
            {streamingError.includes('temporarily') && (
              <button
                onClick={() => {
                  setStreamingError(null);
                  // Retry last message if possible
                }}
                className="mt-2 px-3 py-1 bg-background text-destructive border border-destructive rounded text-sm hover:bg-destructive hover:text-destructive-foreground transition-colors"
              >
                Retry
              </button>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Legacy error display for compatibility */}
      {error && !streamingError && (
        <Alert variant="destructive" className="m-4">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            No se pudo conectar con el servidor. Por favor, intenta de nuevo.
          </AlertDescription>
        </Alert>
      )}

      {/* Message list */}
      <MessageList
        messages={messages}
        isLoading={isLoading}
        className="flex-1"
      />

      {/* Message input */}
      <MessageInput
        value={input}
        onChange={handleInputChange}
        onSubmit={handleFormSubmit}
        disabled={isLoading}
        placeholder="Haz una pregunta estratégica sobre tu negocio..."
      />
    </Card>
  );
}