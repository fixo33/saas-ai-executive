'use client';

import { useState, useRef, KeyboardEvent } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Send } from 'lucide-react';
import { cn } from '@/lib/utils';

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
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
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
    <div className={cn("border-t bg-background p-4", className)}>
      <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <Input
              ref={inputRef}
              value={value || ''}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onCompositionStart={() => setIsComposing(true)}
              onCompositionEnd={() => setIsComposing(false)}
              placeholder={placeholder}
              disabled={disabled}
              className="resize-none pr-12"
              autoComplete="off"
              maxLength={2000}
            />

            {/* Character count indicator */}
            {value && value.length > 1500 && (
              <div className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                {value.length}/2000
              </div>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSendDisabled}
            size="icon"
            className="shrink-0"
            aria-label="Enviar mensaje"
          >
            {disabled ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Helper text */}
        <div className="mt-2 text-xs text-muted-foreground text-center">
          Presiona <kbd className="px-1 py-0.5 bg-muted rounded text-xs">Enter</kbd> para enviar,{' '}
          <kbd className="px-1 py-0.5 bg-muted rounded text-xs">Shift + Enter</kbd> para nueva línea
        </div>
      </form>
    </div>
  );
}