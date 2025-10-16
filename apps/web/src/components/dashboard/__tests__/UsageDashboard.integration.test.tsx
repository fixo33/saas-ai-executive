/**
 * Integration tests for Usage Dashboard Components
 * These tests verify the components work correctly with different usage scenarios
 */

// Mock next-intl to avoid Jest configuration issues
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en',
}));

// Mock the API client to avoid network calls
jest.mock('@/lib/api/usage', () => ({
  getUsageDashboard: jest.fn(),
}));

// Mock React Query to avoid caching issues
jest.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    data: mockUsageData,
    isLoading: false,
    error: null,
    refreshUsage: jest.fn(),
  }),
  useQueryClient: () => ({
    invalidateQueries: jest.fn(),
  }),
}));

import React from 'react';
import { render, screen } from '@testing-library/react';
import { UsageDashboard } from '../UsageDashboard';
import { UsageProgressCard } from '../UsageProgressCard';
import { LimitWarningBanner } from '../LimitWarningBanner';
import { LimitReachedModal } from '../LimitReachedModal';
import type { UsageDashboard as UsageDashboardType } from '@/types/usage';

// Mock data for testing scenarios
const mockTrialUsage80Percent: UsageDashboardType = {
  tenant_id: 'test-tenant-123',
  plan_type: 'trial',
  subscription_status: 'trial',
  days_until_trial_expiry: 3,
  documents: { current: 12, limit: 15, percentage: 0.8 },
  messages: { current: 40, limit: 50, percentage: 0.8 },
  usage_reset_date: null,
};

const mockPremiumUsage85Percent: UsageDashboardType = {
  tenant_id: 'test-tenant-456',
  plan_type: 'premium',
  subscription_status: 'active',
  days_until_trial_expiry: null,
  documents: { current: 85, limit: 100, percentage: 0.85 },
  messages: { current: 850, limit: 1000, percentage: 0.85 },
  usage_reset_date: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
};

const mockLimitReached: UsageDashboardType = {
  tenant_id: 'test-tenant-789',
  plan_type: 'trial',
  subscription_status: 'trial',
  days_until_trial_expiry: 1,
  documents: { current: 15, limit: 15, percentage: 1.0 },
  messages: { current: 50, limit: 50, percentage: 1.0 },
  usage_reset_date: null,
};

const mockUsageData = mockTrialUsage80Percent; // Default mock for React Query

describe('UsageDashboard Integration', () => {
  it('renders usage dashboard with trial user at 80% usage', () => {
    render(
      <UsageDashboard
        usage={mockTrialUsage80Percent}
        onUpgrade={jest.fn()}
        onContact={jest.fn()}
      />
    );

    // Check basic dashboard elements
    expect(screen.getByText('usage.dashboard.title')).toBeInTheDocument();
    expect(screen.getByText('Trial Plan')).toBeInTheDocument();
    // Be more specific about which "Trial" element we want (plan badge)
    expect(screen.getAllByText('Trial')).toHaveLength(3); // Plan badge, subscription status, and trial countdown

    // Check usage cards are rendered
    expect(screen.getByText('Documents')).toBeInTheDocument();
    expect(screen.getByText('Messages')).toBeInTheDocument();

    // Check progress values
    expect(screen.getByText('12 used')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByText('40 used')).toBeInTheDocument();
    expect(screen.getByText('50')).toBeInTheDocument();
  });

  it('renders usage dashboard with premium user at 85% usage', () => {
    render(
      <UsageDashboard
        usage={mockPremiumUsage85Percent}
        onUpgrade={jest.fn()}
        onContact={jest.fn()}
      />
    );

    // Check premium-specific elements
    expect(screen.getByText('Premium Plan')).toBeInTheDocument();
    expect(screen.getAllByText('Active')).toHaveLength(2); // Status badge and subscription status
  });

  it('displays warning banner at 80% usage', () => {
    render(
      <UsageDashboard
        usage={mockTrialUsage80Percent}
        onUpgrade={jest.fn()}
        onContact={jest.fn()}
      />
    );

    // Warning banner should be visible - the component uses translation fallbacks
    expect(screen.getByText(/usage\.warning/)).toBeInTheDocument();
  });

  it('displays limit modal for users at 100% usage', () => {
    render(
      <UsageDashboard
        usage={mockLimitReached}
        onUpgrade={jest.fn()}
        onContact={jest.fn()}
      />
    );

    // Limit reached modal should be visible
    expect(screen.getByText('usage.limitReached.title')).toBeInTheDocument();
    expect(screen.getByText('usage.limitReached.upgrade')).toBeInTheDocument();
    expect(screen.getByText('usage.limitReached.contact')).toBeInTheDocument();
  });
});

describe('UsageProgressCard Component', () => {
  it('renders document usage card with correct values', () => {
    render(
      <UsageProgressCard
        type="documents"
        current={12}
        limit={15}
        percentage={0.8}
      />
    );

    expect(screen.getByText('Documents')).toBeInTheDocument();
    expect(screen.getByText('12 used')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();
  });

  it('renders message usage card with reset date', () => {
    const resetDate = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000);
    render(
      <UsageProgressCard
        type="messages"
        current={850}
        limit={1000}
        percentage={0.85}
        resetDate={resetDate}
      />
    );

    expect(screen.getByText('Messages')).toBeInTheDocument();
    expect(screen.getByText('850 used')).toBeInTheDocument();
    expect(screen.getByText('1000')).toBeInTheDocument();
    expect(screen.getByText('85%')).toBeInTheDocument();
  });

  it('displays warning for usage near limit', () => {
    render(
      <UsageProgressCard
        type="documents"
        current={12}
        limit={15}
        percentage={0.8}
      />
    );

    // The component shows the actual warning text instead of translation key in test environment
    expect(screen.getByText('Only 3 Documents remaining')).toBeInTheDocument();
  });

  it('displays limit reached message', () => {
    render(
      <UsageProgressCard
        type="documents"
        current={15}
        limit={15}
        percentage={1.0}
      />
    );

    expect(screen.getByText('Documents limit reached')).toBeInTheDocument();
  });
});

describe('LimitWarningBanner Component', () => {
  it('displays banner when documents at 80%', () => {
    const usage = {
      ...mockTrialUsage80Percent,
      messages: { current: 20, limit: 50, percentage: 0.4 },
    };

    render(<LimitWarningBanner usage={usage} />);

    expect(screen.getByText(/usage\.warning/)).toBeInTheDocument();
    expect(screen.getByText(/documents/)).toBeInTheDocument();
  });

  it('displays banner when messages at 80%', () => {
    const usage = {
      ...mockTrialUsage80Percent,
      documents: { current: 5, limit: 15, percentage: 0.33 },
    };

    render(<LimitWarningBanner usage={usage} />);

    expect(screen.getByText(/usage\.warning/)).toBeInTheDocument();
    expect(screen.getByText(/messages/)).toBeInTheDocument();
  });

  it('does not display banner when usage below 80%', () => {
    const usage = {
      ...mockTrialUsage80Percent,
      documents: { current: 5, limit: 15, percentage: 0.33 },
      messages: { current: 20, limit: 50, percentage: 0.4 },
    };

    render(<LimitWarningBanner usage={usage} />);

    // Warning banner should not be present
    expect(screen.queryByText(/usage\.warning/)).not.toBeInTheDocument();
  });
});

describe('LimitReachedModal Component', () => {
  it('opens modal when document limit reached', () => {
    const usage = {
      ...mockLimitReached,
      messages: { current: 25, limit: 50, percentage: 0.5 },
    };

    render(
      <LimitReachedModal
        usage={usage}
        isOpen={true}
        onClose={jest.fn()}
        onUpgrade={jest.fn()}
        onContact={jest.fn()}
      />
    );

    expect(screen.getByText('usage.limitReached.title')).toBeInTheDocument();
    // The component uses translation fallbacks in test environment
    expect(screen.getByText(/usage\.limitReached\.description\.single/)).toBeInTheDocument();
  });

  it('calls onUpgrade when upgrade button clicked', () => {
    const onUpgrade = jest.fn();
    const onClose = jest.fn();

    render(
      <LimitReachedModal
        usage={mockLimitReached}
        isOpen={true}
        onClose={onClose}
        onUpgrade={onUpgrade}
        onContact={jest.fn()}
      />
    );

    screen.getByText('usage.limitReached.upgrade').click();
    expect(onUpgrade).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('calls onContact when contact button clicked', () => {
    const onContact = jest.fn();
    const onClose = jest.fn();

    render(
      <LimitReachedModal
        usage={mockLimitReached}
        isOpen={true}
        onClose={onClose}
        onUpgrade={jest.fn()}
        onContact={onContact}
      />
    );

    screen.getByText('usage.limitReached.contact').click();
    expect(onContact).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
});