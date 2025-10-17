'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { createPortalSession } from '@/lib/api/stripe';
import { useToast } from '@/components/ui/use-toast';
import { StripeCheckoutButton } from './StripeCheckoutButton';

interface SubscriptionCardProps {
  user: {
    subscription_status: 'trial' | 'active' | 'inactive';
    subscription_expires_at: string | null;
    stripe_customer_id: string | null;
  };
  tenantLimits: {
    plan_type: 'trial' | 'premium';
    max_documents: number;
    max_messages_per_month: number;
  };
}

// Date formatting helper
function formatDate(dateString: string): string {
  if (!dateString) return 'N/A';

  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function SubscriptionCard({ user, tenantLimits }: SubscriptionCardProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleManageSubscription = async () => {
    setIsLoading(true);
    try {
      const { portal_url } = await createPortalSession(window.location.origin + '/profile');

      // Redirect to Stripe Customer Portal
      window.location.href = portal_url;
    } catch (error: any) {
      console.error('Failed to create portal session:', error);
      toast({
        title: 'Error',
        description: 'Failed to open subscription management. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const isPremium = tenantLimits.plan_type === 'premium';
  const isActive = user.subscription_status === 'active';
  const isCancelled = user.subscription_status === 'inactive';
  const isTrial = user.subscription_status === 'trial';

  return (
    <Card>
      <CardHeader>
        <CardTitle>Subscription Plan</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Plan Type */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Plan</span>
          <Badge variant={isPremium ? 'default' : 'secondary'}>
            {isPremium ? 'Premium' : 'Trial'}
          </Badge>
        </div>

        {/* Status */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Status</span>
          <Badge
            variant={
              isActive ? 'default' :
              isCancelled ? 'destructive' :
              'secondary'
            }
            className="capitalize"
          >
            {user.subscription_status}
          </Badge>
        </div>

        {/* Billing Cycle (Premium only) */}
        {isPremium && (
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Billing Cycle</span>
            <span className="text-sm">Monthly</span>
          </div>
        )}

        {/* Trial Expiry (Trial only) */}
        {isTrial && user.subscription_expires_at && (
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Trial Expires</span>
            <span className="text-sm">{formatDate(user.subscription_expires_at)}</span>
          </div>
        )}

        {/* Plan Benefits */}
        <div className="border-t pt-4 space-y-2">
          <p className="text-sm font-medium">Plan Benefits:</p>
          <ul className="text-sm space-y-1 list-disc list-inside">
            <li>{tenantLimits.max_documents} documents</li>
            <li>{tenantLimits.max_messages_per_month} messages per month</li>
          </ul>
        </div>

        {/* Cancellation Notice */}
        {isCancelled && (
          <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
            <p className="text-sm text-yellow-800">
              Subscription cancelled. Reactivate to continue using premium features.
            </p>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          {isPremium && user.stripe_customer_id ? (
            <Button
              onClick={handleManageSubscription}
              disabled={isLoading}
              className="w-full"
            >
              {isLoading ? 'Loading...' : 'Manage Subscription'}
            </Button>
          ) : (
            <StripeCheckoutButton className="w-full" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}