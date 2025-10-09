'use client';

import { useRef, useEffect } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Message } from 'ai';
import { cn } from '@/lib/utils';

interface MessageListProps {
  messages: Message[];
  isLoading: boolean;
  className?: string;
}

export function MessageList({ messages, isLoading, className }: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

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
                {message.content}
              </div>

              {/* Citations will be displayed here in future stories */}
              {message.annotations && message.annotations.length > 0 && (
                <div className="mt-2 pt-2 border-t border-border">
                  <p className="text-xs text-muted-foreground mb-1">
                    Fuentes basadas en tus documentos:
                  </p>
                  <div className="space-y-1">
                    {message.annotations.map((annotation: any, index: number) => (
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
    </ScrollArea>
  );
}