'use client';

import { useState, useEffect } from 'react';
import { useChat } from '@ai-sdk/react';
import { Card } from '@/components/ui/card';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { useChatMessages, useRenameSession } from '@/lib/api/chat';
import { cn } from '@/lib/utils';

interface ChatInterfaceProps {
  sessionId: string;
  className?: string;
}

export function ChatInterface({ sessionId, className }: ChatInterfaceProps) {
  const [hasRenamedSession, setHasRenamedSession] = useState(false);
  const { messages, input, handleInputChange, handleSubmit, isLoading, error } = useChat({
    api: '/api/chat/stream',
    body: {
      session_id: sessionId,
      language: 'es', // TODO: Get from user preferences
    },
    onError: (error) => {
      console.error('Chat error:', error);
    },
    onFinish: (message) => {
      console.log('Streaming complete:', message);
      // Optional: Trigger any post-completion actions
    },
  });

  const { data: messagesData } = useChatMessages(sessionId);
  const renameSessionMutation = useRenameSession();

  // Track messages from database to detect first user message
  const dbMessages = messagesData?.messages || [];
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

  return (
    <Card className={cn("h-full flex flex-col", className)}>
      {/* Error display */}
      {error && (
        <div className="p-4 bg-destructive/10 border-b border-destructive/20">
          <p className="text-sm text-destructive">
            Error: No se pudo conectar con el servidor. Por favor, intenta de nuevo.
          </p>
        </div>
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
        onSubmit={handleSubmit}
        disabled={isLoading}
        placeholder="Haz una pregunta estratégica sobre tu negocio..."
      />
    </Card>
  );
}