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
      <Card className="border-red-200 bg-red-50">
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-red-800 font-medium">
              {t('usage.trial.expired')}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (daysRemaining <= 3) {
    return (
      <Card className="border-orange-200 bg-orange-50">
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-orange-800 font-medium">
              {t('usage.trial.expiringSoon', { days: daysRemaining })}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 border-orange-300 text-orange-800 hover:bg-orange-100"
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
    <Card>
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

  const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

  const translateOrFallback = (key: string, fallback: string) =>
    typeof t.has === 'function' && t.has(key) ? t(key as any) : fallback;

  const planLabel = translateOrFallback(
    `usage.planTypes.${usage.plan_type}`,
    capitalize(usage.plan_type)
  );

  const subscriptionLabel = translateOrFallback(
    `usage.subscriptionStatus.${usage.subscription_status}`,
    capitalize(usage.subscription_status)
  );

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
        return 'secondary';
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
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold">
              {t('usage.dashboard.title')}
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant={getPlanBadgeVariant(usage.plan_type)}>
                {t('usage.dashboard.planBadge', { plan: planLabel })}
              </Badge>
              <Badge
                variant={usage.subscription_status === 'active' ? 'default' : 'secondary'}
              >
                {t('usage.dashboard.statusBadge', { status: subscriptionLabel })}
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
      {usage.plan_type === 'trial' && usage.days_until_trial_expiry !== null && (
        <TrialCountdown daysRemaining={usage.days_until_trial_expiry} />
      )}

      {/* Plan Information Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {t('usage.planDetails.title')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div key="plan-type">
              <span className="text-muted-foreground">{t('usage.planDetails.planType')}: </span>
              <span className="font-medium">{planLabel}</span>
            </div>
            <div key="subscription-status">
              <span className="text-muted-foreground">{t('usage.planDetails.status')}: </span>
              <span className="font-medium">{subscriptionLabel}</span>
            </div>
          </div>

          {usage.plan_type === 'premium' && usage.usage_reset_date && (
            <div className="text-sm">
              <span className="text-muted-foreground">{t('usage.planDetails.nextReset')}: </span>
              <span className="font-medium">
                {usage.usage_reset_date.toLocaleDateString()}
              </span>
            </div>
          )}

          <div className="pt-4 border-t">
            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={handleUpgrade} variant="default" className="flex-1">
                {t('usage.planDetails.upgrade')}
              </Button>
              <Button onClick={handleContact} variant="outline" className="flex-1">
                {t('usage.planDetails.contactSupport')}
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