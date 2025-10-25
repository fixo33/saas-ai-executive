'use client';

import React from 'react';
import { ResponseType } from '@saas-ai-executive/shared';
import { FileText, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ResponseTypeBadgeProps {
  responseType: ResponseType;
  language?: 'en' | 'es';
  className?: string;
}

export function ResponseTypeBadge({ responseType, language = 'es', className = '' }: ResponseTypeBadgeProps) {
  const isRAG = responseType === ResponseType.RAG_ANSWER;

  const config = isRAG
    ? {
        icon: FileText,
        text: language === 'en' ? 'From your documents' : 'De tus documentos',
        bgColor: 'bg-blue-50 dark:bg-blue-900/20',
        textColor: 'text-blue-700 dark:text-blue-300',
        borderColor: 'border-blue-200 dark:border-blue-800',
      }
    : {
        icon: Sparkles,
        text: language === 'en' ? 'General knowledge' : 'Conocimiento general',
        bgColor: 'bg-amber-50 dark:bg-amber-900/20',
        textColor: 'text-amber-700 dark:text-amber-300',
        borderColor: 'border-amber-200 dark:border-amber-800',
      };

  const Icon = config.icon;

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs font-medium",
        config.bgColor,
        config.textColor,
        config.borderColor,
        className
      )}
      role="status"
      aria-label={config.text}
    >
      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{config.text}</span>
    </div>
  );
}