'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { UsageProgressCard } from './UsageProgressCard';
import { LimitWarningBanner } from './LimitWarningBanner';
import { LimitReachedModal } from './LimitReachedModal';
import type { UsageDashboard as UsageDashboardType } from '@/types/usage';

interface UsageDashboardProps {
  usage: UsageDashboardType;
  onUpgrade?: () => void;
  onContact?: () => void;
}

// Trial countdown component
function TrialCountdown({ daysRemaining }: { daysRemaining: number }) {
  const t = useTranslations();

  if (daysRemaining <= 0) {
    return (
      <Card className="border-red-200 bg-red-500/10">
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-red-500 font-medium">
              {t('usage.trial.expired')}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (daysRemaining <= 3) {
    return (
      <Card className="border-orange-200 bg-orange-500/10">
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-orange-500 font-medium">
              {t('usage.trial.expiringSoon', { days: daysRemaining })}
            </p>
            <Button
              variant="primary-glow"
              size="sm"
              className="mt-2"
              onClick={() => {/* Handle upgrade */}}
            >
              {t('usage.trial.upgradeNow')}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card variant="glass">
      <CardContent className="pt-6">
        <div className="text-center">
          <p className="text-muted-foreground">
            {t('usage.trial.daysRemaining', { days: daysRemaining })}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function UsageDashboard({ usage, onUpgrade, onContact }: UsageDashboardProps) {
  const t = useTranslations();
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);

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

  const toTitleCase = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

  const normalizeValue = (value: string | null | undefined) =>
    typeof value === 'string' && value.trim().length > 0 ? value : 'unknown';

  const unknownLabel = translateOrFallback('usage.common.unknown', 'Unknown');

  const buildUsageLabel = (
    namespace: 'planTypes' | 'subscriptionStatus',
    value: string | null | undefined
  ) => {
    const normalized = normalizeValue(value);
    const fallback = normalized === 'unknown' ? unknownLabel : toTitleCase(normalized);
    return translateOrFallback(`usage.${namespace}.${normalized}`, fallback);
  };

  const planLabel = buildUsageLabel('planTypes', usage.plan_type as string | null | undefined);

  const subscriptionLabel = buildUsageLabel(
    'subscriptionStatus',
    usage.subscription_status as string | null | undefined
  );

  const shouldShowTrialCountdown =
    usage.plan_type === 'trial' && typeof usage.days_until_trial_expiry === 'number';

  // Auto-open limit modal when limit is reached
  useEffect(() => {
    const hasLimitReached = usage.documents.percentage >= 1.0 || usage.messages.percentage >= 1.0;
    if (hasLimitReached) {
      setIsLimitModalOpen(true);
    }
  }, [usage]);

  const handleUpgrade = () => {
    onUpgrade?.();
  };

  const handleContact = () => {
    onContact?.();
  };

  const getPlanBadgeVariant = (planType: string) => {
    switch (planType) {
      case 'trial':
        return 'orange';
      case 'premium':
        return 'default';
      case 'enterprise':
        return 'outline';
      default:
        return 'secondary';
    }
  };

  return (
    <div className="space-y-6">
      {/* Warning Banner - appears at 80% usage */}
      <LimitWarningBanner usage={usage} />

      {/* Header with plan information */}
      <Card variant="glass">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold text-foreground">
              {t('usage.dashboard.title')}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant={getPlanBadgeVariant(usage.plan_type)}>
                {translateOrFallback(
                  'usage.dashboard.planBadge',
                  `${planLabel} Plan`,
                  { plan: planLabel }
                )}
              </Badge>
              <Badge
                variant={
                  usage.subscription_status === 'active' ? 'green' :
                  usage.subscription_status === 'trial' ? 'orange' : 'destructive'
                }
              >
                {translateOrFallback(
                  'usage.dashboard.statusBadge',
                  subscriptionLabel,
                  { status: subscriptionLabel }
                )}
              </Badge>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Usage Progress Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <UsageProgressCard
          key="documents-progress"
          type="documents"
          current={usage.documents.current}
          limit={usage.documents.limit}
          percentage={usage.documents.percentage}
        />
        <UsageProgressCard
          key="messages-progress"
          type="messages"
          current={usage.messages.current}
          limit={usage.messages.limit}
          percentage={usage.messages.percentage}
          resetDate={usage.usage_reset_date || null}
        />
      </div>

      {/* Trial Countdown - only for trial users */}
      {shouldShowTrialCountdown && (
        <TrialCountdown daysRemaining={usage.days_until_trial_expiry as number} />
      )}

      {/* Plan Information Card */}
      <Card variant="glass">
        <CardHeader>
          <CardTitle className="text-lg text-foreground">
            {t('usage.planDetails.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div key="plan-type">
              <span className="text-muted-foreground">
                {translateOrFallback('usage.planDetails.planType', 'Plan Type')}:{' '}
              </span>
              <span className="font-medium text-foreground">{planLabel}</span>
            </div>
            <div key="subscription-status">
              <span className="text-muted-foreground">
                {translateOrFallback('usage.planDetails.status', 'Status')}:{' '}
              </span>
              <span className="font-medium text-foreground">{subscriptionLabel}</span>
            </div>
          </div>

          {usage.plan_type === 'premium' && usage.usage_reset_date && (
            <div className="text-sm">
              <span className="text-muted-foreground">
                {translateOrFallback('usage.planDetails.nextReset', 'Next reset')}:{' '}
              </span>
              <span className="font-medium text-foreground">
                {usage.usage_reset_date!.toLocaleDateString()}
              </span>
            </div>
          )}

          <div className="pt-4 border-t">
            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={handleUpgrade} variant="primary-glow" className="flex-1">
                {translateOrFallback('usage.planDetails.upgrade', 'Upgrade')}
              </Button>
              <Button onClick={handleContact} variant="ghost-hover" className="flex-1">
                {translateOrFallback('usage.planDetails.contactSupport', 'Contact support')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Limit Reached Modal */}
      <LimitReachedModal
        usage={usage}
        isOpen={isLimitModalOpen}
        onClose={() => setIsLimitModalOpen(false)}
        onUpgrade={handleUpgrade}
        onContact={handleContact}
      />
    </div>
  );
}