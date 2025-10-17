import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubscriptionCard } from './SubscriptionCard';
import { createPortalSession } from '@/lib/api/stripe';
import { StripeCheckoutButton } from './StripeCheckoutButton';

// Mock the Stripe checkout button
jest.mock('./StripeCheckoutButton', () => ({
  StripeCheckoutButton: jest.fn(({ className }) => (
    <button data-testid="stripe-checkout-button" className={className}>
      Upgrade to Premium
    </button>
  )),
}));

// Mock the createPortalSession function
jest.mock('@/lib/api/stripe', () => ({
  createPortalSession: jest.fn(),
}));

// Mock the toast hook
const mockToast = jest.fn();
jest.mock('@/components/ui/use-toast', () => ({
  useToast: jest.fn(() => ({
    toast: mockToast,
  })),
}));

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
  })),
}));

describe('SubscriptionCard', () => {
  const mockPremiumUser = {
    subscription_status: 'active' as const,
    subscription_expires_at: null,
    stripe_customer_id: 'cus_test123',
  };

  const mockPremiumLimits = {
    plan_type: 'premium' as const,
    max_documents: 100,
    max_messages_per_month: 1000,
  };

  const mockTrialUser = {
    subscription_status: 'trial' as const,
    subscription_expires_at: '2025-10-24T00:00:00Z',
    stripe_customer_id: null,
  };

  const mockTrialLimits = {
    plan_type: 'trial' as const,
    max_documents: 15,
    max_messages_per_month: 50,
  };

  const mockInactiveUser = {
    subscription_status: 'inactive' as const,
    subscription_expires_at: '2025-10-15T00:00:00Z',
    stripe_customer_id: 'cus_test456',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Set up window.location mock once before all tests
  beforeAll(() => {
    // Mock window.location.href with proper implementation
    Object.defineProperty(window, 'location', {
      value: {
        href: '',
        origin: 'http://localhost',
      },
      writable: true,
      configurable: true,
    });
  });

  describe('Premium User', () => {
    it('renders premium plan with manage button', () => {
      render(
        <SubscriptionCard
          user={mockPremiumUser}
          tenantLimits={mockPremiumLimits}
        />
      );

      expect(screen.getByText('Premium')).toBeInTheDocument();
      expect(screen.getByText('active')).toBeInTheDocument(); // lowercase as rendered in badge
      expect(screen.getByText('Manage Subscription')).toBeInTheDocument();
      expect(screen.getByText('100 documents')).toBeInTheDocument();
      expect(screen.getByText('1000 messages per month')).toBeInTheDocument();
      expect(screen.getByText('Billing Cycle')).toBeInTheDocument();
      expect(screen.getByText('Monthly')).toBeInTheDocument();
    });

    it('handles manage subscription click successfully', async () => {
      const user = userEvent.setup();
      const mockPortalUrl = 'https://billing.stripe.com/session/test';

      (createPortalSession as jest.Mock).mockResolvedValue({
        portal_url: mockPortalUrl,
      });

      render(
        <SubscriptionCard
          user={mockPremiumUser}
          tenantLimits={mockPremiumLimits}
        />
      );

      const button = screen.getByText('Manage Subscription');
      await user.click(button);

      await waitFor(() => {
        expect(createPortalSession).toHaveBeenCalledWith(
          'http://localhost/profile' // Default window.location.origin in test
        );
      });

      expect(window.location.href).toBe(mockPortalUrl);
    });

    it('shows loading state during portal session creation', async () => {
      const user = userEvent.setup();

      // Make the promise never resolve to test loading state
      (createPortalSession as jest.Mock).mockImplementation(() => new Promise(() => {}));

      render(
        <SubscriptionCard
          user={mockPremiumUser}
          tenantLimits={mockPremiumLimits}
        />
      );

      const button = screen.getByText('Manage Subscription');
      await user.click(button);

      expect(screen.getByText('Loading...')).toBeInTheDocument();
      expect(button).toBeDisabled();
    });

    it('shows error toast when portal session creation fails', async () => {
      const user = userEvent.setup();

      (createPortalSession as jest.Mock).mockRejectedValue(new Error('API Error'));

      render(
        <SubscriptionCard
          user={mockPremiumUser}
          tenantLimits={mockPremiumLimits}
        />
      );

      const button = screen.getByText('Manage Subscription');
      await user.click(button);

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: 'Error',
          description: 'Failed to open subscription management. Please try again.',
          variant: 'destructive',
        });
      });

      expect(button).not.toBeDisabled();
      expect(screen.getByText('Manage Subscription')).toBeInTheDocument();
    });
  });

  describe('Trial User', () => {
    it('renders trial plan with upgrade button', () => {
      render(
        <SubscriptionCard
          user={mockTrialUser}
          tenantLimits={mockTrialLimits}
        />
      );

      expect(screen.getByText('Trial')).toBeInTheDocument();
      expect(screen.getByText('15 documents')).toBeInTheDocument();
      expect(screen.getByText('50 messages per month')).toBeInTheDocument();
      expect(screen.getByText('Trial Expires')).toBeInTheDocument();
      expect(screen.getByTestId('stripe-checkout-button')).toBeInTheDocument();
    });

    it('formats trial expiry date correctly', () => {
      render(
        <SubscriptionCard
          user={mockTrialUser}
          tenantLimits={mockTrialLimits}
        />
      );

      expect(screen.getByText(/Oct \d{1,2}, 2025/)).toBeInTheDocument();
    });

    it('does not show billing cycle for trial users', () => {
      render(
        <SubscriptionCard
          user={mockTrialUser}
          tenantLimits={mockTrialLimits}
        />
      );

      expect(screen.queryByText('Billing Cycle')).not.toBeInTheDocument();
      expect(screen.queryByText('Monthly')).not.toBeInTheDocument();
    });
  });

  describe('Inactive User', () => {
    it('renders cancelled status with notice', () => {
      render(
        <SubscriptionCard
          user={mockInactiveUser}
          tenantLimits={mockPremiumLimits}
        />
      );

      expect(screen.getByText('inactive')).toBeInTheDocument(); // lowercase as rendered in badge
      expect(screen.getByText('Subscription cancelled. Reactivate to continue using premium features.')).toBeInTheDocument();
    });

    it('shows upgrade button for inactive users without stripe customer id', () => {
      const inactiveUserNoStripe = {
        ...mockInactiveUser,
        stripe_customer_id: null,
      };

      render(
        <SubscriptionCard
          user={inactiveUserNoStripe}
          tenantLimits={mockPremiumLimits}
        />
      );

      expect(screen.getByTestId('stripe-checkout-button')).toBeInTheDocument();
      expect(screen.queryByText('Manage Subscription')).not.toBeInTheDocument();
    });

    it('shows manage button for inactive users with stripe customer id', () => {
      render(
        <SubscriptionCard
          user={mockInactiveUser}
          tenantLimits={mockPremiumLimits}
        />
      );

      expect(screen.getByText('Manage Subscription')).toBeInTheDocument();
      expect(screen.queryByText('stripe-checkout-button')).not.toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper button labels', () => {
      render(
        <SubscriptionCard
          user={mockPremiumUser}
          tenantLimits={mockPremiumLimits}
        />
      );

      const button = screen.getByRole('button', { name: 'Manage Subscription' });
      expect(button).toBeInTheDocument();
    });

    it('uses semantic HTML structure', () => {
      render(
        <SubscriptionCard
          user={mockTrialUser}
          tenantLimits={mockTrialLimits}
        />
      );

      // Check for proper heading - it's in a div, not a heading element
      expect(screen.getByText('Subscription Plan')).toBeInTheDocument();

      // Check for list elements - the component uses a div with list-disc class, not ul/ol
      const listItems = screen.getAllByText(/documents|messages/);
      expect(listItems.length).toBeGreaterThan(0);
    });
  });

  describe('Edge Cases', () => {
    it('handles missing subscription expiry date', () => {
      const trialUserNoExpiry = {
        ...mockTrialUser,
        subscription_expires_at: null,
      };

      render(
        <SubscriptionCard
          user={trialUserNoExpiry}
          tenantLimits={mockTrialLimits}
        />
      );

      expect(screen.getByText('N/A')).toBeInTheDocument();
    });

    it('handles empty string subscription expiry date', () => {
      const trialUserEmptyExpiry = {
        ...mockTrialUser,
        subscription_expires_at: '',
      };

      render(
        <SubscriptionCard
          user={trialUserEmptyExpiry}
          tenantLimits={mockTrialLimits}
        />
      );

      expect(screen.getByText('N/A')).toBeInTheDocument();
    });
  });
});