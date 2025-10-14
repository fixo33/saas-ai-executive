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

  const typeLabels: Record<'documents' | 'messages', string> = {
    documents: t('usage.labels.documents'),
    messages: t('usage.labels.messages')
  };

  const formatTypeList = (types: ('documents' | 'messages')[]) =>
    types.length === 2
      ? t('usage.labels.conjunction', {
          first: typeLabels.documents,
          second: typeLabels.messages
        })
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-red-600 flex items-center gap-2">
            <span className="text-2xl">🚫</span>
            {t('usage.limitReached.title')}
          </DialogTitle>
          <DialogDescription className="text-left">
            {limitTypes.length === 1 ? (
              t('usage.limitReached.description.single', {
                type: formatTypeList(limitTypes),
                current: limitTypes[0] === 'documents'
                  ? usage.documents.current
                  : usage.messages.current,
                limit: limitTypes[0] === 'documents'
                  ? usage.documents.limit
                  : usage.messages.limit
              })
            ) : (
              t('usage.limitReached.description.multiple', {
                documentsLabel: typeLabels.documents,
                messagesLabel: typeLabels.messages,
                documentsCurrent: usage.documents.current,
                documentsLimit: usage.documents.limit,
                messagesCurrent: usage.messages.current,
                messagesLimit: usage.messages.limit
              })
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Alert className="border-red-200 bg-red-50 text-red-800">
            <AlertDescription>
              {t('usage.limitReached.blocked', {
                types: formatTypeList(limitTypes)
              })}
            </AlertDescription>
          </Alert>

          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button
              onClick={handleUpgrade}
              className="flex-1"
              variant="default"
            >
              {t('usage.limitReached.upgrade')}
            </Button>
            <Button
              onClick={handleContact}
              variant="outline"
              className="flex-1"
            >
              {t('usage.limitReached.contact')}
            </Button>
          </div>

          <div className="text-center">
            <Button
              onClick={onClose}
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
            >
              {t('usage.limitReached.later')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}