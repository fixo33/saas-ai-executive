'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import type { UsageDashboard } from '@/types/usage';

interface LimitWarningBannerProps {
  usage: UsageDashboard;
}

// Check if any usage category is at warning level (80-99%)
function hasWarningUsage(usage: UsageDashboard): boolean {
  return (
    (usage.documents.percentage >= 0.8 && usage.documents.percentage < 1.0) ||
    (usage.messages.percentage >= 0.8 && usage.messages.percentage < 1.0)
  );
}

// Determine which types are at warning level
function getWarningTypes(usage: UsageDashboard): ('documents' | 'messages')[] {
  const warningTypes: ('documents' | 'messages')[] = [];

  if (usage.documents.percentage >= 0.8 && usage.documents.percentage < 1.0) {
    warningTypes.push('documents');
  }

  if (usage.messages.percentage >= 0.8 && usage.messages.percentage < 1.0) {
    warningTypes.push('messages');
  }

  return warningTypes;
}

export function LimitWarningBanner({ usage }: LimitWarningBannerProps) {
  const t = useTranslations();

  const hasWarning = hasWarningUsage(usage);
  const warningTypes = getWarningTypes(usage);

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

  if (!hasWarning) {
    return null;
  }

  return (
    <Alert className="border-yellow-200 bg-yellow-50 text-yellow-800">
      <div className="flex items-center gap-2">
        <span className="text-lg">⚠️</span>
        <div className="flex-1">
          <AlertDescription className="text-sm font-medium">
            {warningTypes.length === 1 ? (
              // Single warning
              t('usage.warning.single', {
                type: formatTypeList(warningTypes),
                remaining: warningTypes[0] === 'documents'
                  ? usage.documents.limit - usage.documents.current
                  : usage.messages.limit - usage.messages.current
              })
            ) : (
              // Multiple warnings
              t('usage.warning.multiple', {
                documentsLabel: typeLabels.documents,
                messagesLabel: typeLabels.messages,
                documentsRemaining: usage.documents.limit - usage.documents.current,
                messagesRemaining: usage.messages.limit - usage.messages.current
              })
            )}
          </AlertDescription>
        </div>
        <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
          {Math.round(Math.max(
            usage.documents.percentage,
            usage.messages.percentage
          ) * 100)}%
        </Badge>
      </div>
    </Alert>
  );
}