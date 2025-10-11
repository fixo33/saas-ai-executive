import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { SubscriptionProvider, useSubscription } from '../useSubscription';
import * as userApi from '@/lib/api/user';

// Mock the user API
jest.mock('@/lib/api/user');
const mockGetProfile = userApi.getProfile as jest.MockedFunction<typeof userApi.getProfile>;

// Mock console.error to avoid noise in tests
const originalError = console.error;
beforeAll(() => {
  console.error = jest.fn();
});

afterAll(() => {
  console.error = originalError;
});

describe('useSubscription', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <SubscriptionProvider>{children}</SubscriptionProvider>
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('initializes with loading state', () => {
    mockGetProfile.mockImplementation(() => new Promise(() => {})); // Never resolves

    const { result } = renderHook(() => useSubscription(), { wrapper });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.profile).toBe(null);
    expect(result.current.error).toBe(null);
    expect(result.current.isActiveSubscription).toBe(false);
    expect(result.current.isTrialSubscription).toBe(false);
    expect(result.current.isInactiveSubscription).toBe(false);
    expect(result.current.trialDaysRemaining).toBe(null);
  });

  it('loads profile data successfully', async () => {
    const mockProfile = {
      id: 'user123',
      email: 'test@example.com',
      name: 'Test User',
      tenant_id: 'tenant123',
      company_name: 'Test Company',
      subscription_status: 'active' as const,
      subscription_expires_at: null,
      language_preference: 'en' as const,
      created_at: new Date('2025-01-01'),
    };

    mockGetProfile.mockResolvedValue(mockProfile);

    const { result } = renderHook(() => useSubscription(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.profile).toEqual(mockProfile);
    expect(result.current.error).toBe(null);
    expect(result.current.isActiveSubscription).toBe(true);
    expect(result.current.isTrialSubscription).toBe(false);
    expect(result.current.isInactiveSubscription).toBe(false);
    expect(result.current.trialDaysRemaining).toBe(null);
  });

  it('handles trial subscription with countdown', async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 5);

    const mockProfile = {
      id: 'user123',
      email: 'test@example.com',
      name: 'Test User',
      tenant_id: 'tenant123',
      company_name: 'Test Company',
      subscription_status: 'trial' as const,
      subscription_expires_at: futureDate,
      language_preference: 'en' as const,
      created_at: new Date('2025-01-01'),
    };

    mockGetProfile.mockResolvedValue(mockProfile);

    const { result } = renderHook(() => useSubscription(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isActiveSubscription).toBe(false);
    expect(result.current.isTrialSubscription).toBe(true);
    expect(result.current.isInactiveSubscription).toBe(false);
    expect(result.current.trialDaysRemaining).toBeGreaterThanOrEqual(4);
    expect(result.current.trialDaysRemaining).toBeLessThanOrEqual(6);
  });

  it('handles inactive subscription', async () => {
    const mockProfile = {
      id: 'user123',
      email: 'test@example.com',
      name: 'Test User',
      tenant_id: 'tenant123',
      company_name: 'Test Company',
      subscription_status: 'inactive' as const,
      subscription_expires_at: null,
      language_preference: 'en' as const,
      created_at: new Date('2025-01-01'),
    };

    mockGetProfile.mockResolvedValue(mockProfile);

    const { result } = renderHook(() => useSubscription(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.isActiveSubscription).toBe(false);
    expect(result.current.isTrialSubscription).toBe(false);
    expect(result.current.isInactiveSubscription).toBe(true);
    expect(result.current.trialDaysRemaining).toBe(null);
  });

  it('handles API errors gracefully', async () => {
    const errorMessage = 'Failed to load profile';
    mockGetProfile.mockRejectedValue(new Error(errorMessage));

    const { result } = renderHook(() => useSubscription(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.profile).toBe(null);
    expect(result.current.error).toBe(errorMessage);
    expect(console.error).toHaveBeenCalledWith('Subscription fetch error:', expect.any(Error));
  });

  it('provides refetch function', async () => {
    const mockProfile = {
      id: 'user123',
      email: 'test@example.com',
      name: 'Test User',
      tenant_id: 'tenant123',
      company_name: 'Test Company',
      subscription_status: 'active' as const,
      subscription_expires_at: null,
      language_preference: 'en' as const,
      created_at: new Date('2025-01-01'),
    };

    mockGetProfile.mockResolvedValue(mockProfile);

    const { result } = renderHook(() => useSubscription(), { wrapper });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockGetProfile).toHaveBeenCalledTimes(1);

    // Call refetch
    await result.current.refetch();

    expect(mockGetProfile).toHaveBeenCalledTimes(2);
  });

  it('throws error when used outside provider', () => {
    const { result } = renderHook(() => useSubscription());

    expect(result.error).toEqual(
      new Error('useSubscription must be used within a SubscriptionProvider')
    );
  });
});