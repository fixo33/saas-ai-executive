'use client';

import { useCallback } from 'react';

export function useUsageRefresh() {
  const refreshUsage = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('refresh-usage'));
    }
  }, []);

  return { refreshUsage };
}