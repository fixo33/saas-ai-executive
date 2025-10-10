import { render, screen, fireEvent } from '@testing-library/react';
import { CitationCard } from '@/components/chat/CitationCard';
import { Citation } from '@/types/models';

// Mock shadcn/ui components
jest.mock('@/components/ui/card', () => ({
  Card: ({ children, onClick, onKeyDown, tabIndex, role, 'aria-label': ariaLabel }: any) => (
    <div
      onClick={onClick}
      onKeyDown={onKeyDown}
      tabIndex={tabIndex}
      role={role}
      aria-label={ariaLabel}
      data-testid="citation-card"
    >
      {children}
    </div>
  ),
}));

jest.mock('@/components/ui/badge', () => ({
  Badge: ({ children, 'aria-label': ariaLabel }: any) => (
    <span aria-label={ariaLabel} data-testid="citation-badge">
      {children}
    </span>
  ),
}));

describe('CitationCard', () => {
  const mockCitation: Citation = {
    document_id: 'doc-123',
    document_name: 'Strategy Document.pdf',
    chunk_content: 'This is a test chunk of content that is exactly 100 characters long. It contains enough text to test the truncation functionality when content exceeds the maximum limit.',
    relevance_score: 0.92,
  };

  const mockOnClick = jest.fn();

  beforeEach(() => {
    mockOnClick.mockClear();
  });

  test('renders citation with document name', () => {
    render(<CitationCard citation={mockCitation} index={1} onClick={mockOnClick} />);

    expect(screen.getByText('Strategy Document.pdf')).toBeInTheDocument();
  });

  test('renders badge with correct citation number', () => {
    render(<CitationCard citation={mockCitation} index={3} onClick={mockOnClick} />);

    const badge = screen.getByTestId('citation-badge');
    expect(badge).toHaveTextContent('[3]');
    expect(badge).toHaveAttribute('aria-label', 'Citation 3');
  });

  test('truncates chunk_content to 100 characters when longer', () => {
    render(<CitationCard citation={mockCitation} index={1} onClick={mockOnClick} />);

    const content = screen.getByText(/This is a test chunk of content that is exactly 100 characters long/);
    expect(content).toBeInTheDocument();
    expect(content.textContent).toMatch(/...$/);
  });

  test('displays full content without ellipsis when <= 100 characters', () => {
    const shortCitation: Citation = {
      ...mockCitation,
      chunk_content: 'This is a short chunk of content.',
    };

    render(<CitationCard citation={shortCitation} index={1} onClick={mockOnClick} />);

    const content = screen.getByText('This is a short chunk of content.');
    expect(content).toBeInTheDocument();
    expect(content.textContent).toBe('This is a short chunk of content.');
    expect(content.textContent).not.toContain('...');
  });

  test('displays relevance_score as percentage', () => {
    render(<CitationCard citation={mockCitation} index={1} onClick={mockOnClick} />);

    expect(screen.getByText('Relevancia: 92%')).toBeInTheDocument();
  });

  test('calls onClick handler when card is clicked', () => {
    render(<CitationCard citation={mockCitation} index={1} onClick={mockOnClick} />);

    const card = screen.getByTestId('citation-card');
    fireEvent.click(card);

    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  test('calls onClick handler when Enter key is pressed', () => {
    render(<CitationCard citation={mockCitation} index={1} onClick={mockOnClick} />);

    const card = screen.getByTestId('citation-card');
    fireEvent.keyDown(card, { key: 'Enter' });

    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  test('calls onClick handler when Space key is pressed', () => {
    render(<CitationCard citation={mockCitation} index={1} onClick={mockOnClick} />);

    const card = screen.getByTestId('citation-card');
    fireEvent.keyDown(card, { key: ' ' });

    expect(mockOnClick).toHaveBeenCalledTimes(1);
  });

  test('does not call onClick handler for other keys', () => {
    render(<CitationCard citation={mockCitation} index={1} onClick={mockOnClick} />);

    const card = screen.getByTestId('citation-card');
    fireEvent.keyDown(card, { key: 'Tab' });

    expect(mockOnClick).not.toHaveBeenCalled();
  });

  test('has proper ARIA attributes', () => {
    render(<CitationCard citation={mockCitation} index={1} onClick={mockOnClick} />);

    const card = screen.getByTestId('citation-card');
    expect(card).toHaveAttribute('role', 'button');
    expect(card).toHaveAttribute('aria-label', 'View full context from Strategy Document.pdf');
    expect(card).toHaveAttribute('tabIndex', '0');
  });

  test('handles different relevance scores', () => {
    const lowRelevanceCitation: Citation = {
      ...mockCitation,
      relevance_score: 0.15,
    };

    render(<CitationCard citation={lowRelevanceCitation} index={1} onClick={mockOnClick} />);

    expect(screen.getByText('Relevancia: 15%')).toBeInTheDocument();
  });

  test('handles zero relevance score', () => {
    const zeroRelevanceCitation: Citation = {
      ...mockCitation,
      relevance_score: 0,
    };

    render(<CitationCard citation={zeroRelevanceCitation} index={1} onClick={mockOnClick} />);

    expect(screen.getByText('Relevancia: 0%')).toBeInTheDocument();
  });
});