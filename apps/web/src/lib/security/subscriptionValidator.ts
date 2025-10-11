import { ProfileResponse } from '@/lib/api/user';

export interface SubscriptionValidationResult {
  isValid: boolean;
  canAccessChat: boolean;
  requiresUpgrade: boolean;
  daysRemaining: number | null;
  status: 'active' | 'trial' | 'inactive' | 'expired';
  message?: string;
}

export function validateSubscriptionStatus(profile: ProfileResponse | null): SubscriptionValidationResult {
  // If no profile data, we cannot validate - deny access for security
  if (!profile) {
    return {
      isValid: false,
      canAccessChat: false,
      requiresUpgrade: true,
      daysRemaining: null,
      status: 'inactive',
      message: 'Unable to verify subscription status. Please log in again.'
    };
  }

  const { subscription_status, subscription_expires_at } = profile;

  // Active subscriptions have full access
  if (subscription_status === 'active') {
    return {
      isValid: true,
      canAccessChat: true,
      requiresUpgrade: false,
      daysRemaining: null,
      status: 'active'
    };
  }

  // Inactive subscriptions are blocked
  if (subscription_status === 'inactive') {
    return {
      isValid: false,
      canAccessChat: false,
      requiresUpgrade: true,
      daysRemaining: null,
      status: 'inactive',
      message: 'Your subscription is inactive. Please contact support to reactivate your account.'
    };
  }

  // Trial subscriptions need date validation
  if (subscription_status === 'trial') {
    if (!subscription_expires_at) {
      // Trial without expiration date - treat as suspicious but allow temporarily
      console.warn('Trial subscription without expiration date detected:', {
        userId: profile.id,
        timestamp: new Date().toISOString()
      });

      return {
        isValid: true,
        canAccessChat: true,
        requiresUpgrade: false,
        daysRemaining: null,
        status: 'trial',
        message: 'Trial status detected. Please contact support if you believe this is an error.'
      };
    }

    const now = new Date();
    const expirationDate = new Date(subscription_expires_at);

    // Use UTC comparison for consistency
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
    const daysRemaining = Math.ceil(difference / msPerDay);

    // Expired trial
    if (daysRemaining <= 0) {
      return {
        isValid: false,
        canAccessChat: false,
        requiresUpgrade: true,
        daysRemaining: 0,
        status: 'expired',
        message: 'Your trial has expired. Please upgrade to continue using the service.'
      };
    }

    // Active trial with days remaining
    return {
      isValid: true,
      canAccessChat: true,
      requiresUpgrade: daysRemaining <= 3, // Show upgrade prompt in last 3 days
      daysRemaining,
      status: 'trial',
      message: daysRemaining <= 3
        ? `Your trial expires in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}. Upgrade now to continue using the service.`
        : undefined
    };
  }

  // Unknown subscription status - deny access for security
  console.error('Unknown subscription status detected:', {
    userId: profile.id,
    status: subscription_status,
    timestamp: new Date().toISOString()
  });

  return {
    isValid: false,
    canAccessChat: false,
    requiresUpgrade: true,
    daysRemaining: null,
    status: 'inactive',
    message: 'Invalid subscription status. Please contact support.'
  };
}

export function checkServerSubscriptionValidation(apiResponse: any): SubscriptionValidationResult {
  try {
    // Check if the API response contains subscription validation data
    if (apiResponse?.subscriptionValidation) {
      return apiResponse.subscriptionValidation as SubscriptionValidationResult;
    }

    // Check for subscription-related error codes
    if (apiResponse?.error?.code) {
      const errorCode = apiResponse.error.code;

      if (errorCode === 'SUBSCRIPTION_REQUIRED' || errorCode === 'SUBSCRIPTION_EXPIRED') {
        return {
          isValid: false,
          canAccessChat: false,
          requiresUpgrade: true,
          daysRemaining: null,
          status: 'inactive',
          message: apiResponse.error.message || 'Subscription required to access this feature.'
        };
      }

      if (errorCode === 'TRIAL_EXPIRED') {
        return {
          isValid: false,
          canAccessChat: false,
          requiresUpgrade: true,
          daysRemaining: 0,
          status: 'expired',
          message: apiResponse.error.message || 'Your trial has expired.'
        };
      }
    }

    // No specific subscription validation in response
    return {
      isValid: true,
      canAccessChat: true,
      requiresUpgrade: false,
      daysRemaining: null,
      status: 'active'
    };
  } catch (error) {
    console.error('Error validating server subscription response:', error);

    // On validation error, deny access for security
    return {
      isValid: false,
      canAccessChat: false,
      requiresUpgrade: true,
      daysRemaining: null,
      status: 'inactive',
      message: 'Unable to validate subscription. Please try again.'
    };
  }
}