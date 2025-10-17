import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { StripeCheckoutButton } from './StripeCheckoutButton';
import { createCheckoutSession } from '@/lib/api/stripe';
import { useToast } from '@/components/ui/use-toast';

// Mock the API function
jest.mock('@/lib/api/stripe');
jest.mock('@/components/ui/use-toast');

const mockCreateCheckoutSession = createCheckoutSession as jest.MockedFunction<typeof createCheckoutSession>;
const mockToast = {
  toast: jest.fn(),
};

(useToast as jest.Mock).mockReturnValue(mockToast);

describe('StripeCheckoutButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock window.location.href
    Object.defineProperty(window, 'location', {
      value: {
        href: '',
      },
      writable: true,
    });
  });

  it('renders upgrade button', () => {
    render(<StripeCheckoutButton />);

    const button = screen.getByRole('button', { name: /upgrade to premium/i });
    expect(button).toBeInTheDocument();
  });

  it('shows loading state when clicked', async () => {
    mockCreateCheckoutSession.mockImplementation(() => new Promise(resolve => setTimeout(resolve, 100)));

    render(<StripeCheckoutButton />);

    const button = screen.getByRole('button', { name: /upgrade to premium/i });
    fireEvent.click(button);

    expect(screen.getByRole('button', { name: /loading\.\.\./i })).toBeInTheDocument();
    expect(button).toBeDisabled();
  });

  it('calls API and redirects on success', async () => {
    const mockCheckoutUrl = 'https://checkout.stripe.com/pay/test_123';
    mockCreateCheckoutSession.mockResolvedValue({ checkout_url: mockCheckoutUrl });

    render(<StripeCheckoutButton />);

    const button = screen.getByRole('button', { name: /upgrade to premium/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(mockCreateCheckoutSession).toHaveBeenCalledTimes(1);
      expect(window.location.href).toBe(mockCheckoutUrl);
    });
  });

  it('shows error toast on API failure', async () => {
    const mockError = new Error('API Error');
    mockCreateCheckoutSession.mockRejectedValue(mockError);

    render(<StripeCheckoutButton />);

    const button = screen.getByRole('button', { name: /upgrade to premium/i });
    fireEvent.click(button);

    await waitFor(() => {
      expect(mockToast.toast).toHaveBeenCalledWith({
        title: 'Error',
        description: 'Failed to start checkout. Please try again.',
        variant: 'destructive',
      });
    });

    // Button should be enabled again after error
    await waitFor(() => {
      expect(button).toBeEnabled();
    });
  });

  it('supports different variants', () => {
    const { rerender } = render(<StripeCheckoutButton variant="outline" />);

    const button = screen.getByRole('button', { name: /upgrade to premium/i });
    expect(button).toHaveClass('outline');

    rerender(<StripeCheckoutButton variant="secondary" />);
    expect(button).toHaveClass('secondary');
  });

  it('supports different sizes', () => {
    const { rerender } = render(<StripeCheckoutButton size="sm" />);

    const button = screen.getByRole('button', { name: /upgrade to premium/i });
    expect(button).toHaveClass('sm');

    rerender(<StripeCheckoutButton size="lg" />);
    expect(button).toHaveClass('lg');
  });

  it('accepts custom className', () => {
    render(<StripeCheckoutButton className="custom-class" />);

    const button = screen.getByRole('button', { name: /upgrade to premium/i });
    expect(button).toHaveClass('custom-class');
  });
});