import React from 'react';
import { render, screen } from '@testing-library/react';
import { ProcessingStatus } from './ProcessingStatus';
import { ProcessingStatus as SharedProcessingStatus } from '@saas-ai-executive/shared';

// Mock the UI components
jest.mock('@/components/ui/badge', () => ({
  Badge: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <span data-testid="badge" className={className}>
      {children}
    </span>
  ),
}));

jest.mock('@/components/ui/tooltip', () => ({
  TooltipProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Tooltip: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="tooltip-content">{children}</div>
  ),
}));

// Mock the lucide-react icons
jest.mock('lucide-react', () => ({
  Clock: ({ className }: { className?: string }) => <div data-testid="clock-icon" className={className} />,
  Loader2: ({ className }: { className?: string }) => <div data-testid="loader-icon" className={className} />,
  CheckCircle: ({ className }: { className?: string }) => <div data-testid="check-icon" className={className} />,
  XCircle: ({ className }: { className?: string }) => <div data-testid="x-icon" className={className} />,
}));

describe('ProcessingStatus', () => {
  it('renders pending status correctly', () => {
    render(<ProcessingStatus status="pending" />);

    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.getByTestId('clock-icon')).toBeInTheDocument();
    expect(screen.getByTestId('badge')).toBeInTheDocument();
  });

  it('renders processing status correctly', () => {
    render(<ProcessingStatus status="processing" />);

    expect(screen.getByText('Processing')).toBeInTheDocument();
    expect(screen.getByTestId('loader-icon')).toBeInTheDocument();
    expect(screen.getByTestId('badge')).toBeInTheDocument();
  });

  it('renders completed status correctly', () => {
    render(<ProcessingStatus status="completed" />);

    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByTestId('check-icon')).toBeInTheDocument();
    expect(screen.getByTestId('badge')).toBeInTheDocument();
  });

  it('renders failed status correctly without error message', () => {
    render(<ProcessingStatus status="failed" />);

    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByTestId('x-icon')).toBeInTheDocument();
    expect(screen.getByTestId('badge')).toBeInTheDocument();
    expect(screen.queryByTestId('tooltip-content')).not.toBeInTheDocument();
  });

  it('renders failed status with tooltip when error message is provided', () => {
    const errorMessage = 'Processing failed due to corrupted file';
    render(<ProcessingStatus status="failed" errorMessage={errorMessage} />);

    expect(screen.getByText('Failed')).toBeInTheDocument();
    expect(screen.getByTestId('x-icon')).toBeInTheDocument();
    expect(screen.getByTestId('badge')).toBeInTheDocument();
    expect(screen.getByTestId('tooltip-content')).toBeInTheDocument();
    expect(screen.getByText(errorMessage)).toBeInTheDocument();
  });

  it('applies correct styling for completed status', () => {
    render(<ProcessingStatus status="completed" />);

    const badge = screen.getByTestId('badge');
    expect(badge).toHaveClass('bg-green-100', 'text-green-800', 'border-green-200');
  });

  it('applies correct styling for pending status', () => {
    render(<ProcessingStatus status="pending" />);

    const badge = screen.getByTestId('badge');
    expect(badge).toHaveClass('flex', 'items-center', 'gap-1');
  });

  it('applies animate-spin class to processing icon', () => {
    render(<ProcessingStatus status="processing" />);

    const loaderIcon = screen.getByTestId('loader-icon');
    expect(loaderIcon).toHaveClass('animate-spin');
  });
});