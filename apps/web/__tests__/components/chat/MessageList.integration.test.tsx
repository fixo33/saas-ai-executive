import { render, screen } from '@testing-library/react';
import { MessageList } from '@/components/chat/MessageList';
import { UIMessage } from 'ai';
import { ResponseType, FallbackReason, Citation } from '@saas-ai-executive/shared';

// Mock the CitationCard and DocumentViewerModal to avoid complex setup
jest.mock('@/components/chat/CitationCard', () => ({
  CitationCard: ({ citation, index, onClick }: { citation: Citation; index: number; onClick: () => void }) => (
    <div data-testid="citation-card" onClick={onClick}>
      <span data-testid="citation-index">[{index}]</span>
      <span data-testid="citation-title">{citation.document_name}</span>
    </div>
  ),
}));

jest.mock('@/components/chat/DocumentViewerModal', () => ({
  DocumentViewerModal: ({ isOpen, onClose, citation }: any) =>
    isOpen ? (
      <div data-testid="document-viewer-modal">
        <button onClick={onClose}>Close</button>
        <div>{citation?.document_name}</div>
      </div>
    ) : null
  ,
}));

describe('MessageList Integration', () => {
  const mockRAGMessage: UIMessage = {
    id: 'rag-message-1',
    role: 'assistant',
    parts: [{ type: 'text', text: 'This is a RAG response based on your documents.' }],
    createdAt: new Date('2025-10-23T10:00:00Z'),
    metadata: {
      response_type: ResponseType.RAG_ANSWER,
      citations: [
        {
          document_id: 'doc-1',
          document_name: 'test-document.pdf',
          chunk_content: 'Test content about business strategy',
          relevance_score: 0.85,
        } as Citation,
      ],
      similarity_scores: [0.85, 0.72],
    },
  };

  const mockFallbackMessage: UIMessage = {
    id: 'fallback-message-1',
    role: 'assistant',
    parts: [{ type: 'text', text: 'This is a general knowledge response.' }],
    createdAt: new Date('2025-10-23T10:01:00Z'),
    metadata: {
      response_type: ResponseType.GENERAL_KNOWLEDGE,
      fallback_reason: FallbackReason.LOW_RELEVANCE,
    },
  };

  const mockUserMessage: UIMessage = {
    id: 'user-message-1',
    role: 'user',
    parts: [{ type: 'text', text: 'What is business strategy?' }],
    createdAt: new Date('2025-10-23T10:00:00Z'),
  };

  it('renders RAG message with badge and citations', () => {
    render(<MessageList messages={[mockRAGMessage]} isLoading={false} language="es" />);

    // Badge (Spanish by default)
    expect(screen.getByText('De tus documentos')).toBeInTheDocument();

    // Content
    expect(screen.getByText('This is a RAG response based on your documents.')).toBeInTheDocument();

    // Citations
    expect(screen.getByText('Fuentes basadas en tus documentos:')).toBeInTheDocument();
    expect(screen.getByTestId('citation-card')).toBeInTheDocument();
    expect(screen.getByTestId('citation-title')).toHaveTextContent('test-document.pdf');

    // No disclaimer
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('renders RAG message with English badge', () => {
    render(<MessageList messages={[mockRAGMessage]} isLoading={false} language="en" />);

    // Badge (English)
    expect(screen.getByText('From your documents')).toBeInTheDocument();

    // Content
    expect(screen.getByText('This is a RAG response based on your documents.')).toBeInTheDocument();
  });

  it('renders fallback message with badge and disclaimer', () => {
    render(<MessageList messages={[mockFallbackMessage]} isLoading={false} language="es" />);

    // Badge (Spanish by default)
    expect(screen.getByText('Conocimiento general')).toBeInTheDocument();

    // Content
    expect(screen.getByText('This is a general knowledge response.')).toBeInTheDocument();

    // Disclaimer
    expect(screen.getByRole('note')).toBeInTheDocument();
    expect(screen.getByText(/no contienen información sobre este tema/i)).toBeInTheDocument();

    // No citations
    expect(screen.queryByText('Fuentes basadas en tus documentos:')).not.toBeInTheDocument();
    expect(screen.queryByTestId('citation-card')).not.toBeInTheDocument();
  });

  it('renders fallback message with English badge and disclaimer', () => {
    render(<MessageList messages={[mockFallbackMessage]} isLoading={false} language="en" />);

    // Badge (English)
    expect(screen.getByText('General knowledge')).toBeInTheDocument();

    // Content
    expect(screen.getByText('This is a general knowledge response.')).toBeInTheDocument();

    // Disclaimer (English)
    expect(screen.getByRole('note')).toBeInTheDocument();
    expect(screen.getByText(/don't contain information about this topic/i)).toBeInTheDocument();
  });

  it('renders Spanish fallback message correctly', () => {
    const spanishFallbackMessage: UIMessage = {
      ...mockFallbackMessage,
      metadata: {
        response_type: ResponseType.GENERAL_KNOWLEDGE,
        fallback_reason: FallbackReason.NO_DOCUMENTS,
      },
    };

    render(<MessageList messages={[spanishFallbackMessage]} isLoading={false} language="es" />);

    expect(screen.getByText('Conocimiento general')).toBeInTheDocument();
    expect(screen.getByText(/No has cargado documentos aún/i)).toBeInTheDocument();
  });

  it('defaults to RAG mode when response_type is undefined', () => {
    const messageWithoutType: UIMessage = {
      id: 'no-type-message',
      role: 'assistant',
      parts: [{ type: 'text', text: 'Response without type' }],
      createdAt: new Date(),
      metadata: {}, // No response_type
    };

    render(<MessageList messages={[messageWithoutType]} isLoading={false} language="es" />);

    // Should show RAG badge (Spanish by default)
    expect(screen.getByText('De tus documentos')).toBeInTheDocument();
  });

  it('does not render badge for user messages', () => {
    render(<MessageList messages={[mockUserMessage]} isLoading={false} language="en" />);

    // No badge for user messages
    expect(screen.queryByText('De tus documentos')).not.toBeInTheDocument();
    expect(screen.queryByText('Conocimiento general')).not.toBeInTheDocument();

    // User content should be visible
    expect(screen.getByText('What is business strategy?')).toBeInTheDocument();
  });

  it('renders multiple messages correctly', () => {
    render(
      <MessageList
        messages={[mockUserMessage, mockRAGMessage, mockFallbackMessage]}
        isLoading={false}
        language="en"
      />
    );

    // User message
    expect(screen.getByText('What is business strategy?')).toBeInTheDocument();

    // RAG message
    expect(screen.getAllByText('De tus documentos')).toHaveLength(2); // One for each assistant message
    expect(screen.getByText('This is a RAG response based on your documents.')).toBeInTheDocument();
    expect(screen.getByTestId('citation-card')).toBeInTheDocument();

    // Fallback message
    expect(screen.getByText('This is a general knowledge response.')).toBeInTheDocument();
    expect(screen.getByRole('note')).toBeInTheDocument();
  });

  it('handles empty message list', () => {
    render(<MessageList messages={[]} isLoading={false} language="en" />);

    expect(screen.getByText(/¿Listo para comenzar?/)).toBeInTheDocument();
    expect(screen.getByText(/Haz una pregunta estratégica sobre tu negocio/)).toBeInTheDocument();
  });

  it('shows loading indicator', () => {
    render(<MessageList messages={[]} isLoading={true} language="en" />);

    expect(screen.getByText('Asistente IA')).toBeInTheDocument();
    expect(screen.getByText('escribiendo...')).toBeInTheDocument();
  });
});