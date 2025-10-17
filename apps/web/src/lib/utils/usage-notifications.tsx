import { toast } from '@/components/ui/use-toast';
import React from 'react';

/**
 * Show usage limit warning toast notification
 * Only shows once per 24 hours per limit type
 *
 * @param limitType - Type of usage limit ('documents' or 'messages')
 * @param percentage - Current usage percentage (e.g., 80 for 80%)
 */
export function showUsageLimitWarning(
  limitType: 'documents' | 'messages',
  percentage: number
) {
  const storageKey = `usage-warning-${limitType}`;
  const lastShown = localStorage.getItem(storageKey);
  const now = Date.now();
  const oneDayMs = 24 * 60 * 60 * 1000;

  // Don't show if already shown in last 24 hours
  if (lastShown && now - parseInt(lastShown) < oneDayMs) {
    return;
  }

  const limitTypeText = limitType === 'documents' ? 'document uploads' : 'chat messages';

  toast({
    variant: 'warning',
    title: '⚠️ Usage Limit Warning',
    description: `You've used ${percentage}% of your ${limitTypeText} limit. Upgrade to Premium for unlimited access.`,
    duration: 10000, // 10 seconds
  });

  // Store timestamp to prevent showing again for 24 hours
  localStorage.setItem(storageKey, now.toString());
}

/**
 * Show trial expiration warning toast notification
 * Shows when trial is expiring within 3 days
 *
 * @param daysRemaining - Number of days remaining in trial
 */
export function showTrialExpirationWarning(daysRemaining: number) {
  const storageKey = 'trial-expiration-warning';
  const lastShown = localStorage.getItem(storageKey);
  const now = Date.now();
  const oneDayMs = 24 * 60 * 60 * 1000;

  // Don't show if already shown in last 24 hours
  if (lastShown && now - parseInt(lastShown) < oneDayMs) {
    return;
  }

  const message = daysRemaining === 0
    ? 'Your trial expires today! Upgrade to continue using the service.'
    : daysRemaining === 1
    ? 'Your trial expires tomorrow! Upgrade to continue using the service.'
    : `Your trial expires in ${daysRemaining} days. Upgrade to avoid interruption.`;

  toast({
    variant: 'warning',
    title: '🔔 Trial Expiration Notice',
    description: message,
    duration: 15000, // 15 seconds
  });

  // Store timestamp to prevent showing again for 24 hours
  localStorage.setItem(storageKey, now.toString());
}

/**
 * Show usage limit reached toast notification
 * Shows when user has reached 100% of their limit
 *
 * @param limitType - Type of usage limit ('documents' or 'messages')
 */
export function showUsageLimitReached(limitType: 'documents' | 'messages') {
  const limitTypeText = limitType === 'documents' ? 'document uploads' : 'chat messages';

  toast({
    variant: 'destructive',
    title: '🚫 Usage Limit Reached',
    description: `You've reached your ${limitTypeText} limit. Upgrade to Premium to continue.`,
    duration: 20000, // 20 seconds
  });
}