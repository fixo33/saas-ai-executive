import React from 'react';
import { render, screen } from '@testing-library/react';
import { PaymentSuccessConfirmation } from './PaymentSuccessConfirmation';

describe('PaymentSuccessConfirmation', () => {
  it('renders loading state', () => {
    render(<PaymentSuccessConfirmation status="loading" />);

    expect(screen.getByText('Processing Payment')).toBeInTheDocument();
    expect(screen.getByText('Processing your payment...')).toBeInTheDocument();
    expect(screen.getByText('Please wait while we activate your Premium plan.')).toBeInTheDocument();
  });

  it('renders success state', () => {
    render(<PaymentSuccessConfirmation status="success" />);

    expect(screen.getByText('Payment Successful!')).toBeInTheDocument();
    expect(screen.getByText('Your Premium plan is being activated...')).toBeInTheDocument();
    expect(screen.getByText('Redirecting you to the chat interface...')).toBeInTheDocument();
  });

  it('renders error state', () => {
    render(<PaymentSuccessConfirmation status="error" />);

    expect(screen.getByText('Payment Error')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong while processing your payment.')).toBeInTheDocument();
    expect(screen.getByText('Please contact support if the issue persists.')).toBeInTheDocument();
  });

  it('displays spinner in loading state', () => {
    const { container } = render(<PaymentSuccessConfirmation status="loading" />);

    const spinner = container.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('displays check icon in success state', () => {
    const { container } = render(<PaymentSuccessConfirmation status="success" />);

    const checkIcon = container.querySelector('text-green-600');
    expect(checkIcon).toBeInTheDocument();
  });

  it('displays X icon in error state', () => {
    const { container } = render(<PaymentSuccessConfirmation status="error" />);

    const xIcon = container.querySelector('text-red-600');
    expect(xIcon).toBeInTheDocument();
  });
});