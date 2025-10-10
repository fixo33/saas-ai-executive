import { render, screen, fireEvent } from '@testing-library/react';
import { DocumentViewerModal } from '@/components/chat/DocumentViewerModal';
import { Citation } from '@/types/models';

// Mock shadcn/ui components
jest.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open, onOpenChange }: any) => {
    if (!open) return null;
    return (
      <div role="dialog" aria-modal="true" data-testid="dialog-overlay">
        {onOpenChange && (
          <button
            onClick={() => onOpenChange(false)}
            data-testid="overlay-close"
          />
        )}
        {children}
      </div>
    );
  },
  DialogContent: ({ children }: any) => (
    <div data-testid="dialog-content">{children}</div>
  ),
  DialogHeader: ({ children }: any) => (
    <div data-testid="dialog-header">{children}</div>
  ),
  DialogTitle: ({ children, id }: any) => (
    <h1 id={id} data-testid="dialog-title">
      {children}
    </h1>
  ),
}));

jest.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, 'aria-label': ariaLabel }: any) => (
    <button onClick={onClick} aria-label={ariaLabel} data-testid="close-button">
      {children}
    </button>
  ),
}));

jest.mock('@/components/ui/scroll-area', () => ({
  ScrollArea: ({ children }: any) => (
    <div data-testid="scroll-area">{children}</div>
  ),
}));

describe('DocumentViewerModal', () => {
  const mockCitation: Citation = {
    document_id: 'doc-123',
    document_name: 'Strategy Document.pdf',
    chunk_content: 'This is the full content of the document chunk. It contains detailed information about the business strategy and should be displayed without truncation in the modal viewer.',
    relevance_score: 0.92,
  };

  const mockOnClose = jest.fn();

  beforeEach(() => {
    mockOnClose.mockClear();
  });

  test('renders when isOpen=true', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        onClose={mockOnClose}
        citation={mockCitation}
      />
    );

    expect(screen.getByTestId('dialog-content')).toBeInTheDocument();
  });

  test('does not render when isOpen=false', () => {
    render(
      <DocumentViewerModal
        isOpen={false}
        onClose={mockOnClose}
        citation={mockCitation}
      />
    );

    expect(screen.queryByTestId('dialog-content')).not.toBeInTheDocument();
  });

  test('displays full chunk content without truncation', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        onClose={mockOnClose}
        citation={mockCitation}
      />
    );

    const content = screen.getByText(
      'This is the full content of the document chunk. It contains detailed information about the business strategy and should be displayed without truncation in the modal viewer.'
    );
    expect(content).toBeInTheDocument();
  });

  test('displays document name in header', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        onClose={mockOnClose}
        citation={mockCitation}
      />
    );

    expect(screen.getByText('Strategy Document.pdf')).toBeInTheDocument();
    expect(screen.getByTestId('dialog-title')).toHaveTextContent('Strategy Document.pdf');
  });

  test('displays relevance score in header', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        onClose={mockOnClose}
        citation={mockCitation}
      />
    );

    expect(screen.getByText('Relevancia: 92%')).toBeInTheDocument();
  });

  test('calls onClose when close button clicked', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        onClose={mockOnClose}
        citation={mockCitation}
      />
    );

    const closeButton = screen.getByTestId('close-button');
    fireEvent.click(closeButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  test('calls onClose when overlay clicked', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        onClose={mockOnClose}
        citation={mockCitation}
      />
    );

    const overlayClose = screen.getByTestId('overlay-close');
    fireEvent.click(overlayClose);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  test('handles null citation gracefully', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        onClose={mockOnClose}
        citation={null}
      />
    );

    expect(screen.getByTestId('dialog-content')).toBeInTheDocument();
    expect(screen.getByTestId('dialog-title')).toHaveTextContent('Documento');
    expect(screen.getByText('Relevancia: 0%')).toBeInTheDocument();
  });

  test('calculates relevance percentage correctly', () => {
    const lowRelevanceCitation: Citation = {
      ...mockCitation,
      relevance_score: 0.15,
    };

    render(
      <DocumentViewerModal
        isOpen={true}
        onClose={mockOnClose}
        citation={lowRelevanceCitation}
      />
    );

    expect(screen.getByText('Relevancia: 15%')).toBeInTheDocument();
  });

  test('displays close button with correct aria-label', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        onClose={mockOnClose}
        citation={mockCitation}
      />
    );

    const closeButton = screen.getByTestId('close-button');
    expect(closeButton).toHaveAttribute('aria-label', 'Cerrar visor de documentos');
  });

  test('has proper accessibility attributes', () => {
    render(
      <DocumentViewerModal
        isOpen={true}
        onClose={mockOnClose}
        citation={mockCitation}
      />
    );

    const dialog = screen.getByTestId('dialog-overlay');
    expect(dialog).toHaveAttribute('role', 'dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    const title = screen.getByTestId('dialog-title');
    expect(title).toHaveAttribute('id');
  });

  test('preserves whitespace in chunk content', () => {
    const multiLineCitation: Citation = {
      ...mockCitation,
      chunk_content: 'Line 1\n\nLine 2 with  spaces\n\tLine 3 with tab',
    };

    render(
      <DocumentViewerModal
        isOpen={true}
        onClose={mockOnClose}
        citation={multiLineCitation}
      />
    );

    const content = screen.getByText(/Line 1.*Line 2.*Line 3/s);
    expect(content).toBeInTheDocument();
  });

  test('handles empty chunk content', () => {
    const emptyCitation: Citation = {
      ...mockCitation,
      chunk_content: '',
    };

    render(
      <DocumentViewerModal
        isOpen={true}
        onClose={mockOnClose}
        citation={emptyCitation}
      />
    );

    expect(screen.getByTestId('scroll-area')).toBeInTheDocument();
    expect(screen.getByTestId('dialog-content')).toBeInTheDocument();
  });
});