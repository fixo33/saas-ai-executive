import { render, screen } from '@testing-library/react';
import { FallbackDisclaimer } from '@/components/chat/FallbackDisclaimer';
import { FallbackReason } from '@saas-ai-executive/shared';

describe('FallbackDisclaimer', () => {
  it('renders default English disclaimer', () => {
    render(<FallbackDisclaimer language="en" />);
    expect(screen.getByText(/general AI knowledge, not your specific documents/i)).toBeInTheDocument();
  });

  it('renders default Spanish disclaimer', () => {
    render(<FallbackDisclaimer language="es" />);
    expect(screen.getByText(/conocimiento general de IA, no tus documentos específicos/i)).toBeInTheDocument();
  });

  it('renders NO_DOCUMENTS disclaimer in English', () => {
    render(<FallbackDisclaimer language="en" fallbackReason={FallbackReason.NO_DOCUMENTS} />);
    expect(screen.getByText(/haven't uploaded any documents yet/i)).toBeInTheDocument();
  });

  it('renders NO_DOCUMENTS disclaimer in Spanish', () => {
    render(<FallbackDisclaimer language="es" fallbackReason={FallbackReason.NO_DOCUMENTS} />);
    expect(screen.getByText(/No has cargado documentos aún/i)).toBeInTheDocument();
  });

  it('renders LOW_RELEVANCE disclaimer in English', () => {
    render(<FallbackDisclaimer language="en" fallbackReason={FallbackReason.LOW_RELEVANCE} />);
    expect(screen.getByText(/don't contain information about this topic/i)).toBeInTheDocument();
  });

  it('renders LOW_RELEVANCE disclaimer in Spanish', () => {
    render(<FallbackDisclaimer language="es" fallbackReason={FallbackReason.LOW_RELEVANCE} />);
    expect(screen.getByText(/no contienen información sobre este tema/i)).toBeInTheDocument();
  });

  it('has accessible role and aria attributes', () => {
    render(<FallbackDisclaimer language="en" />);
    expect(screen.getByRole('note')).toHaveAttribute('aria-label', 'Disclaimer');
  });

  it('applies custom className', () => {
    const { container } = render(
      <FallbackDisclaimer language="en" className="custom-class" />
    );
    const disclaimer = container.firstChild;
    expect(disclaimer).toHaveClass('custom-class');
  });

  it('displays info icon', () => {
    render(<FallbackDisclaimer language="en" />);
    // Check for the icon by looking for the SVG element with the specific class
    const icon = document.querySelector('svg.w-5.h-5');
    expect(icon).toBeInTheDocument();
  });

  it('uses amber color scheme for styling', () => {
    const { container } = render(<FallbackDisclaimer language="en" />);
    const disclaimer = container.firstChild;
    expect(disclaimer).toHaveClass('bg-amber-50', 'border-amber-200');
  });
});