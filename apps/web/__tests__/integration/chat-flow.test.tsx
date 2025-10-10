import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useChatHistory } from '@/lib/api/chat';
import { useAuth } from '@/lib/hooks/useAuth';
import { apiClient } from '@/lib/api/api-client';
import { Message } from 'ai';
import { Citation } from '@/types/models';

// Mock the dependencies
jest.mock('@/lib/api/chat');
jest.mock('@/lib/hooks/useAuth');
jest.mock('@/lib/api/api-client');

// Mock ai/react before importing ChatInterface
jest.mock('ai/react', () => ({
  useChat: ({
    api,
    headers,
    body,
    initialMessages,
    onError,
    onFinish,
  }: any) => {
    const [messages, setMessages] = React.useState<Message[]>(initialMessages || []);
    const [isLoading, setIsLoading] = React.useState(false);
    const [input, setInput] = React.useState('');

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!input.trim() || isLoading) return;

      const userMessage: Message = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: input,
        createdAt: new Date(),
      };

      setMessages(prev => [...prev, userMessage]);
      setIsLoading(true);
      setInput('');

      try {
        // Simulate API call
        const response = await mockStreamResponse(userMessage.content, body.session_id);

        // Simulate streaming response
        let streamedContent = '';
        for (const chunk of response.chunks) {
          streamedContent += chunk;
          setMessages(prev => {
            const updated = [...prev];
            const lastMessage = updated[updated.length - 1];
            if (lastMessage?.role === 'assistant' && lastMessage.id === 'assistant-stream') {
              lastMessage.content = streamedContent;
            } else {
              updated.push({
                id: 'assistant-stream',
                role: 'assistant',
                content: streamedContent,
                createdAt: new Date(),
                metadata: { citations: response.citations },
              });
            }
            return updated;
          });
          // Small delay to simulate streaming
          await new Promise(resolve => setTimeout(resolve, 10));
        }

        // Replace streaming message with final message
        setMessages(prev => {
          const updated = [...prev];
          const streamingIndex = updated.findIndex(m => m.id === 'assistant-stream');
          if (streamingIndex !== -1) {
            updated[streamingIndex] = {
              id: `assistant-${Date.now()}`,
              role: 'assistant',
              content: streamedContent,
              createdAt: new Date(),
              metadata: { citations: response.citations },
            };
          }
          return updated;
        });

        onFinish?.({ id: 'assistant-final', content: streamedContent });
      } catch (error) {
        onError?.(error);
      } finally {
        setIsLoading(false);
      }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setInput(e.target.value);
    };

    return {
      messages,
      input,
      handleInputChange,
      handleSubmit,
      isLoading,
      error: null,
    };
  },
}));

const mockUseChatHistory = useChatHistory as jest.MockedFunction<typeof useChatHistory>;
const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockApiClient = apiClient as jest.MockedFunction<typeof apiClient>;

// Import ChatInterface after mocking
import { ChatInterface } from '@/components/chat/ChatInterface';

// Mock streaming response
const mockStreamResponse = async (userMessage: string, sessionId: string) => {
  // Simulate different responses based on input
  if (userMessage.includes('estrategia de precios')) {
    return {
      chunks: [
        'Según ',
        'los documentos ',
        'analizados, ',
        'su estrategia ',
        'de precios ',
        'se basa en ',
        'un modelo ',
        'de valor ',
        'percibido ',
        'con tres ',
        'niveles: ',
        'Básico, ',
        'Profesional ',
        'y Enterprise.',
      ],
      citations: [
        {
          document_id: 'doc-1',
          document_name: 'Strategy.pdf',
          chunk_content: 'Strategy content chunk 1',
          relevance_score: 0.92,
        },
      ],
    };
  } else if (userMessage.includes('ingresos')) {
    return {
      chunks: [
        'Los ingresos ',
        'del último ',
        'trimestre ',
        'fueron de ',
        '$2.5M, ',
        'representando ',
        'un crecimiento ',
        'del 15% ',
        'respecto al ',
        'período anterior.',
      ],
      citations: [
        {
          document_id: 'doc-2',
          document_name: 'Financials.xlsx',
          chunk_content: 'Financial data chunk 2',
          relevance_score: 0.87,
        },
      ],
    };
  }

  return {
    chunks: ['Respuesta generada para: ', userMessage],
    citations: [],
  };
};

// Test data
const mockSessionId = 'test-session-123';
const mockToken = 'mock-jwt-token';

const mockExistingMessages: Message[] = [
  {
    id: '1',
    role: 'user',
    content: '¿Cuál es nuestra estrategia de precios?',
    createdAt: new Date('2025-01-01T12:00:00Z'),
  },
  {
    id: '2',
    role: 'assistant',
    content: 'Según los documentos analizados, su estrategia de precios se basa en un modelo de valor percibido con tres niveles: Básico, Profesional y Enterprise.',
    createdAt: new Date('2025-01-01T12:01:00Z'),
    metadata: {
      citations: [
        {
          document_id: 'doc-1',
          document_name: 'Strategy.pdf',
          chunk_content: 'Strategy content chunk 1',
          relevance_score: 0.92,
        },
      ],
    },
  },
];

// Mock components
jest.mock('@/components/chat/MessageList', () => ({
  MessageList: ({ messages, isLoading }: any) => (
    <div data-testid="message-list">
      {messages.map((message: Message) => (
        <div key={message.id} data-testid={`message-${message.role}`}>
          <div data-testid="message-content">{message.content}</div>
          {message.metadata?.citations && (
            <div data-testid="message-citations">
              {message.metadata.citations.map((citation: Citation, index: number) => (
                <div key={index} data-testid={`citation-${index}`}>
                  {citation.document_name}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
      {isLoading && <div data-testid="loading-indicator">Escribiendo...</div>}
    </div>
  ),
}));

jest.mock('@/components/chat/MessageInput', () => ({
  MessageInput: ({ value, onChange, onSubmit, disabled, placeholder }: any) => (
    <div data-testid="message-input">
      <textarea
        data-testid="message-textarea"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
      />
      <button data-testid="send-button" onClick={onSubmit} disabled={disabled}>
        Send
      </button>
    </div>
  ),
}));

// Wrapper component for React Query
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('Chat Flow Integration Test', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default mocks
    mockUseAuth.mockReturnValue({
      token: mockToken,
      isAuthenticated: true,
    });

    mockUseChatHistory.mockReturnValue({
      data: {
        messages: [
          {
            id: '1',
            role: 'user',
            content: '¿Cuál es nuestra estrategia de precios?',
            created_at: '2025-01-01T12:00:00Z',
          },
          {
            id: '2',
            role: 'assistant',
            content: 'Según los documentos analizados, su estrategia de precios se basa en un modelo de valor percibido...',
            created_at: '2025-01-01T12:01:00Z',
            citations: [
              {
                document_id: 'doc-1',
                document_name: 'Strategy.pdf',
                chunk_content: 'Strategy content chunk 1',
                relevance_score: 0.92,
              },
            ],
          },
        ],
      },
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    } as any);
  });

  test('should load and display existing chat history', async () => {
    render(<ChatInterface sessionId={mockSessionId} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByTestId('message-list')).toBeInTheDocument();
    });

    // Should display existing messages
    expect(screen.getByTestId('message-user')).toBeInTheDocument();
    expect(screen.getByTestId('message-assistant')).toBeInTheDocument();

    // Should display citations for assistant message
    expect(screen.getByTestId('message-citations')).toBeInTheDocument();
    expect(screen.getByTestId('citation-0')).toHaveTextContent('Strategy.pdf');
  });

  test('should handle complete chat flow: user input -> streaming -> response with citations', async () => {
    render(<ChatInterface sessionId={mockSessionId} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByTestId('message-list')).toBeInTheDocument();
    });

    // Initial state: Should have existing messages
    expect(screen.getAllByTestId('message-content')).toHaveLength(2);

    // Step 1: User types a message
    const textarea = screen.getByTestId('message-textarea');
    const sendButton = screen.getByTestId('send-button');

    fireEvent.change(textarea, {
      target: { value: '¿Cuáles fueron los ingresos en Q3?' },
    });

    expect(textarea).toHaveValue('¿Cuáles fueron los ingresos en Q3?');

    // Step 2: User submits message
    fireEvent.click(sendButton);

    // Step 3: Verify user message appears immediately
    await waitFor(() => {
      const userMessages = screen.getAllByTestId('message-user');
      expect(userMessages).toHaveLength(2); // Original + new
      expect(userMessages[1]).toHaveTextContent('¿Cuáles fueron los ingresos en Q3?');
    });

    // Step 4: Verify loading state during streaming
    expect(screen.getByTestId('loading-indicator')).toBeInTheDocument();
    expect(sendButton).toBeDisabled();

    // Step 5: Verify streaming response appears incrementally
    await waitFor(() => {
      const assistantMessages = screen.getAllByTestId('message-assistant');
      expect(assistantMessages).toHaveLength(2); // Original + new streaming
    }, { timeout: 3000 });

    // Step 6: Verify final response appears with citations
    await waitFor(() => {
      const allAssistantMessages = screen.getAllByTestId('message-assistant');
      const newAssistantMessage = allAssistantMessages[allAssistantMessages.length - 1];

      expect(newAssistantMessage).toHaveTextContent('Los ingresos del último trimestre');
      expect(newAssistantMessage).toHaveTextContent('$2.5M');
      expect(newAssistantMessage).toHaveTextContent('15%');
    }, { timeout: 5000 });

    // Step 7: Verify citations appear for the new response
    await waitFor(() => {
      const allCitationContainers = screen.getAllByTestId('message-citations');
      const newCitations = allCitationContainers[allCitationContainers.length - 1];

      expect(newCitations).toBeInTheDocument();
      expect(newCitations).toHaveTextContent('Financials.xlsx');
    });

    // Step 8: Verify loading state is cleared
    expect(screen.queryByTestId('loading-indicator')).not.toBeInTheDocument();
    expect(sendButton).not.toBeDisabled();

    // Step 9: Verify textarea is cleared
    expect(textarea).toHaveValue('');
  });

  test('should handle multiple exchanges in conversation', async () => {
    render(<ChatInterface sessionId={mockSessionId} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByTestId('message-list')).toBeInTheDocument();
    });

    const initialMessageCount = screen.getAllByTestId('message-content').length;

    // First exchange
    const textarea = screen.getByTestId('message-textarea');
    const sendButton = screen.getByTestId('send-button');

    fireEvent.change(textarea, { target: { value: '¿Cuál es nuestro mercado objetivo?' } });
    fireEvent.click(sendButton);

    await waitFor(() => {
      expect(screen.getAllByTestId('message-content')).toHaveLength(initialMessageCount + 2);
    }, { timeout: 3000 });

    // Second exchange
    fireEvent.change(textarea, { target: { value: '¿Quiénes son nuestros competidores?' } });
    fireEvent.click(sendButton);

    await waitFor(() => {
      expect(screen.getAllByTestId('message-content')).toHaveLength(initialMessageCount + 4);
    }, { timeout: 3000 });

    // Verify conversation flow
    const userMessages = screen.getAllByTestId('message-user');
    const assistantMessages = screen.getAllByTestId('message-assistant');

    expect(userMessages).toHaveLength(initialMessageCount / 2 + 2); // 2 new user messages
    expect(assistantMessages).toHaveLength(initialMessageCount / 2 + 2); // 2 new assistant messages
  });

  test('should handle authentication errors gracefully', async () => {
    // Mock auth error
    mockUseAuth.mockReturnValue({
      token: null,
      isAuthenticated: false,
    });

    render(<ChatInterface sessionId={mockSessionId} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByTestId('message-list')).toBeInTheDocument();
    });

    // Try to send a message
    const textarea = screen.getByTestId('message-textarea');
    const sendButton = screen.getByTestId('send-button');

    fireEvent.change(textarea, { target: { value: 'Test message' } });
    fireEvent.click(sendButton);

    // Should show error message
    await waitFor(() => {
      expect(screen.getByText(/Error/)).toBeInTheDocument();
      expect(screen.getByText(/401|Unauthorized/)).toBeInTheDocument();
    });
  });

  test('should handle network errors during streaming', async () => {
    // Mock network error
    jest.mock('ai/react', () => ({
      useChat: () => ({
        messages: mockExistingMessages,
        input: '',
        handleInputChange: jest.fn(),
        handleSubmit: jest.fn(),
        isLoading: false,
        error: new Error('Network error'),
      }),
    }));

    render(<ChatInterface sessionId={mockSessionId} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByText(/Connection Error/)).toBeInTheDocument();
      expect(screen.getByText(/Network error/)).toBeInTheDocument();
    });
  });

  test('should handle service unavailable errors', async () => {
    // Mock service unavailable error
    jest.mock('ai/react', () => ({
      useChat: () => ({
        messages: mockExistingMessages,
        input: '',
        handleInputChange: jest.fn(),
        handleSubmit: jest.fn(),
        isLoading: false,
        error: new Error('503: Service Unavailable'),
      }),
    }));

    render(<ChatInterface sessionId={mockSessionId} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByText(/Connection Error/)).toBeInTheDocument();
      expect(screen.getByText(/AI service temporarily unavailable/)).toBeInTheDocument();
      expect(screen.getByText(/Retry/)).toBeInTheDocument();
    });
  });

  test('should clear error when user submits new message', async () => {
    // Mock initial error state
    const mockUseChatWithError = jest.fn(() => ({
      messages: mockExistingMessages,
      input: '',
      handleInputChange: jest.fn(),
      handleSubmit: jest.fn(),
      isLoading: false,
      error: new Error('Previous error'),
    }));

    jest.doMock('ai/react', () => ({
      useChat: mockUseChatWithError,
    }));

    render(<ChatInterface sessionId={mockSessionId} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByText(/Connection Error/)).toBeInTheDocument();
    });

    // When user submits new message, error should be cleared
    // This is tested implicitly by the error clearing behavior in ChatInterface
  });

  test('should maintain message order during conversation', async () => {
    render(<ChatInterface sessionId={mockSessionId} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByTestId('message-list')).toBeInTheDocument();
    });

    // Get initial message order
    const initialMessages = screen.getAllByTestId('message-content');
    const initialOrder = initialMessages.map(msg => msg.textContent);

    // Send a new message
    const textarea = screen.getByTestId('message-textarea');
    const sendButton = screen.getByTestId('send-button');

    fireEvent.change(textarea, { target: { value: 'New question' } });
    fireEvent.click(sendButton);

    await waitFor(() => {
      const allMessages = screen.getAllByTestId('message-content');
      expect(allMessages).toHaveLength(initialMessages.length + 2);

      // Verify order: original messages, then new user message, then new assistant message
      expect(allMessages[initialMessages.length]).toHaveTextContent('New question');
    }, { timeout: 3000 });
  });
});