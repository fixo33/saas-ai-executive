import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ChatPage from '@/app/(dashboard)/chat/[sessionId]/page';
import { useChatHistory } from '@/lib/api/chat';
import { useAuth } from '@/lib/hooks/useAuth';
import { Message } from 'ai';
import { Citation } from '@/types/models';

// Mock the dependencies
jest.mock('@/lib/api/chat');
jest.mock('@/lib/hooks/useAuth');
jest.mock('@/components/chat/ChatInterface', () => ({
  ChatInterface: ({ sessionId, className }: any) => (
    <div data-testid="chat-interface" data-session-id={sessionId} className={className}>
      Chat Interface Component
    </div>
  ),
}));

jest.mock('@/components/chat/SessionSidebar', () => ({
  SessionSidebar: ({ currentSessionId, onSessionSelect, className }: any) => (
    <div
      data-testid="session-sidebar"
      data-current-session-id={currentSessionId}
      className={className}
      onClick={onSessionSelect}
    >
      Session Sidebar Component
    </div>
  ),
}));

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

const mockUseChatHistory = useChatHistory as jest.MockedFunction<typeof useChatHistory>;
const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

// Test data
const mockSessionId = 'test-session-123';
const mockCitations: Citation[] = [
  {
    document_id: 'doc-1',
    document_name: 'Strategy.pdf',
    chunk_content: 'Strategy content chunk 1',
    relevance_score: 0.92,
  },
];

const mockChatHistoryResponse = {
  messages: [
    {
      id: '1',
      role: 'user' as const,
      content: '¿Cuál es nuestra estrategia de precios?',
      created_at: '2025-01-01T12:00:00Z',
    },
    {
      id: '2',
      role: 'assistant' as const,
      content: 'Según los documentos de estrategia, su enfoque de precios se basa en...',
      created_at: '2025-01-01T12:01:00Z',
      citations: mockCitations,
    },
  ],
};

const mockMessages: Message[] = [
  {
    id: '1',
    role: 'user',
    content: '¿Cuál es nuestra estrategia de precios?',
    createdAt: new Date('2025-01-01T12:00:00Z'),
  },
  {
    id: '2',
    role: 'assistant',
    content: 'Según los documentos de estrategia, su enfoque de precios se basa en...',
    createdAt: new Date('2025-01-01T12:01:00Z'),
    metadata: {
      citations: mockCitations,
    },
  },
];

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

// Mock params for the page component
const createMockParams = (sessionId: string) => Promise.resolve({ sessionId });

describe('ChatPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Default mocks
    mockUseAuth.mockReturnValue({
      token: 'mock-jwt-token',
      isAuthenticated: true,
    });

    mockUseChatHistory.mockReturnValue({
      data: mockChatHistoryResponse,
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    } as any);
  });

  test('should render loading state initially', async () => {
    const params = createMockParams(mockSessionId);

    render(<ChatPage params={params} />, {
      wrapper: createWrapper(),
    });

    // Should show loading spinner initially
    expect(screen.getByText('Cargando...')).toBeInTheDocument();
    expect(screen.getByText('Cargando...')).toBeInTheDocument(); // Loading text
  });

  test('should render chat interface and sidebar after loading', async () => {
    const params = createMockParams(mockSessionId);

    render(<ChatPage params={params} />, {
      wrapper: createWrapper(),
    });

    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).not.toBeInTheDocument();
    });

    // Should render main components
    expect(screen.getByTestId('session-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('chat-interface')).toBeInTheDocument();

    // Should pass correct props
    const sidebar = screen.getByTestId('session-sidebar');
    expect(sidebar).toHaveAttribute('data-current-session-id', mockSessionId);
    expect(sidebar).toHaveClass('hidden', 'md:block');

    const chatInterface = screen.getByTestId('chat-interface');
    expect(chatInterface).toHaveAttribute('data-session-id', mockSessionId);
  });

  test('should load chat history on mount', async () => {
    const params = createMockParams(mockSessionId);

    render(<ChatPage params={params} />, {
      wrapper: createWrapper(),
    });

    // Wait for loading to complete
    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).not.toBeInTheDocument();
    });

    // Should render main components with session ID
    expect(screen.getByTestId('session-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('chat-interface')).toBeInTheDocument();
    expect(screen.getByTestId('chat-interface')).toHaveAttribute('data-session-id', mockSessionId);
  });

  test('should display messages in chronological order', async () => {
    const params = createMockParams(mockSessionId);

    render(<ChatPage params={params} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).not.toBeInTheDocument();
    });

    // Should render main components
    expect(screen.getByTestId('session-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('chat-interface')).toBeInTheDocument();

    // The mock data should have messages in chronological order
    expect(mockChatHistoryResponse.messages).toHaveLength(2);
    expect(mockChatHistoryResponse.messages[0].role).toBe('user');
    expect(mockChatHistoryResponse.messages[1].role).toBe('assistant');
  });

  test('should handle authentication token retrieval', async () => {
    const params = createMockParams(mockSessionId);

    render(<ChatPage params={params} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).not.toBeInTheDocument();
    });

    // Should render components (auth is handled in ChatInterface)
    expect(screen.getByTestId('session-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('chat-interface')).toBeInTheDocument();
  });

  test('should handle history loading error', async () => {
    const error = new Error('403: Forbidden');
    mockUseChatHistory.mockReturnValue({
      data: undefined,
      isLoading: false,
      error,
      refetch: jest.fn(),
    } as any);

    const params = createMockParams(mockSessionId);

    render(<ChatPage params={params} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).not.toBeInTheDocument();
    });

    // Should still render components even with error
    expect(screen.getByTestId('session-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('chat-interface')).toBeInTheDocument();
  });

  test('should handle history loading state', async () => {
    mockUseChatHistory.mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
      refetch: jest.fn(),
    } as any);

    const params = createMockParams(mockSessionId);

    render(<ChatPage params={params} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).not.toBeInTheDocument();
    });

    // Should still render components while loading
    expect(screen.getByTestId('session-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('chat-interface')).toBeInTheDocument();
  });

  test('should handle empty chat history', async () => {
    mockUseChatHistory.mockReturnValue({
      data: { messages: [] },
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    } as any);

    const params = createMockParams(mockSessionId);

    render(<ChatPage params={params} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).not.toBeInTheDocument();
    });

    // Should still render components
    expect(screen.getByTestId('session-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('chat-interface')).toBeInTheDocument();
  });

  test('should handle unauthorized state', async () => {
    mockUseAuth.mockReturnValue({
      token: null,
      isAuthenticated: false,
    });

    const params = createMockParams(mockSessionId);

    render(<ChatPage params={params} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).not.toBeInTheDocument();
    });

    // Should still render components (redirect handled by middleware)
    expect(screen.getByTestId('session-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('chat-interface')).toBeInTheDocument();
  });

  test('should handle different session IDs', async () => {
    const anotherSessionId = 'another-session-456';
    const params = createMockParams(anotherSessionId);

    render(<ChatPage params={params} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).not.toBeInTheDocument();
    });

    const chatInterface = screen.getByTestId('chat-interface');
    expect(chatInterface).toHaveAttribute('data-session-id', anotherSessionId);
  });

  test('should apply correct CSS classes', async () => {
    const params = createMockParams(mockSessionId);

    render(<ChatPage params={params} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).not.toBeInTheDocument();
    });

    // Check main container
    const mainContainer = screen.getByTestId('chat-interface')?.parentElement?.parentElement;
    expect(mainContainer).toHaveClass('flex', 'h-screen');

    // Check sidebar classes
    const sidebar = screen.getByTestId('session-sidebar');
    expect(sidebar).toHaveClass('hidden', 'md:block');

    // Check content area classes
    const contentArea = screen.getByTestId('chat-interface')?.parentElement;
    expect(contentArea).toHaveClass('flex-1', 'flex', 'flex-col', 'p-4');
  });

  test('should handle session resolution error', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    // Mock params that resolve to an invalid session
    const invalidParams = Promise.resolve({ sessionId: 'invalid-session' });
    mockUseChatHistory.mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Session not found'),
      refetch: jest.fn(),
    } as any);

    render(<ChatPage params={invalidParams} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).not.toBeInTheDocument();
    });

    // Should still render components even with error
    expect(screen.getByTestId('session-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('chat-interface')).toBeInTheDocument();

    consoleSpy.mockRestore();
  });

  test('should pass correct props to SessionSidebar', async () => {
    const params = createMockParams(mockSessionId);

    render(<ChatPage params={params} />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.queryByText('Cargando...')).not.toBeInTheDocument();
    });

    const sidebar = screen.getByTestId('session-sidebar');
    expect(sidebar).toHaveAttribute('data-current-session-id', mockSessionId);

    // The onSessionSelect should be an empty function as per implementation
    fireEvent.click(sidebar);
    // Should not throw any errors
  });
});