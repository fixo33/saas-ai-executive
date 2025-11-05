import React from 'react';
import { render, screen } from '@testing-library/react';
import { PricingSection } from '../PricingSection';

// Mock next-intl
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const translations: Record<string, any> = {
      'pricing.title': 'Pricing Plans',
      'pricing.subtitle': 'Choose the perfect plan for your business needs',
      'pricing.documents': 'documents',
      'pricing.messages': 'messages',
      'pricing.unlimited': 'Unlimited',
      'pricing.trial.name': '7-Day FREE Trial',
      'pricing.trial.price': '$0 for 7 days',
      'pricing.trial.documents': '15',
      'pricing.trial.messages': '50 total',
      'pricing.trial.cta': 'Start Free',
      'pricing.trial.popular': 'POPULAR',
      'pricing.trial.features.fullAccess': 'Full access to all features',
      'pricing.trial.features.support': 'Email support',
      'pricing.premium.name': 'Premium',
      'pricing.premium.price': '$29/month',
      'pricing.premium.documents': '100',
      'pricing.premium.messages': '1,000 per month',
      'pricing.premium.cta': 'Contact to Activate',
      'pricing.premium.note': 'Manual activation during MVP',
      'pricing.premium.features.fullAccess': 'Full access to all features',
      'pricing.premium.features.support': 'Priority support',
      'pricing.enterprise.name': 'Enterprise',
      'pricing.enterprise.price': 'Custom',
      'pricing.enterprise.documents': 'Unlimited documents',
      'pricing.enterprise.messages': 'Unlimited messages',
      'pricing.enterprise.cta': 'Contact Sales',
      'pricing.enterprise.note': 'Coming soon',
      'pricing.enterprise.features.fullAccess': 'Full access to all features',
      'pricing.enterprise.features.advanced': 'Advanced features',
      'pricing.enterprise.features.sla': 'SLA guaranteed'
    };
    return translations[key] || key;
  },
}));

// Mock useInView hook
jest.mock('@/hooks/useInView', () => ({
  useInView: () => ({
    ref: { current: null },
    isInView: true,
  }),
}));

describe('PricingSection', () => {
  it('should render section title and subtitle', () => {
    render(<PricingSection />);

    expect(screen.getByText('Pricing Plans')).toBeInTheDocument();
    expect(screen.getByText('Choose the perfect plan for your business needs')).toBeInTheDocument();
  });

  it('should render all three pricing plans', () => {
    render(<PricingSection />);

    expect(screen.getByText('7-Day FREE Trial')).toBeInTheDocument();
    expect(screen.getByText('Premium')).toBeInTheDocument();
    expect(screen.getByText('Enterprise')).toBeInTheDocument();
  });

  it('should have trial plan marked as popular', () => {
    render(<PricingSection />);

    expect(screen.getByText('POPULAR')).toBeInTheDocument();
  });

  it('should render correct CTA buttons with proper links', () => {
    render(<PricingSection />);

    expect(screen.getByRole('link', { name: 'Start Free' })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: 'Contact to Activate' })).toHaveAttribute('href', '/contact?subject=upgrade');
    expect(screen.getByRole('link', { name: 'Contact Sales' })).toHaveAttribute('href', '/contact?subject=enterprise');
  });

  it('should render without crashing', () => {
    render(<PricingSection />);
  });

  it('should have proper section id', () => {
    const { container } = render(<PricingSection />);
    const section = container.querySelector('section');
    expect(section).toHaveAttribute('id', 'pricing');
  });
});