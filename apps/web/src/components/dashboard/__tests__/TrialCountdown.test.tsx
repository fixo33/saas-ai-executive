import React from 'react';
import { render, screen } from '@testing-library/react';
import { TrialCountdown } from '../TrialCountdown';

// Mock next-intl
jest.mock('next-intl', () => ({
  useTranslations: () => (key: string, params?: any) => {
    const translations: Record<string, string> = {
      'trialExpired': 'Trial expired',
      'trialExpiresInOneDay': 'Trial expires tomorrow',
      'trialExpiresIn': 'Trial expires in {days} days',
    };

    let translation = translations[key] || key;
    if (params && params.days) {
      translation = translation.replace('{days}', params.days.toString());
    }

    return translation;
  },
}));

describe('TrialCountdown', () => {
  // Mock Date to control timezone calculations
  const mockDate = new Date('2025-10-11T12:00:00Z');
  const originalDate = Date.now;

  beforeEach(() => {
    Date.now = jest.fn(() => mockDate.getTime());
  });

  afterEach(() => {
    Date.now = originalDate;
  });

  it('returns null when no expiration date provided', () => {
    const { container } = render(<TrialCountdown expiresAt={null} />);
    expect(container.firstChild).toBeNull();
  });

  it('displays "Trial expired" for past dates', () => {
    const pastDate = new Date('2025-10-01T12:00:00Z');
    render(<TrialCountdown expiresAt={pastDate} />);

    expect(screen.getByText('Trial expired')).toBeInTheDocument();
  });

  it('displays "Trial expires tomorrow" for 1 day remaining', () => {
    const tomorrowDate = new Date('2025-10-12T12:00:00Z');
    render(<TrialCountdown expiresAt={tomorrowDate} />);

    expect(screen.getByText('Trial expires tomorrow')).toBeInTheDocument();
  });

  it('displays correct countdown for multiple days', () => {
    const futureDate = new Date('2025-10-15T12:00:00Z'); // 4 days from mock date
    render(<TrialCountdown expiresAt={futureDate} />);

    expect(screen.getByText('Trial expires in 4 days')).toBeInTheDocument();
  });

  it('handles string dates correctly', () => {
    const dateString = '2025-10-15T12:00:00Z';
    render(<TrialCountdown expiresAt={dateString} />);

    expect(screen.getByText('Trial expires in 4 days')).toBeInTheDocument();
  });

  it('handles timezone differences correctly (UTC calculation)', () => {
    // Test with timezone offset
    const dateWithTimezone = new Date('2025-10-15T00:00:00-05:00'); // 5 days in UTC time
    render(<TrialCountdown expiresAt={dateWithTimezone} />);

    expect(screen.getByText('Trial expires in 5 days')).toBeInTheDocument();
  });

  it('memoizes calculation correctly', () => {
    const futureDate = new Date('2025-10-15T12:00:00Z');
    const { rerender } = render(<TrialCountdown expiresAt={futureDate} />);

    expect(screen.getByText('Trial expires in 4 days')).toBeInTheDocument();

    // Rerender with same props should not change output
    rerender(<TrialCountdown expiresAt={futureDate} />);
    expect(screen.getByText('Trial expires in 4 days')).toBeInTheDocument();
  });
});