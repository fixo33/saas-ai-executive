'use client';

import { Badge } from '@/components/ui/badge';
import { useTranslations } from 'next-intl';

interface SubscriptionStatusBadgeProps {
  status: 'trial' | 'active' | 'inactive';
}

export function SubscriptionStatusBadge({ status }: SubscriptionStatusBadgeProps) {
  const t = useTranslations('profile.subscription');

  const variant = status === 'active' ? 'default' :
                  status === 'trial' ? 'secondary' :
                  'destructive';

  const label = t(status);

  return <Badge variant={variant}>{label}</Badge>;
}