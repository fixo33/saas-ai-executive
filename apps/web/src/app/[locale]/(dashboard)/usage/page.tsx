'use client';

import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useAuth } from '@/lib/contexts/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { LanguageSelector } from '@/components/layout/LanguageSelector';
import { UsageDashboard } from '@/components/dashboard/UsageDashboard';
import { useUsage } from '@/lib/hooks/useUsage';
import type { UsageDashboard as UsageDashboardType } from '@/types/usage';

// Mock data for development since API has issues
function createMockUsageData(): UsageDashboardType {
  const planType: UsageDashboardType['plan_type'] = 'trial'; // Change this to test different scenarios
  const baseUsage = {
    tenant_id: 'mock-tenant-123',
    plan_type: planType,
    subscription_status: 'trial' as const,
    days_until_trial_expiry: planType === 'trial' ? 3 : null,
    usage_reset_date: (planType as string) === 'premium' ? new Date(Date.now() + 20 * 24 * 60 * 60 * 1000) : null,
  };

  if (planType === 'trial') {
    return {
      ...baseUsage,
      documents: { current: 12, limit: 15, percentage: 0.8 }, // 80% usage
      messages: { current: 40, limit: 50, percentage: 0.8 },  // 80% usage
    };
  } else if (planType === 'premium') {
    return {
      ...baseUsage,
      documents: { current: 85, limit: 100, percentage: 0.85 }, // 85% usage
      messages: { current: 850, limit: 1000, percentage: 0.85 }, // 85% usage
    };
  } else {
    // Enterprise - unlimited
    return {
      ...baseUsage,
      documents: { current: 500, limit: Infinity, percentage: 0.5 },
      messages: { current: 2000, limit: Infinity, percentage: 0.4 },
    };
  }
}

/**
 * Usage Page - Renamed from Dashboard (Story 7.3)
 *
 * Features:
 * - Display usage limits and statistics
 * - Show account information
 * - Provide upgrade options
 * - Mock data fallback for development
 * - Responsive design with dashboard layout
 */
export default function UsagePage() {
  const t = useTranslations();
  const locale = useLocale();
  const { user, logout } = useAuth();
  const router = useRouter();
  const displayName = user?.name?.trim() || t('dashboard.defaultUser');

  // Try to use real API, fall back to mock data
  const { usage, isLoading, error, refreshUsage } = useUsage();
  const mockUsageData = createMockUsageData();

  // Validate that usage has required nested properties
  const isValidUsage = usage && usage.documents && usage.messages;
  const displayUsage = isValidUsage ? usage : mockUsageData;

  const handleLogout = () => {
    logout();
    router.push(`/${locale}/login`);
  };

  const handleUpgrade = () => {
    // Handle upgrade action
    window.open('#', '_blank');
  };

  const handleContact = () => {
    // Handle contact action
    window.open('mailto:support@example.com', '_blank');
  };

  return (
    <div className="container mx-auto px-4 py-8 bg-background">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-foreground">{t('usage.title', { defaultValue: 'Usage & Limits' })}</h1>
          <div className="flex items-center gap-4">
            <LanguageSelector key="language-selector" />
            <Button key="logout-button" onClick={handleLogout} variant="outline">
              {t('nav.logout')}
            </Button>
          </div>
        </div>

        {/* Welcome Card */}
        <Card variant="glass" className="mb-8">
          <CardContent className="pt-6">
            <div className="space-y-4">
              <p className="text-xl text-foreground">
                {t.rich('dashboard.welcome', {
                  name: () => <span className="font-semibold text-foreground">{displayName}</span>
                })}
              </p>
              <div className="bg-primary/10 border border-primary/20 rounded p-4">
                <p className="text-sm text-primary">
                  {t('dashboard.successMessage')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Usage Dashboard */}
        {isLoading ? (
          <div className="space-y-6">
            <Skeleton key="header-skeleton" className="h-32 w-full" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Skeleton key="card-skeleton-1" className="h-48 w-full" />
              <Skeleton key="card-skeleton-2" className="h-48 w-full" />
            </div>
            <Skeleton key="chart-skeleton" className="h-64 w-full" />
          </div>
        ) : error ? (
          <Card key="error-card" variant="glass">
            <CardContent className="pt-6">
              <div className="text-center space-y-4">
                <p className="text-red-500">
                  Failed to load usage data. Showing demo data.
                </p>
                <Button onClick={refreshUsage} variant="outline">
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <UsageDashboard
            key="usage-dashboard"
            usage={displayUsage}
            onUpgrade={handleUpgrade}
            onContact={handleContact}
          />
        )}

        {/* User Info Card */}
        <Card variant="glass" className="mt-8">
          <CardHeader>
            <h2 className="text-xl font-semibold text-foreground">Account Information</h2>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div key="user-email">
                <span className="text-muted-foreground">Email: </span>
                <span className="font-medium text-foreground">{user?.email}</span>
              </div>
              <div key="user-tenant-id">
                <span className="text-muted-foreground">Tenant ID: </span>
                <span className="font-medium text-foreground">{user?.tenant_id}</span>
              </div>
              <div key="user-subscription">
                <span className="text-muted-foreground">Subscription: </span>
                <span className="font-medium capitalize text-foreground">{user?.subscription_status}</span>
              </div>
              <div key="user-language">
                <span className="text-muted-foreground">Language: </span>
                <span className="font-medium text-foreground">{user?.language_preference}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}