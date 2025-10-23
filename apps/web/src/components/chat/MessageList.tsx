'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { UIMessage } from 'ai';
import { cn } from '@/lib/utils';
import { Citation } from '@/types/models';
import { CitationCard } from './CitationCard';
import { DocumentViewerModal } from './DocumentViewerModal';

interface MessageListProps {
  messages: UIMessage[];
  isLoading: boolean;
  className?: string;
}

export function MessageList({ messages, isLoading, className }: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // State for document viewer modal
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Handle citation click
  const handleCitationClick = useCallback((citation: Citation) => {
    setSelectedCitation(citation);
    setIsModalOpen(true);
  }, []);

  // Handle modal close
  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setSelectedCitation(null);
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current && scrollRef.current.scrollIntoView) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  if (messages.length === 0 && !isLoading) {
    return (
      <div className={cn(
        "flex-1 flex items-center justify-center p-8 text-muted-foreground",
        className
      )}>
        <div className="text-center max-w-md">
          <p className="text-lg font-medium mb-2">
            ¿Listo para comenzar?
          </p>
          <p className="text-sm">
            Haz una pregunta estratégica sobre tu negocio y obtén recomendaciones basadas en tus documentos.
          </p>
        </div>
      </div>
    );
  }

  return (
    <ScrollArea
      ref={scrollAreaRef}
      className={cn("flex-1 p-4", className)}
    >
      <div className="space-y-4 max-w-4xl mx-auto">
        {messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              "flex gap-3 p-3 rounded-lg",
              message.role === 'user'
                ? "bg-primary/10 ml-auto max-w-[80%]"
                : "bg-muted max-w-[80%]"
            )}
          >
            <Avatar className="w-8 h-8 mt-1 flex-shrink-0">
              <AvatarFallback className={cn(
                "text-xs font-semibold",
                message.role === 'user'
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground"
              )}>
                {message.role === 'user' ? 'Tú' : 'IA'}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 space-y-1">
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {message.role === 'user' ? 'Tú' : 'Asistente IA'}
                </span>
                <span className="text-xs text-muted-foreground">
                  {format(
                    message.createdAt || new Date(Date.now()),
                    'HH:mm',
                    { locale: es }
                  )}
                </span>
              </div>

              <div className={cn(
                "text-sm leading-relaxed",
                message.role === 'user' ? 'text-foreground' : 'text-foreground'
              )}>
                {/* Extract text content from UIMessage parts structure */}
                <div className="whitespace-pre-wrap text-sm">
                  {message.parts?.length > 0
                    ? message.parts.map((part, index) =>
                        part.type === 'text' ? (
                          <div key={index} className="prose prose-sm max-w-none">
                            <ReactMarkdown>
                              {part.text}
                            </ReactMarkdown>
                          </div>
                        ) : null
                      )
                    : message.content || (
                        message.role === 'assistant' ? 'Response loading...' : 'User message'
                      )
                  }
                </div>
              </div>

              </div>
          </div>
        ))}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex gap-3 p-3 rounded-lg bg-muted max-w-[80%]">
            <Avatar className="w-8 h-8 mt-1 flex-shrink-0">
              <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-semibold">
                IA
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 space-y-2">
              <div className="flex items-baseline gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Asistente IA
                </span>
                <span className="text-xs text-muted-foreground">
                  escribiendo...
                </span>
              </div>

              <div className="flex gap-1">
                <Skeleton className="w-2 h-2 rounded-full animate-pulse" />
                <Skeleton className="w-2 h-2 rounded-full animate-pulse delay-75" />
                <Skeleton className="w-2 h-2 rounded-full animate-pulse delay-150" />
              </div>
            </div>
          </div>
        )}

        {/* Ref for auto-scrolling */}
        <div ref={scrollRef} />
      </div>

      {/* Document viewer modal */}
      <DocumentViewerModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        citation={selectedCitation}
      />
    </ScrollArea>
  );
}