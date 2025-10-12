'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { getUsageDashboard } from '@/lib/api/usage';
import type { UsageDashboard } from '@/types/usage';

export function useUsage() {
  const queryClient = useQueryClient();

  const { data: usage, isLoading, error, ...query } = useQuery({
    queryKey: ['usage'],
    queryFn: getUsageDashboard,
    refetchInterval: 30000, // Refetch every 30 seconds
    staleTime: 10000,       // Consider data stale after 10 seconds
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const refreshUsage = () => {
    queryClient.invalidateQueries({ queryKey: ['usage'] });
  };

  // Listen for custom refresh events from other components
  useEffect(() => {
    const handleRefreshUsage = () => {
      refreshUsage();
    };

    window.addEventListener('refresh-usage', handleRefreshUsage);

    return () => {
      window.removeEventListener('refresh-usage', handleRefreshUsage);
    };
  }, [refreshUsage]);

  return {
    usage,
    isLoading,
    error,
    refreshUsage,
    ...query
  };
}