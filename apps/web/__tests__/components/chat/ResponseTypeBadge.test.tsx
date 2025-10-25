import { render, screen } from '@testing-library/react';
import { ResponseTypeBadge } from '@/components/chat/ResponseTypeBadge';
import { ResponseType } from '@saas-ai-executive/shared';

describe('ResponseTypeBadge', () => {
  it('renders RAG badge correctly in Spanish', () => {
    render(<ResponseTypeBadge responseType={ResponseType.RAG_ANSWER} language="es" />);
    expect(screen.getByText('De tus documentos')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'De tus documentos');
  });

  it('renders RAG badge correctly in English', () => {
    render(<ResponseTypeBadge responseType={ResponseType.RAG_ANSWER} language="en" />);
    expect(screen.getByText('From your documents')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveAttribute('aria-label', 'From your documents');
  });

  it('renders General Knowledge badge correctly in Spanish', () => {
    render(<ResponseTypeBadge responseType={ResponseType.GENERAL_KNOWLEDGE} language="es" />);
    expect(screen.getByText('Conocimiento general')).toBeInTheDocument();
  });

  it('renders General Knowledge badge correctly in English', () => {
    render(<ResponseTypeBadge responseType={ResponseType.GENERAL_KNOWLEDGE} language="en" />);
    expect(screen.getByText('General knowledge')).toBeInTheDocument();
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