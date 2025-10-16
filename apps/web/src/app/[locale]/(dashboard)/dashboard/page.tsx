'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Dashboard Redirect Page - Story 7.3
 *
 * This page provides backward compatibility by redirecting
 * from /dashboard to /usage (the new location)
 */
export default function DashboardRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to the new usage page location
    router.replace('/usage');
  }, [router]);

  return (
    <div className="flex h-full items-center justify-center">
      <div className="text-center space-y-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
        <p className="text-muted-foreground">
          Redirecting to Usage & Limits...
        </p>
      </div>
    </div>
  );
}
