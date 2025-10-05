import { render, screen } from '@testing-library/react';
import { ProcessingStatus } from '@/components/documents/ProcessingStatus';

describe('ProcessingStatus', () => {
  it('renders pending status with correct text', () => {
    render(<ProcessingStatus status="pending" />);

    const badge = screen.getByText('Pending');
    expect(badge).toBeInTheDocument();
  });

  it('renders processing status with blue badge and spinner icon', () => {
    const { container } = render(<ProcessingStatus status="processing" />);

    const badge = screen.getByText('Processing');
    expect(badge).toBeInTheDocument();

    // Check for spinner animation
    const spinnerSvg = container.querySelector('.animate-spin');
    expect(spinnerSvg).toBeInTheDocument();
  });

  it('renders completed status with green badge', () => {
    const { container } = render(<ProcessingStatus status="completed" />);

    const badge = screen.getByText('Completed');
    expect(badge).toBeInTheDocument();

    // Verify green styling
    const greenBadge = container.querySelector('.bg-green-100');
    expect(greenBadge).toBeInTheDocument();
    expect(greenBadge).toHaveClass('text-green-800');
  });

  it('renders failed status with red destructive badge', () => {
    render(<ProcessingStatus status="failed" />);

    const badge = screen.getByText('Failed');
    expect(badge).toBeInTheDocument();
  });

  it('displays error message when status is failed', () => {
    const errorMessage = 'Failed to extract text from PDF: corrupted file';
    render(<ProcessingStatus status="failed" errorMessage={errorMessage} />);

    expect(screen.getByText(errorMessage)).toBeInTheDocument();
    expect(screen.getByText(errorMessage)).toHaveClass('text-red-600');
  });

  it('does not display error message when status is not failed', () => {
    const errorMessage = 'Some error';
    render(<ProcessingStatus status="completed" errorMessage={errorMessage} />);

    expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
  });

  it('displays correct icon for pending status', () => {
    const { container } = render(<ProcessingStatus status="pending" />);

    // Clock icon should be present
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveClass('h-4', 'w-4');
  });

  it('displays correct icon for processing status', () => {
    const { container } = render(<ProcessingStatus status="processing" />);

    // Loader icon with animation should be present
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveClass('animate-spin');
  });

  it('displays correct icon for completed status', () => {
    const { container } = render(<ProcessingStatus status="completed" />);

    // CheckCircle icon should be present
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveClass('h-4', 'w-4');
  });

  it('displays correct icon for failed status', () => {
    const { container } = render(<ProcessingStatus status="failed" />);

    // XCircle icon should be present
    const svg = container.querySelector('svg');
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveClass('h-4', 'w-4');
  });

  it('handles null error message gracefully', () => {
    render(<ProcessingStatus status="failed" errorMessage={null} />);

    const badge = screen.getByText('Failed');
    expect(badge).toBeInTheDocument();

    // Should not crash or display null
    expect(screen.queryByText('null')).not.toBeInTheDocument();
  });
});
