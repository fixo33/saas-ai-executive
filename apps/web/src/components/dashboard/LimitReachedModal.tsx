'use client';

import React, { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { UsageDashboard } from '@/types/usage';

interface LimitReachedModalProps {
  usage: UsageDashboard;
  isOpen: boolean;
  onClose: () => void;
  onUpgrade?: () => void;
  onContact?: () => void;
}

// Check if any usage category has reached limit (100%)
function hasLimitReached(usage: UsageDashboard): boolean {
  return usage.documents.percentage >= 1.0 || usage.messages.percentage >= 1.0;
}

// Determine which types have reached limit
function getLimitTypes(usage: UsageDashboard): ('documents' | 'messages')[] {
  const limitTypes: ('documents' | 'messages')[] = [];

  if (usage.documents.percentage >= 1.0) {
    limitTypes.push('documents');
  }

  if (usage.messages.percentage >= 1.0) {
    limitTypes.push('messages');
  }

  return limitTypes;
}

export function LimitReachedModal({
  usage,
  isOpen,
  onClose,
  onUpgrade,
  onContact
}: LimitReachedModalProps) {
  const t = useTranslations();
  const hasLimit = hasLimitReached(usage);
  const limitTypes = getLimitTypes(usage);

  const translateOrFallback = (
    key: string,
    fallback: string,
    values?: Record<string, unknown>
  ) => {
    try {
      const translated = values ? (t as any)(key, values) : (t as any)(key);
      if (typeof translated === 'string' && translated.length > 0 && translated !== key) {
        return translated;
      }
      if (typeof (t as any).has === 'function' && (t as any).has(key)) {
        return translated;
      }
    } catch (error) {
      /* noop - fallback will be used */
    }
    return fallback;
  };

  const typeLabels: Record<'documents' | 'messages', string> = {
    documents: translateOrFallback('usage.labels.documents', 'documents'),
    messages: translateOrFallback('usage.labels.messages', 'messages')
  };

  const formatTypeList = (types: ('documents' | 'messages')[]) =>
    types.length === 2
      ? translateOrFallback(
          'usage.labels.conjunction',
          `${typeLabels.documents} and ${typeLabels.messages}`,
          {
            first: typeLabels.documents,
            second: typeLabels.messages
          }
        )
      : typeLabels[types[0]];

  // Auto-open modal when limit is reached
  useEffect(() => {
    if (hasLimit && !isOpen) {
      // Modal will be opened by parent component
    }
  }, [hasLimit, isOpen]);

  if (!hasLimit) {
    return null;
  }

  const handleUpgrade = () => {
    onUpgrade?.();
    onClose();
  };

  const handleContact = () => {
    onContact?.();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-background">
        <DialogHeader>
          <DialogTitle className="text-red-500 flex items-center gap-2">
            <span className="text-2xl">🚫</span>
            {translateOrFallback('usage.limitReached.title', 'usage.limitReached.title')}
          </DialogTitle>
          <DialogDescription className="text-left text-muted-foreground">
            {limitTypes.length === 1 ? (
              translateOrFallback(
                'usage.limitReached.description.single',
                `usage.limitReached.description.single: ${formatTypeList(limitTypes)}`,
                {
                  type: formatTypeList(limitTypes),
                  current: limitTypes[0] === 'documents'
                    ? usage.documents.current
                    : usage.messages.current,
                  limit: limitTypes[0] === 'documents'
                    ? usage.documents.limit
                    : usage.messages.limit
                }
              )
            ) : (
              translateOrFallback(
                'usage.limitReached.description.multiple',
                `usage.limitReached.description.multiple: ${typeLabels.documents}, ${typeLabels.messages}`,
                {
                  documentsLabel: typeLabels.documents,
                  messagesLabel: typeLabels.messages,
                  documentsCurrent: usage.documents.current,
                  documentsLimit: usage.documents.limit,
                  messagesCurrent: usage.messages.current,
                  messagesLimit: usage.messages.limit
                }
              )
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="border border-red-200 bg-red-500/10 p-4 rounded-lg">
            <p className="text-sm text-red-500">
              {translateOrFallback(
                'usage.limitReached.blocked',
                `usage.limitReached.blocked: ${formatTypeList(limitTypes)}`,
                {
                  types: formatTypeList(limitTypes)
                }
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button
              onClick={handleUpgrade}
              className="flex-1"
              variant="primary-glow"
            >
              {translateOrFallback('usage.limitReached.upgrade', 'usage.limitReached.upgrade')}
            </Button>
            <Button
              onClick={handleContact}
              variant="ghost-hover"
              className="flex-1"
            >
              {translateOrFallback('usage.limitReached.contact', 'usage.limitReached.contact')}
            </Button>
          </div>

          <div className="text-center">
            <Button
              onClick={onClose}
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground"
            >
              {translateOrFallback('usage.limitReached.later', 'usage.limitReached.later')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}