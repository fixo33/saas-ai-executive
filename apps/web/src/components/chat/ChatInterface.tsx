'use client';

import { useChat } from 'ai/react';
import { Card } from '@/components/ui/card';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';
import { cn } from '@/lib/utils';

interface ChatInterfaceProps {
  sessionId: string;
  className?: string;
}

export function ChatInterface({ sessionId, className }: ChatInterfaceProps) {
  const { messages, input, handleInputChange, handleSubmit, isLoading, error } = useChat({
    api: `/api/chat/${sessionId}`,
    initialMessages: [], // Will be loaded from DB in Story 3.2
    onError: (error) => {
      console.error('Chat error:', error);
    },
  });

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