import React from 'react';
import { render, screen } from '@testing-library/react';
import { PricingCard } from '../PricingCard';

// Mock next-intl
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const translations: Record<string, any> = {
      'pricing.documents': 'documents',
      'pricing.messages': 'messages',
      'pricing.unlimited': 'Unlimited',
      'pricing.trial.popular': 'POPULAR'
    };
    return translations[key] || key;
  },
}));

describe('PricingCard', () => {
  const mockProps = {
    plan: 'trial' as const,
    title: 'Test Plan',
    price: '$29/month',
    features: ['Feature 1', 'Feature 2', 'Feature 3'],
    cta: {
      text: 'Get Started',
      href: '/register',
    },
    documentsLimit: 100,
    messagesLimit: 1000,
  };

  it('should render plan details correctly', () => {
    render(<PricingCard {...mockProps} />);

    expect(screen.getByText('Test Plan')).toBeInTheDocument();
    expect(screen.getByText('$29/month')).toBeInTheDocument();
    expect(screen.getByText('Feature 1')).toBeInTheDocument();
    expect(screen.getByText('Get Started')).toBeInTheDocument();
  });

  it('should show badge when popular prop is true', () => {
    render(<PricingCard {...mockProps} popular={true} />);

    expect(screen.getByText('POPULAR')).toBeInTheDocument();
  });

  it('should not show badge when popular prop is false', () => {
    render(<PricingCard {...mockProps} popular={false} />);

    expect(screen.queryByText('POPULAR')).not.toBeInTheDocument();
  });

  it('should render CTA as link with correct href', () => {
    render(<PricingCard {...mockProps} />);

    const ctaLink = screen.getByRole('link', { name: 'Get Started' });
    expect(ctaLink).toHaveAttribute('href', '/register');
  });

  it('should render without crashing', () => {
    render(<PricingCard {...mockProps} />);
  });
});