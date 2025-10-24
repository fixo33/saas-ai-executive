import { render, screen } from '@testing-library/react';
import { ResponseTypeBadge } from '@/components/chat/ResponseTypeBadge';
import { ResponseType } from '@saas-ai-executive/shared';

describe('ResponseTypeBadge', () => {
  it('renders RAG badge correctly', () => {
    render(<ResponseTypeBadge responseType={ResponseType.RAG_ANSWER} />);
    expect(screen.getByText('De tus documentos')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'De tus documentos');
  });

  it('renders General Knowledge badge correctly', () => {
    render(<ResponseTypeBadge responseType={ResponseType.GENERAL_KNOWLEDGE} />);
    expect(screen.getByText('Conocimiento general')).toBeInTheDocument();
  });

  it('applies correct styling for RAG badge', () => {
    const { container } = render(<ResponseTypeBadge responseType={ResponseType.RAG_ANSWER} />);
    const badge = container.firstChild;
    expect(badge).toHaveClass('bg-blue-50', 'text-blue-700');
  });

  it('applies correct styling for General Knowledge badge', () => {
    const { container } = render(<ResponseTypeBadge responseType={ResponseType.GENERAL_KNOWLEDGE} />);
    const badge = container.firstChild;
    expect(badge).toHaveClass('bg-amber-50', 'text-amber-700');
  });

  it('applies custom className', () => {
    const { container } = render(
      <ResponseTypeBadge responseType={ResponseType.RAG_ANSWER} className="custom-class" />
    );
    const badge = container.firstChild;
    expect(badge).toHaveClass('custom-class');
  });

  it('has proper accessibility attributes', () => {
    render(<ResponseTypeBadge responseType={ResponseType.RAG_ANSWER} />);
    const badge = screen.getByRole('status');
    expect(badge).toHaveAttribute('aria-label', 'De tus documentos');
    expect(badge).toBeVisible();
  });
});