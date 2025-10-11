import React from 'react';
import { render, screen } from '@testing-library/react';
import { SubscriptionStatusBadge } from '../SubscriptionStatusBadge';

// Mock next-intl
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const translations: Record<string, string> = {
      'active': 'Active',
      'trial': 'Trial',
      'inactive': 'Inactive',
    };
    return translations[key] || key;
  },
}));

describe('SubscriptionStatusBadge', () => {
  it('renders active status correctly', () => {
    render(<SubscriptionStatusBadge status="active" />);
    const badge = screen.getByText('Active');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('bg-primary'); // shadcn default variant
  });

  it('renders trial status correctly', () => {
    render(<SubscriptionStatusBadge status="trial" />);
    const badge = screen.getByText('Trial');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('bg-secondary'); // shadcn secondary variant
  });

  it('renders inactive status correctly', () => {
    render(<SubscriptionStatusBadge status="inactive" />);
    const badge = screen.getByText('Inactive');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveClass('bg-destructive'); // shadcn destructive variant
  });

  it('applies correct variant for each status', () => {
    const { rerender } = render(<SubscriptionStatusBadge status="active" />);
    expect(screen.getByRole('status')).toHaveClass('bg-primary');

    rerender(<SubscriptionStatusBadge status="trial" />);
    expect(screen.getByRole('status')).toHaveClass('bg-secondary');

    rerender(<SubscriptionStatusBadge status="inactive" />);
    expect(screen.getByRole('status')).toHaveClass('bg-destructive');
  });
});