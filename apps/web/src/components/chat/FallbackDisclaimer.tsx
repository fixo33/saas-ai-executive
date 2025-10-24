'use client';

import React from 'react';
import { FallbackReason } from '@saas-ai-executive/shared';
import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FallbackDisclaimerProps {
  language: 'en' | 'es';
  fallbackReason?: FallbackReason;
  className?: string;
}

export function FallbackDisclaimer({
  language,
  fallbackReason,
  className = '',
}: FallbackDisclaimerProps) {
  const getDisclaimerText = () => {
    if (fallbackReason === FallbackReason.NO_DOCUMENTS) {
      return language === 'es'
        ? 'No has cargado documentos aún. Carga documentos para obtener respuestas basadas en tu contenido.'
        : "You haven't uploaded any documents yet. Upload documents for answers based on your content.";
    }

    if (fallbackReason === FallbackReason.LOW_RELEVANCE) {
      return language === 'es'
        ? 'Tus documentos no contienen información sobre este tema. Esta respuesta usa conocimiento general de IA.'
        : "Your documents don't contain information about this topic. This answer uses general AI knowledge.";
    }

    // Default disclaimer
    return language === 'es'
      ? 'Esta respuesta usa conocimiento general de IA, no tus documentos específicos.'
      : 'This answer uses general AI knowledge, not your specific documents.';
  };

  return (
    <div
      className={cn(
        "flex items-start gap-2 p-3 mt-2 rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30",
        className
      )}
      role="note"
      aria-label="Disclaimer"
    >
      <Info
        className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5"
        aria-hidden="true"
      />
      <p className="text-sm text-amber-800 dark:text-amber-200 leading-relaxed">
        {getDisclaimerText()}
      </p>
    </div>
  );
}