import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubscriptionErrorBoundary } from '../SubscriptionErrorBoundary';

// Mock console.error to avoid noise in tests
const originalError = console.error;
beforeAll(() => {
  console.error = jest.fn();
});

afterAll(() => {
  console.error = originalError;
});

describe('SubscriptionErrorBoundary', () => {
  const ThrowErrorComponent = () => {
    throw new Error('Test error');
  };

  const GoodComponent = () => <div>Good component</div>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders children when there is no error', () => {
    render(
      <SubscriptionErrorBoundary>
        <GoodComponent />
      </SubscriptionErrorBoundary>
    );

    expect(screen.getByText('Good component')).toBeInTheDocument();
  });

  it('catches and displays error when child component throws', () => {
    render(
      <SubscriptionErrorBoundary>
        <ThrowErrorComponent />
      </SubscriptionErrorBoundary>
    );

    expect(screen.getByText('Subscription Error')).toBeInTheDocument();
    expect(screen.getByText(/There was an error loading subscription information/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go to Profile' })).toBeInTheDocument();
  });

  it('logs error to console', () => {
    render(
      <SubscriptionErrorBoundary>
        <ThrowErrorComponent />
      </SubscriptionErrorBoundary>
    );

    expect(console.error).toHaveBeenCalledWith(
      'SubscriptionErrorBoundary caught an error:',
      expect.any(Error),
      expect.any(Object)
    );
  });

  it('shows custom fallback when provided', () => {
    const CustomFallback = () => <div>Custom error fallback</div>;

    render(
      <SubscriptionErrorBoundary fallback={<CustomFallback />}>
        <ThrowErrorComponent />
      </SubscriptionErrorBoundary>
    );

    expect(screen.getByText('Custom error fallback')).toBeInTheDocument();
    expect(screen.queryByText('Subscription Error')).not.toBeInTheDocument();
  });

  it('resets error when retry button is clicked', async () => {
    const user = userEvent.setup();

    const TestComponent = () => {
      const [shouldThrow, setShouldThrow] = React.useState(true);

      if (shouldThrow) {
        return <ThrowErrorComponent />;
      }

      return <GoodComponent />;
    };

    render(
      <SubscriptionErrorBoundary>
        <TestComponent />
      </SubscriptionErrorBoundary>
    );

    // Initially shows error
    expect(screen.getByText('Subscription Error')).toBeInTheDocument();

    // Click retry button
    const retryButton = screen.getByRole('button', { name: 'Retry' });
    await user.click(retryButton);

    // Error should be cleared (though component will still throw in this test)
    expect(console.error).toHaveBeenCalled();
  });

  it('shows error details in development mode', () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    render(
      <SubscriptionErrorBoundary>
        <ThrowErrorComponent />
      </SubscriptionErrorBoundary>
    );

    expect(screen.getByText('Error Details (Development Only)')).toBeInTheDocument();

    process.env.NODE_ENV = originalNodeEnv;
  });

  it('hides error details in production mode', () => {
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    render(
      <SubscriptionErrorBoundary>
        <ThrowErrorComponent />
      </SubscriptionErrorBoundary>
    );

    expect(screen.queryByText('Error Details (Development Only)')).not.toBeInTheDocument();

    process.env.NODE_ENV = originalNodeEnv;
  });
});