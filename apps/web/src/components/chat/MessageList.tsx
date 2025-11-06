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
import { ResponseType, FallbackReason } from '@saas-ai-executive/shared';
import { Citation } from '@/types/models';
import { CompanyContext } from '@/types/company-context';
import { CitationCard } from './CitationCard';
import { DocumentViewerModal } from './DocumentViewerModal';
import { ResponseTypeBadge } from './ResponseTypeBadge';
import { FallbackDisclaimer } from './FallbackDisclaimer';
import { ContextAppliedIndicator } from './context-applied-indicator';

interface MessageListProps {
  messages: UIMessage[];
  isLoading: boolean;
  className?: string;
  language?: 'en' | 'es';
  companyContext?: CompanyContext;
}

export function MessageList({ messages, isLoading, className, language = 'es', companyContext }: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // State for document viewer modal
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // State for context applied indicator
  const [contextIndicatorDismissed, setContextIndicatorDismissed] = useState(false);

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
        {/* Context Applied Indicator - shows only on first assistant message */}
        {companyContext && messages.length > 0 && messages.some(m => m.role === 'assistant') && !contextIndicatorDismissed && (
          <ContextAppliedIndicator
            context={companyContext}
            dismissed={contextIndicatorDismissed}
            onDismiss={() => setContextIndicatorDismissed(true)}
          />
        )}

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
              {/* Header with role, time and response type badge */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium text-muted-foreground">
                  {message.role === 'user' ? 'Tú' : 'Asistente IA'}
                </span>
                <span className="text-xs text-muted-foreground">
                  {format(
                    (message as any).createdAt || new Date(Date.now()),
                    'HH:mm',
                    { locale: es }
                  )}
                </span>
                {/* Response type badge for assistant messages */}
                {message.role === 'assistant' && (
                  <ResponseTypeBadge
                    responseType={(message.metadata as any)?.response_type || ResponseType.RAG_ANSWER}
                    language={language}
                  />
                )}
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
                    : (message as any).content || (
                        message.role === 'assistant' ? 'Response loading...' : 'User message'
                      )
                  }
                </div>
              </div>

              {/* Fallback disclaimer for general knowledge responses */}
              {message.role === 'assistant' &&
               (message.metadata as any)?.response_type === ResponseType.GENERAL_KNOWLEDGE && (
                <FallbackDisclaimer
                  language={language}
                  fallbackReason={(message.metadata as any)?.fallback_reason}
                />
              )}

              {/* Citations for RAG responses */}
              {message.role === 'assistant' &&
               (message.metadata as any)?.response_type !== ResponseType.GENERAL_KNOWLEDGE &&
               (message.metadata as any)?.citations &&
               (message.metadata as any).citations.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="text-xs text-muted-foreground font-medium">
                    Fuentes basadas en tus documentos:
                  </p>
                  <div className="grid gap-2">
                    {(message.metadata as any).citations.map((citation: Citation, index: number) => (
                      <CitationCard
                        key={`${citation.document_id}-${index}`}
                        citation={citation}
                        index={index + 1}
                        onClick={() => handleCitationClick(citation)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Optional: Display similarity scores for development */}
              {message.role === 'assistant' &&
               (message.metadata as any)?.response_type !== ResponseType.GENERAL_KNOWLEDGE &&
               (message.metadata as any)?.similarity_scores &&
               process.env.NODE_ENV === 'development' && (
                <div className="mt-2 text-xs text-gray-500">
                  Similarity scores: {(message.metadata as any).similarity_scores.map((s: number) => s.toFixed(3)).join(', ')}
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