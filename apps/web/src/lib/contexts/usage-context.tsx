'use client';

import React, { createContext, useContext, useCallback } from 'react';

interface UsageContextType {
  refreshUsage: () => void;
}

const UsageContext = createContext<UsageContextType | undefined>(undefined);

export function UsageProvider({ children }: { children: React.ReactNode }) {
  const refreshUsage = useCallback(() => {
    // This will be implemented by consuming components using useUsage hook
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('refresh-usage'));
    }
  }, []);

  const value: UsageContextType = {
    refreshUsage,
  };

  return (
    <UsageContext.Provider value={value}>
      {children}
    </UsageContext.Provider>
  );
}

export function useUsageContext() {
  const context = useContext(UsageContext);
  if (context === undefined) {
    throw new Error('useUsageContext must be used within an UsageProvider');
  }
  return context;
}