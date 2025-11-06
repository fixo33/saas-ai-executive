'use client';

import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CompanyContext } from '@/types/company-context';

interface ContextAppliedIndicatorProps {
  context?: CompanyContext;
  onDismiss?: () => void;
  dismissed?: boolean;
}

/**
 * Context Applied Indicator Component
 *
 * Displays a visual indicator when company context is active in a chat session.
 * Shows the industry and allows the user to dismiss the indicator.
 *
 * AC: 1, 2, 3, 4
 */
export function ContextAppliedIndicator({
  context,
  onDismiss,
  dismissed = false,
}: ContextAppliedIndicatorProps) {
  // Don't render if no context or already dismissed
  if (!context || dismissed) {
    return null;
  }

  return (
    <div
      className={cn(
        "flex items-center gap-3 p-3 mb-4 rounded-lg",
        "bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800",
        "text-blue-900 dark:text-blue-100"
      )}
      role="alert"
      aria-label="Contexto aplicado"
    >
      {/* Icon */}
      <span className="text-lg flex-shrink-0" aria-hidden="true">
        📌
      </span>

      {/* Content */}
      <div className="flex-1">
        <span className="text-sm font-medium">
          Contexto aplicado: <span className="font-semibold">{context.industry}</span>
        </span>
      </div>

      {/* Close button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onDismiss}
        className={cn(
          "h-6 w-6 p-0 flex-shrink-0",
          "hover:bg-blue-100 dark:hover:bg-blue-900",
          "text-blue-600 dark:text-blue-300"
        )}
        aria-label="Cerrar indicador de contexto"
      >
        <X className="w-4 h-4" />
      </Button>
    </div>
  );
}
