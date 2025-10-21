import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MessageList } from '@/components/chat/MessageList';
import { Message } from 'ai';
import { Citation } from '@/types/models';

// Mock child components
jest.mock('@/components/chat/CitationCard', () => ({
  CitationCard: ({ citation, index, onClick }: any) => (
    <div
      data-testid={`citation-card-${index}`}
      onClick={onClick}
      data-citation-id={citation.document_id}
    >
      Citation {index}: {citation.document_name}
    </div>
  ),
}));

jest.mock('@/components/chat/DocumentViewerModal', () => ({
  DocumentViewerModal: ({ isOpen, onClose, citation }: any) => {
    if (!isOpen) return null;
    return (
      <div data-testid="document-viewer-modal">
        <button data-testid="modal-close" onClick={onClose}>
          Close
        </button>
        {citation && (
          <div data-testid="modal-content">
            {citation.document_name}: {citation.chunk_content}
          </div>
        )}
      </div>
    );
  },
}));

// Mock shadcn/ui components
jest.mock('@/components/ui/scroll-area', () => ({
  ScrollArea: ({ children }: any) => <div data-testid="scroll-area">{children}</div>,
}));

jest.mock('@/components/ui/avatar', () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <div data-testid="avatar-fallback">{children}</div>,
}));

jest.mock('@/components/ui/skeleton', () => ({
  Skeleton: ({ className }: any) => <div data-testid="skeleton" className={className}></div>,
}));

// Mock date-fns
jest.mock('date-fns', () => ({
  format: (date: Date, formatStr: string, options?: any) => {
    return '12:00';
  },
}));

jest.mock('date-fns/locale', () => ({
  es: {},
}));

// Mock ReactMarkdown
jest.mock('react-markdown', () => {
  const MockReactMarkdown = ({ children }: any) => <div data-testid="react-markdown">{children}</div>;
  MockReactMarkdown.displayName = 'MockReactMarkdown';
  return MockReactMarkdown;
});

describe('MessageList', () => {
  const mockCitations: Citation[] = [
    {
      document_id: 'doc-1',
      document_name: 'Strategy.pdf',
      chunk_content: 'Strategy content chunk 1',
      relevance_score: 0.92,
    },
    {
      document_id: 'doc-2',
      document_name: 'Financials.xlsx',
      chunk_content: 'Financial data chunk 2',
      relevance_score: 0.87,
    },
  ];

  const mockMessages: Message[] = [
    {
      id: '1',
      role: 'user',
      content: 'What is our pricing strategy?',
      createdAt: new Date('2024-01-01T12:00:00Z'),
    },
    {
      id: '2',
      role: 'assistant',
      content: 'Based on your documents, here is the pricing strategy...',
      createdAt: new Date('2024-01-01T12:01:00Z'),
      metadata: {
        citations: mockCitations,
      },
    },
  ];

  test('renders citations below assistant messages', () => {
    render(<MessageList messages={mockMessages} isLoading={false} />);

    expect(screen.getByText('Fuentes:')).toBeInTheDocument();
    expect(screen.getByTestId('citation-card-1')).toBeInTheDocument();
    expect(screen.getByTestId('citation-card-2')).toBeInTheDocument();
  });

  test('does not render citations for user messages', () => {
    const userOnlyMessages: Message[] = [
      {
        id: '1',
        role: 'user',
        content: 'Hello',
        createdAt: new Date(),
      },
    ];

    render(<MessageList messages={userOnlyMessages} isLoading={false} />);

    expect(screen.queryByText('Fuentes:')).not.toBeInTheDocument();
    expect(screen.queryByTestId('citation-card-1')).not.toBeInTheDocument();
  });

  test('does not render citation section if citations array empty', () => {
    const messageWithEmptyCitations: Message[] = [
      {
        id: '1',
        role: 'assistant',
        content: 'No citations response',
        createdAt: new Date(),
        metadata: {
          citations: [],
        },
      },
    ];

    render(<MessageList messages={messageWithEmptyCitations} isLoading={false} />);

    expect(screen.queryByText('Fuentes:')).not.toBeInTheDocument();
  });

  test('renders correct number of CitationCard components', () => {
    render(<MessageList messages={mockMessages} isLoading={false} />);

    expect(screen.getByTestId('citation-card-1')).toBeInTheDocument();
    expect(screen.getByTestId('citation-card-2')).toBeInTheDocument();
    expect(screen.queryByTestId('citation-card-3')).not.toBeInTheDocument();
  });

  test('opens modal when citation clicked', () => {
    render(<MessageList messages={mockMessages} isLoading={false} />);

    // Initially modal should not be open
    expect(screen.queryByTestId('document-viewer-modal')).not.toBeInTheDocument();

    // Click first citation
    const citationCard1 = screen.getByTestId('citation-card-1');
    fireEvent.click(citationCard1);

    // Modal should now be open
    expect(screen.getByTestId('document-viewer-modal')).toBeInTheDocument();
  });

  test('passes correct citation data to modal', () => {
    render(<MessageList messages={mockMessages} isLoading={false} />);

    // Click first citation
    const citationCard1 = screen.getByTestId('citation-card-1');
    fireEvent.click(citationCard1);

    // Check modal content
    const modalContent = screen.getByTestId('modal-content');
    expect(modalContent).toHaveTextContent('Strategy.pdf: Strategy content chunk 1');

    // Close modal
    const closeButton = screen.getByTestId('modal-close');
    fireEvent.click(closeButton);

    // Modal should be closed
    expect(screen.queryByTestId('document-viewer-modal')).not.toBeInTheDocument();

    // Click second citation
    const citationCard2 = screen.getByTestId('citation-card-2');
    fireEvent.click(citationCard2);

    // Check modal content for second citation
    const modalContent2 = screen.getByTestId('modal-content');
    expect(modalContent2).toHaveTextContent('Financials.xlsx: Financial data chunk 2');
  });

  test('closes modal when onClose called', () => {
    render(<MessageList messages={mockMessages} isLoading={false} />);

    // Open modal
    const citationCard1 = screen.getByTestId('citation-card-1');
    fireEvent.click(citationCard1);

    expect(screen.getByTestId('document-viewer-modal')).toBeInTheDocument();

    // Close modal
    const closeButton = screen.getByTestId('modal-close');
    fireEvent.click(closeButton);

    expect(screen.queryByTestId('document-viewer-modal')).not.toBeInTheDocument();
  });

  test('renders citations grid with responsive classes', () => {
    render(<MessageList messages={mockMessages} isLoading={false} />);

    const citationCards = screen.getAllByTestId(/^citation-card-/);
    expect(citationCards).toHaveLength(2);

    // Check that citations are in a container with grid classes
    const fuentesElement = screen.getByText('Fuentes:');
    expect(fuentesElement.parentElement).toHaveClass('mt-4', 'pt-3', 'border-t', 'border-border');

    // Find the grid container (next sibling after the "Fuentes:" text)
    const gridContainer = fuentesElement.nextElementSibling;
    expect(gridContainer).toHaveClass('grid', 'grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-3', 'gap-3');
  });

  test('handles assistant message without metadata', () => {
    const messageWithoutMetadata: Message[] = [
      {
        id: '1',
        role: 'assistant',
        content: 'Simple response without citations',
        createdAt: new Date(),
      },
    ];

    render(<MessageList messages={messageWithoutMetadata} isLoading={false} />);

    expect(screen.queryByText('Fuentes:')).not.toBeInTheDocument();
    expect(screen.queryByTestId(/^citation-card-/)).not.toBeInTheDocument();
  });

  test('handles message with metadata but no citations', () => {
    const messageWithOtherMetadata: Message[] = [
      {
        id: '1',
        role: 'assistant',
        content: 'Response with other metadata',
        createdAt: new Date(),
        metadata: {
          processingTime: 1500,
          model: 'gpt-4',
        },
      },
    ];

    render(<MessageList messages={messageWithOtherMetadata} isLoading={false} />);

    expect(screen.queryByText('Fuentes:')).not.toBeInTheDocument();
    expect(screen.queryByTestId(/^citation-card-/)).not.toBeInTheDocument();
  });

  test('renders multiple messages with citations correctly', () => {
    const multipleMessagesWithCitations: Message[] = [
      {
        id: '1',
        role: 'user',
        content: 'First question',
        createdAt: new Date(),
      },
      {
        id: '2',
        role: 'assistant',
        content: 'First response',
        createdAt: new Date(),
        metadata: {
          citations: [mockCitations[0]],
        },
      },
      {
        id: '3',
        role: 'user',
        content: 'Second question',
        createdAt: new Date(),
      },
      {
        id: '4',
        role: 'assistant',
        content: 'Second response',
        createdAt: new Date(),
        metadata: {
          citations: [mockCitations[1]],
        },
      },
    ];

    render(<MessageList messages={multipleMessagesWithCitations} isLoading={false} />);

    // Should have citations for both assistant messages
    const citationCards = screen.getAllByTestId(/^citation-card-/);
    expect(citationCards).toHaveLength(2);

    // Each citation should have correct data
    expect(screen.getByText('Citation 1: Strategy.pdf')).toBeInTheDocument();
    expect(screen.getByText('Citation 1: Financials.xlsx')).toBeInTheDocument();
  });

  test('displays empty state when no messages and not loading', () => {
    render(<MessageList messages={[]} isLoading={false} />);

    expect(screen.getByText('¿Listo para comenzar?')).toBeInTheDocument();
    expect(screen.getByText('Haz una pregunta estratégica sobre tu negocio y obtén recomendaciones basadas en tus documentos.')).toBeInTheDocument();
  });

  test('displays loading state', () => {
    render(<MessageList messages={[]} isLoading={true} />);

    expect(screen.getAllByTestId('skeleton')).toHaveLength(3); // Three skeleton dots
    expect(screen.getByText('escribiendo...')).toBeInTheDocument();
  });
});