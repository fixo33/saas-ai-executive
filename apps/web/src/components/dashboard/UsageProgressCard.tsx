'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import type { UsageProgress } from '@/types/usage';

interface UsageProgressCardProps {
  type: 'documents' | 'messages';
  current: number;
  limit: number;
  percentage: number;
  resetDate?: Date | string | null;
}

// Progress color coding function
function getProgressColor(percentage: number): string {
  if (percentage <= 0.5) return 'bg-emerald-500';    // Green (0-50%)
  if (percentage <= 0.8) return 'bg-primary';       // Blue (50-80%)
  if (percentage < 1.0) return 'bg-orange-500';      // Orange (80-100%)
  return 'bg-red-500';                              // Red (100%)
}

// Progress indicator styling
function getProgressVariant(percentage: number): 'default' | 'secondary' | 'destructive' | 'orange' | 'green' {
  if (percentage <= 0.5) return 'green';
  if (percentage <= 0.8) return 'default';
  if (percentage < 1.0) return 'orange';
  return 'destructive';
}

export function UsageProgressCard({
  type,
  current,
  limit,
  percentage,
  resetDate
}: UsageProgressCardProps) {
  const t = useTranslations();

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

  const percentageDisplay = Math.round(percentage * 100);
  const progressColor = getProgressColor(percentage);
  const progressVariant = getProgressVariant(percentage);

  // Format reset date for premium users
  const formatResetDate = (date: Date | string | null) => {
    if (!date) return null;
    const dateObj = date instanceof Date ? date : new Date(date);
    return dateObj.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric'
    });
  };

  // Calculate days until reset
  const getDaysUntilReset = (resetDate: Date | string | null) => {
    if (!resetDate) return null;
    const now = new Date();
    // Handle both Date objects and ISO string dates from API
    const resetDateObj = resetDate instanceof Date ? resetDate : new Date(resetDate);
    const diffTime = resetDateObj.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const typeLabels: Record<typeof type, string> = {
    documents: translateOrFallback('usage.labels.documents', 'Documents'),
    messages: translateOrFallback('usage.labels.messages', 'Messages')
  };

  const daysUntilReset = getDaysUntilReset(resetDate ?? null);
  const resetDisplayDate = formatResetDate(resetDate ?? null);

  return (
    <Card variant="glass">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-foreground">
            {typeLabels[type]}
          </CardTitle>
          <Badge variant={progressVariant}>
            {percentageDisplay}%
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress bar with custom color */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>
              {translateOrFallback('usage.progress.used', `${current} used`, {
                count: current
              })}
            </span>
            <span>
              {limit === Infinity
                ? translateOrFallback('usage.progress.unlimited', 'Unlimited')
                : translateOrFallback('usage.progress.limit', `${limit}`, { value: limit })}
            </span>
          </div>
          <div className="relative">
            <Progress
              value={percentageDisplay}
              className="h-2"
            />
            {/* Custom progress indicator with color */}
            <div
              className="absolute top-0 left-0 h-2 rounded-full transition-all duration-300 ease-in-out"
              style={{
                width: `${percentageDisplay}%`,
                backgroundColor: progressColor
              }}
            />
          </div>
        </div>

        {/* Reset information for premium users */}
        {type === 'messages' && resetDate && (
          <div className="text-sm text-muted-foreground">
            {t('usage.progress.resetsIn', {
              days: daysUntilReset ?? 0,
              date: resetDisplayDate ?? ''
            })}
          </div>
        )}

        {/* Warning when near limit */}
        {percentage >= 0.8 && percentage < 1.0 && (
          <div className="text-sm text-orange-500 bg-orange-500/10 border border-orange-200 p-2 rounded">
            {translateOrFallback(
              'usage.progress.nearLimit',
              `Only ${limit - current} ${typeLabels[type]} remaining`,
              {
                type: typeLabels[type],
                remaining: limit - current
              }
            )}
          </div>
        )}

        {/* Limit reached message */}
        {percentage >= 1.0 && (
          <div className="text-sm text-red-500 bg-red-500/10 border border-red-200 p-2 rounded">
            {translateOrFallback(
              'usage.progress.limitReached',
              `${typeLabels[type]} limit reached`,
              {
                type: typeLabels[type]
              }
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}