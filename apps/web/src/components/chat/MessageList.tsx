'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Message } from 'ai';
import { cn } from '@/lib/utils';
import { Citation } from '@/types/models';
import { CitationCard } from './CitationCard';
import { DocumentViewerModal } from './DocumentViewerModal';

interface MessageListProps {
  messages: Message[];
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
                  {format(new Date(message.createdAt || Date.now()), 'HH:mm', { locale: es })}
                </span>
              </div>

              <div className={cn(
                "text-sm leading-relaxed",
                message.role === 'user' ? 'text-foreground' : 'text-foreground'
              )}>
                {message.role === 'assistant' ? (
                  <ReactMarkdown
                    className="prose prose-sm max-w-none dark:prose-invert prose-headings:mt-2 prose-headings:mb-1 prose-p:my-1 prose-ul:my-1 prose-li:my-0.5 prose-li:marker:text-muted-foreground prose-strong:text-foreground prose-code:text-xs prose-code:bg-muted prose-code:px-1 prose-code:rounded prose-pre:bg-muted prose-pre:p-2 prose-pre:rounded prose-pre:text-xs"
                    components={{
                      // Custom styling for different markdown elements
                      h1: ({children}) => <h1 className="text-lg font-semibold mt-2 mb-1">{children}</h1>,
                      h2: ({children}) => <h2 className="text-base font-semibold mt-2 mb-1">{children}</h2>,
                      h3: ({children}) => <h3 className="text-sm font-medium mt-1 mb-1">{children}</h3>,
                      ul: ({children}) => <ul className="list-disc list-inside space-y-0.5 my-1">{children}</ul>,
                      ol: ({children}) => <ol className="list-decimal list-inside space-y-0.5 my-1">{children}</ol>,
                      li: ({children}) => <li className="text-sm">{children}</li>,
                      p: ({children}) => <p className="my-1">{children}</p>,
                      strong: ({children}) => <strong className="font-semibold">{children}</strong>,
                      code: ({inline, children}) =>
                        inline ? (
                          <code className="bg-muted px-1 py-0.5 rounded text-xs font-mono">{children}</code>
                        ) : (
                          <code className="block bg-muted p-2 rounded text-xs font-mono overflow-x-auto my-2">{children}</code>
                        ),
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                ) : (
                  // User messages don't need markdown rendering
                  <div className="whitespace-pre-wrap">{message.content}</div>
                )}
              </div>

              {/* Display citations from message metadata */}
              {message.role === 'assistant' && message.metadata?.citations && (message.metadata.citations as Citation[]).length > 0 && (
                <div className="mt-4 pt-3 border-t border-border">
                  <p className="text-sm font-semibold text-muted-foreground mb-3">
                    Fuentes:
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {(message.metadata.citations as Citation[]).map((citation, index: number) => (
                      <CitationCard
                        key={index}
                        citation={citation}
                        index={index + 1}
                        onClick={() => handleCitationClick(citation)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Fallback for annotations (old format) */}
              {message.annotations && message.annotations.length > 0 && (
                <div className="mt-2 pt-2 border-t border-border">
                  <p className="text-xs text-muted-foreground mb-1">
                    Fuentes basadas en tus documentos:
                  </p>
                  <div className="space-y-1">
                    {message.annotations.map((annotation: { documentName?: string }, index: number) => (
                      <div key={index} className="text-xs text-muted-foreground">
                        • {annotation.documentName || 'Documento sin nombre'}
                      </div>
                    ))}
                  </div>
                </div>
              )}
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