/**
 * Usage dashboard types for tracking user consumption and limits
 */

export interface UsageProgress {
  current: number;
  limit: number;
  percentage: number;
}

export interface UsageDashboard {
  tenant_id: string;
  plan_type: 'trial' | 'premium' | 'enterprise';
  documents: UsageProgress;
  messages: UsageProgress;
  subscription_status: 'trial' | 'active' | 'inactive';
  days_until_trial_expiry: number | null;
  // Additional fields from API
  usage_reset_date?: Date | string | null;
}

export interface UsageAlerts {
  hasWarning: boolean;
  hasLimitReached: boolean;
  warningType?: 'documents' | 'messages' | 'both';
  limitType?: 'documents' | 'messages' | 'both';
}