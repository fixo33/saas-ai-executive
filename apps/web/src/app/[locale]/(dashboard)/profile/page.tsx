'use client';

import { useState, useEffect } from 'react';
import { useTranslations, useFormatter } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { SubscriptionStatusBadge, TrialCountdown } from '@/components/dashboard';
import { SubscriptionLoadingState } from '@/components/loading';
import { SubscriptionErrorBoundary } from '@/components/error';
import { StripeCheckoutButton } from '@/components/payment/StripeCheckoutButton';
import { SubscriptionCard } from '@/components/payment/SubscriptionCard';
import { useSubscription } from '@/hooks/useSubscription';
import { updateProfile, type ProfileResponse } from '@/lib/api/user';
import { getUsageDashboard } from '@/lib/api/usage';
import type { UsageDashboard } from '@/types/usage';

export default function ProfilePage() {
  const t = useTranslations('profile');
  const tCommon = useTranslations('common');
  const format = useFormatter();
  const router = useRouter();
  const { profile, isLoading, error, refetch } = useSubscription();
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [usageData, setUsageData] = useState<UsageDashboard | null>(null);
  const [usageLoading, setUsageLoading] = useState(true);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      fetchUsageData();
    }
  }, [profile]);

  const fetchUsageData = async () => {
    try {
      setUsageLoading(true);
      const data = await getUsageDashboard();
      // Validate that the data has the expected structure
      if (data && data.documents && data.messages) {
        setUsageData(data);
      } else {
        console.warn('Usage data is missing expected properties:', data);
        setUsageData(null);
      }
    } catch (error) {
      console.error('Failed to fetch usage data:', error);
      setUsageData(null);
    } finally {
      setUsageLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage('');
    setLoading(true);

    try {
      const updatedProfile = await updateProfile(name);
      // Update subscription context to reflect changes
      await refetch();
      setSuccessMessage(t('success.updated'));
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : t('errors.updateFailed');
      console.error('Profile update failed:', err);
    } finally {
      setLoading(false);
    }
  };

  if (isLoading || usageLoading) {
    return (
      <div className="container mx-auto py-8 bg-background">
        <SubscriptionLoadingState />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="container mx-auto py-8 bg-background">
        <Card variant="glass" className="max-w-2xl mx-auto">
          <CardContent className="py-8">
            <p className="text-red-500">{error}</p>
            <Button
              variant="ghost"
              onClick={refetch}
              className="mt-4"
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="container mx-auto py-8 bg-background">
        <div className="text-foreground">{tCommon('loading')}</div>
      </div>
    );
  }

  return (
    <SubscriptionErrorBoundary>
      <div className="container mx-auto py-8 bg-background space-y-6">
        {/* User Info Section */}
        <Card variant="glass" className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="text-foreground">{t('title')}</CardTitle>
          </CardHeader>
          <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Read-only fields */}
            <div>
              <Label className="text-foreground">{t('form.email')}</Label>
              <Input value={profile.email} disabled />
            </div>

            <div>
              <Label className="text-foreground">{t('form.company')}</Label>
              <Input value={profile.company_name} disabled />
            </div>

            <div>
              <Label htmlFor="accountCreated" className="text-foreground">{t('form.accountCreated')}</Label>
              <Input
                id="accountCreated"
                value={format.dateTime(new Date(profile.created_at), {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
                disabled
              />
            </div>

            {/* Subscription Status Section */}
            <div className="space-y-3">
              <Label className="text-foreground">{t('subscription.title')}</Label>
              <div className="flex items-center gap-2">
                <SubscriptionStatusBadge status={profile.subscription_status} />
              </div>

              {profile.subscription_status === 'trial' && profile.subscription_expires_at && (
                <TrialCountdown expiresAt={profile.subscription_expires_at} />
              )}

              {profile.subscription_status === 'trial' && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    {t('subscription.trialMessage')}
                  </p>
                  <StripeCheckoutButton variant="outline" size="sm" />
                </div>
              )}

              {profile.subscription_status === 'inactive' && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">
                    {t('subscription.inactiveMessage')}
                  </p>
                  <div className="flex gap-2">
                    <StripeCheckoutButton variant="outline" size="sm" />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => router.push('/contact')}
                    >
                      {t('subscription.contactSupport')}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Editable field */}
            <div>
              <Label htmlFor="name" className="text-foreground">{t('form.name')}</Label>
              <Input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {/* Error/Success messages */}
            {error && <p className="text-red-500 text-sm">{error}</p>}
            {successMessage && (
              <p className="text-green-500 text-sm">{successMessage}</p>
            )}

            {/* Submit button */}
            <Button type="submit" disabled={loading} variant="default">
              {loading ? t('actions.saving') : t('actions.save')}
            </Button>
          </form>
          </CardContent>
        </Card>

        {/* Subscription Section */}
        {usageData && profile && usageData.documents && usageData.messages && (
          <SubscriptionCard
            user={{
              subscription_status: profile.subscription_status,
              subscription_expires_at: profile.subscription_expires_at
                ? (profile.subscription_expires_at instanceof Date
                    ? profile.subscription_expires_at.toISOString()
                    : profile.subscription_expires_at)
                : null,
              stripe_customer_id: profile.stripe_customer_id,
            }}
            tenantLimits={{
              plan_type: (usageData.plan_type === 'enterprise' ? 'premium' : usageData.plan_type) || 'trial',
              max_documents: usageData.documents?.limit || 0,
              max_messages_per_month: usageData.messages?.limit || 0,
            }}
          />
        )}
      </div>
    </SubscriptionErrorBoundary>
  );
}
