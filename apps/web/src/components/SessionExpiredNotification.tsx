'use client';

import { useEffect } from 'react';
import { toast } from '@/lib/hooks/use-toast';

/**
 * Session Expired Notification Component
 *
 * Listens for custom 'sessionExpired' event dispatched by session-handler.ts
 * Displays a toast notification to inform the user their session has expired
 * and they need to log in again.
 *
 * This component should be added to the root layout so it's globally available.
 */
export function SessionExpiredNotification() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleSessionExpired = () => {
      toast({
        title: 'Session Expired',
        description: 'Your session has expired. Please log in again.',
        variant: 'destructive',
      });
    };

    window.addEventListener('sessionExpired', handleSessionExpired);
    return () => window.removeEventListener('sessionExpired', handleSessionExpired);
  }, []);

  // This component doesn't render anything, it just listens for events
  return null;
}
