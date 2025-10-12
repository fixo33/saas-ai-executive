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
  resetDate?: Date | null;
}

// Progress color coding function
function getProgressColor(percentage: number): string {
  if (percentage < 0.8) return 'bg-green-500';      // Green (<80%)
  if (percentage < 1.0) return 'bg-yellow-500';    // Yellow (80-99%)
  return 'bg-red-500';                              // Red (100%)
}

// Progress indicator styling
function getProgressVariant(percentage: number): 'default' | 'secondary' | 'destructive' {
  if (percentage < 0.8) return 'default';
  if (percentage < 1.0) return 'secondary';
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

  const percentageDisplay = Math.round(percentage * 100);
  const progressColor = getProgressColor(percentage);
  const progressVariant = getProgressVariant(percentage);

  // Format reset date for premium users
  const formatResetDate = (date: Date | null) => {
    if (!date) return null;
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric'
    });
  };

  // Calculate days until reset
  const getDaysUntilReset = (resetDate: Date | null) => {
    if (!resetDate) return null;
    const now = new Date();
    const diffTime = resetDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">
            {type === 'documents' ? 'Documents' : 'Messages'}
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
            <span>{current} used</span>
            <span>{limit === Infinity ? 'Unlimited' : limit}</span>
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
            {t('usage.resetsIn', {
              days: getDaysUntilReset(resetDate),
              date: formatResetDate(resetDate)
            })}
          </div>
        )}

        {/* Warning when near limit */}
        {percentage >= 0.8 && percentage < 1.0 && (
          <div className="text-sm text-yellow-600 bg-yellow-50 p-2 rounded">
            {t('usage.nearLimit', {
              type: type,
              remaining: limit - current
            })}
          </div>
        )}

        {/* Limit reached message */}
        {percentage >= 1.0 && (
          <div className="text-sm text-red-600 bg-red-50 p-2 rounded">
            {t('usage.limitReached', { type })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}