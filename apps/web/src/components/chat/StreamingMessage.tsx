'use client';

import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

interface Citation {
  document_name: string;
  chunk_content: string;
  relevance_score: number;
}

interface StreamingMessageProps {
  content: string;
  citations?: Citation[];
  isComplete?: boolean;
  className?: string;
}

export function StreamingMessage({
  content,
  citations,
  isComplete = false,
  className
}: StreamingMessageProps) {
  const [displayedContent, setDisplayedContent] = useState('');
  const [showCursor, setShowCursor] = useState(true);

  // Typing cursor animation
  useEffect(() => {
    const interval = setInterval(() => {
      setShowCursor(prev => !prev);
    }, 500);

    return () => clearInterval(interval);
  }, []);

  // Update displayed content when content changes
  useEffect(() => {
    setDisplayedContent(content);
  }, [content]);

  return (
    <div className={cn(
      "flex gap-3 p-3 rounded-lg bg-muted max-w-[80%]",
      className
    )}>
      <Avatar className="w-8 h-8 mt-1 flex-shrink-0">
        <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-semibold">
          IA
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 space-y-1">
        <div className="flex items-baseline gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Asistente IA
          </span>
          <span className="text-xs text-muted-foreground">
            {new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>

        {/* TODO: Update to use new ReactMarkdown API */}
          <div className="text-sm leading-relaxed whitespace-pre-wrap">
            {displayedContent}
          </div>

          {/* Show cursor at the end if not complete and no paragraph tag was rendered */}
          {!isComplete && !displayedContent.includes('\n') && !displayedContent.endsWith('.') && (
            <span
              className={cn(
                "inline-block w-2 h-4 ml-1 bg-foreground align-bottom",
                showCursor ? "opacity-100" : "opacity-0"
              )}
            />
          )}
        </div>

        {/* Citations - fade in when streaming completes */}
        {citations && citations.length > 0 && (
          <div className={cn(
            "mt-2 pt-2 border-t border-border transition-opacity duration-300",
            isComplete ? "opacity-100" : "opacity-50"
          )}>
            <p className="text-xs text-muted-foreground mb-2">
              Fuentes basadas en tus documentos:
            </p>
            <div className="space-y-1">
              {citations.map((citation: Citation, index: number) => (
                <div
                  key={index}
                  className={cn(
                    "bg-muted/50 rounded p-2 text-xs transition-opacity duration-300",
                    isComplete ? "opacity-100" : "opacity-30"
                  )}
                >
                  <div className="flex items-start gap-2">
                    <span className="text-muted-foreground">•</span>
                    <div className="flex-1">
                      <p className="font-medium text-foreground mb-1">
                        {citation.document_name}
                      </p>
                      <p className="text-muted-foreground italic mb-1">
                        &quot;{citation.chunk_content}&quot;
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Relevancia: {Math.round(citation.relevance_score * 100)}%
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
  );
}