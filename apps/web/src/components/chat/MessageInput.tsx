'use client';

import { useState, useRef, KeyboardEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Send, Mic, Paperclip } from 'lucide-react';
import { cn } from '@/lib/utils';
import { InlineGroupSelector } from './InlineGroupSelector';

interface MessageInputProps {
  value?: string;
  onChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
}

export function MessageInput({
  value,
  onChange,
  onSubmit,
  disabled = false,
  placeholder = "Haz una pregunta estratégica sobre tu negocio...",
  className
}: MessageInputProps) {
  const [isComposing, setIsComposing] = useState(false);
  const inputRef = useRef<any>(null);

  const handleKeyDown = (e: KeyboardEvent) => {
    // Submit on Enter (but not when composing with IME)
    if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
      e.preventDefault();
      if (value?.trim() && !disabled) {
        onSubmit(e as unknown as React.FormEvent);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (value?.trim() && !disabled) {
      onSubmit(e);
    }
  };

  const isSendDisabled = disabled || !value?.trim() || value.trim().length === 0;

  return (
    <div className={cn("p-3", className)}>
      <form onSubmit={handleSubmit} className="max-w-3xl mx-auto">
        {/* Selected groups filter chips - outside glassmorphic container */}
        <div className="mb-2 min-h-[32px] flex items-start">
          <InlineGroupSelector
            value={value || ''}
            onChange={onChange}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => setIsComposing(true)}
            onCompositionEnd={() => setIsComposing(false)}
            disabled={disabled}
            className="w-full"
          />
        </div>

        {/* Single glassmorphic container for textarea and controls */}
        <div className="relative group">
          {/* Angled border background */}
          <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

          {/* Main container with glassmorphism */}
          <div className="relative bg-card-glassmorphism backdrop-blur-glassmorphism border border-border-glassmorphism rounded-xl shadow-lg hover:shadow-xl transition-all duration-300">
            {/* Textarea section */}
            <div className="p-3 pb-2">
              <div className="relative">
                <textarea
                  value={value || ''}
                  onChange={(e) => onChange(e.target.value)}
                  onKeyDown={handleKeyDown}
                  onCompositionStart={() => setIsComposing(true)}
                  onCompositionEnd={() => setIsComposing(false)}
                  disabled={disabled}
                  className={cn(
                    "w-full min-h-[40px] max-h-[120px] px-3 py-2 resize-none",
                    "border-0 bg-transparent shadow-none",
                    "focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:ring-offset-0",
                    "text-sm placeholder:text-muted-foreground/40",
                    "scrollbar-thin scrollbar-track-transparent scrollbar-thumb-muted/20"
                  )}
                  placeholder=""
                  rows={1}
                  style={{
                    overflow: 'hidden',
                    height: 'auto'
                  }}
                  onInput={(e) => {
                    const target = e.target as HTMLTextAreaElement;
                    target.style.height = 'auto';
                    target.style.height = `${target.scrollHeight}px`;
                  }}
                />

                {/* Character count indicator */}
                {value && value.length > 1800 && (
                  <div className="absolute right-2 top-2 text-xs text-muted-foreground/60 bg-background/90 backdrop-blur-sm px-1 rounded">
                    {value.length}/2000
                  </div>
                )}
              </div>
            </div>

            {/* Controls section */}
            <div className="px-3 pb-3">
              <div className="flex items-center justify-between gap-3">
                {/* Left side buttons */}
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                    aria-label="Adjuntar archivo"
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                    aria-label="Grabar audio"
                  >
                    <Mic className="h-4 w-4" />
                  </Button>
                </div>

                {/* Send button */}
                <Button
                  type="submit"
                  disabled={isSendDisabled}
                  size="sm"
                  className={cn(
                    "h-8 px-3 transition-all duration-200",
                    isSendDisabled
                      ? "bg-muted text-muted-foreground hover:bg-muted"
                      : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm hover:shadow-md"
                  )}
                  aria-label="Enviar mensaje"
                >
                  {disabled ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            {/* Subtle bottom accent line */}
            <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-primary/20 via-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </div>
        </div>

        {/* Helper text outside the glassmorphic container */}
        <div className="text-xs text-muted-foreground/60 text-center mt-2">
          <kbd className="px-1.5 py-0.5 bg-muted/50 rounded text-xs">Enter</kbd> enviar •
          <kbd className="px-1.5 py-0.5 bg-muted/50 rounded text-xs ml-1">Shift+Enter</kbd> nueva línea •
          <kbd className="px-1.5 py-0.5 bg-muted/50 rounded text-xs ml-1">@</kbd> seleccionar grupos
        </div>
      </form>
    </div>
  );
}