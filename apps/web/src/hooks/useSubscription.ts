'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { getProfile, type ProfileResponse } from '@/lib/api/user';

interface SubscriptionContextType {
  profile: ProfileResponse | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  isActiveSubscription: boolean;
  isTrialSubscription: boolean;
  isInactiveSubscription: boolean;
  trialDaysRemaining: number | null;
}

const SubscriptionContext = createContext<SubscriptionContextType | undefined>(undefined);

interface SubscriptionProviderProps {
  children: ReactNode;
}

export function SubscriptionProvider({ children }: SubscriptionProviderProps) {
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getProfile();
      setProfile(data);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load subscription status';
      setError(errorMessage);
      console.error('Subscription fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const isActiveSubscription = profile?.subscription_status === 'active';
  const isTrialSubscription = profile?.subscription_status === 'trial';
  const isInactiveSubscription = profile?.subscription_status === 'inactive';

  const trialDaysRemaining = (() => {
    if (!profile?.subscription_expires_at || profile.subscription_status !== 'trial') {
      return null;
    }

    const expirationDate = new Date(profile.subscription_expires_at);
    const now = new Date();

    const nowUtc = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      now.getUTCHours(),
      now.getUTCMinutes(),
      now.getUTCSeconds()
    );

    const expirationUtc = Date.UTC(
      expirationDate.getUTCFullYear(),
      expirationDate.getUTCMonth(),
      expirationDate.getUTCDate(),
      expirationDate.getUTCHours(),
      expirationDate.getUTCMinutes(),
      expirationDate.getUTCSeconds()
    );

    const msPerDay = 24 * 60 * 60 * 1000;
    const difference = expirationUtc - nowUtc;

    return Math.ceil(difference / msPerDay);
  })();

  const contextValue: SubscriptionContextType = {
    profile,
    isLoading,
    error,
    refetch: fetchProfile,
    isActiveSubscription,
    isTrialSubscription,
    isInactiveSubscription,
    trialDaysRemaining,
  };

  return (
    <SubscriptionContext.Provider value={contextValue}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (context === undefined) {
    throw new Error('useSubscription must be used within a SubscriptionProvider');
  }
  return context;
}