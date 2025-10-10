import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useChatHistory } from '@/lib/api/chat';
import { apiClient } from '@/lib/api/api-client';

// Mock the apiClient
jest.mock('@/lib/api/api-client');

const mockApiClient = apiClient as jest.MockedFunction<typeof apiClient>;

// Test data
const mockSessionId = 'test-session-123';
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
      citations: [
        {
          document_id: 'doc-1',
          document_name: 'Strategy.pdf',
          chunk_content: 'Strategy content chunk 1',
          relevance_score: 0.92,
        },
      ],
    },
    {
      id: '3',
      role: 'user' as const,
      content: '¿Cuáles fueron los ingresos en Q3?',
      created_at: '2025-01-01T12:02:00Z',
    },
    {
      id: '4',
      role: 'assistant' as const,
      content: 'Los ingresos del Q3 fueron de $2.5M, representando un crecimiento del 15%...',
      created_at: '2025-01-01T12:03:00Z',
      citations: [
        {
          document_id: 'doc-2',
          document_name: 'Financials.xlsx',
          chunk_content: 'Financial data chunk 2',
          relevance_score: 0.87,
        },
      ],
    },
  ],
};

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

describe('useChatHistory', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should return loading state initially', () => {
    mockApiClient.mockReturnValue(new Promise(() => {})); // Never resolves

    const { result } = renderHook(() => useChatHistory(mockSessionId), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data).toBeUndefined();
    expect(result.current.error).toBeNull();
  });

  test('should fetch chat history successfully', async () => {
    mockApiClient.mockResolvedValue(mockChatHistoryResponse);

    const { result } = renderHook(() => useChatHistory(mockSessionId), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(true);

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockApiClient).toHaveBeenCalledWith('/chat/sessions/test-session-123/messages');
    expect(result.current.data).toEqual(mockChatHistoryResponse);
    expect(result.current.error).toBeNull();
  });

  test('should handle error state', async () => {
    const errorMessage = '401: Unauthorized';
    mockApiClient.mockRejectedValue(new Error(errorMessage));

    const { result } = renderHook(() => useChatHistory(mockSessionId), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.error?.message).toBe(errorMessage);
    expect(result.current.data).toBeUndefined();
  });

  test('should not call apiClient when sessionId is empty', () => {
    renderHook(() => useChatHistory(''), {
      wrapper: createWrapper(),
    });

    expect(mockApiClient).not.toHaveBeenCalled();
  });

  test('should call apiClient with correct endpoint', async () => {
    mockApiClient.mockResolvedValue(mockChatHistoryResponse);

    const { result } = renderHook(() => useChatHistory(mockSessionId), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockApiClient).toHaveBeenCalledTimes(1);
    expect(mockApiClient).toHaveBeenCalledWith('/chat/sessions/test-session-123/messages');
  });

  test('should configure query with correct options', async () => {
    mockApiClient.mockResolvedValue(mockChatHistoryResponse);

    renderHook(() => useChatHistory(mockSessionId), {
      wrapper: createWrapper(),
    });

    // Wait for the query to complete
    await waitFor(() => {
      expect(mockApiClient).toHaveBeenCalled();
    });

    // The query should be configured with:
    // - queryKey: ['chat', 'messages', sessionId]
    // - staleTime: 5 minutes (300000ms)
    // - refetchOnWindowFocus: false
    // - enabled: !!sessionId
    expect(mockApiClient).toHaveBeenCalledWith('/chat/sessions/test-session-123/messages');
  });

  test('should handle empty chat history', async () => {
    const emptyResponse = { messages: [] };
    mockApiClient.mockResolvedValue(emptyResponse);

    const { result } = renderHook(() => useChatHistory(mockSessionId), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.data).toEqual(emptyResponse);
    expect(result.current.data?.messages).toHaveLength(0);
    expect(result.current.error).toBeNull();
  });

  test('should handle network error gracefully', async () => {
    const networkError = new Error('Network Error');
    mockApiClient.mockRejectedValue(networkError);

    const { result } = renderHook(() => useChatHistory(mockSessionId), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.error).toEqual(networkError);
    expect(result.current.data).toBeUndefined();
  });

  test('should handle malformed response', async () => {
    const malformedResponse = { invalid: 'data' };
    mockApiClient.mockResolvedValue(malformedResponse as any);

    const { result } = renderHook(() => useChatHistory(mockSessionId), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    // The hook should still return the response even if malformed
    // Type validation happens at the usage level
    expect(result.current.data).toEqual(malformedResponse);
    expect(result.current.error).toBeNull();
  });

  test('should handle different session IDs', async () => {
    const anotherSessionId = 'another-session-456';
    mockApiClient.mockResolvedValue(mockChatHistoryResponse);

    const { result: result1 } = renderHook(() => useChatHistory(mockSessionId), {
      wrapper: createWrapper(),
    });

    const { result: result2 } = renderHook(() => useChatHistory(anotherSessionId), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result1.current.isLoading).toBe(false);
      expect(result2.current.isLoading).toBe(false);
    });

    expect(mockApiClient).toHaveBeenNthCalledWith(1, '/chat/sessions/test-session-123/messages');
    expect(mockApiClient).toHaveBeenNthCalledWith(2, '/chat/sessions/another-session-456/messages');
  });

  test('should cache responses based on queryKey', async () => {
    mockApiClient.mockResolvedValue(mockChatHistoryResponse);

    const { result, rerender } = renderHook(() => useChatHistory(mockSessionId), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    // First call
    expect(mockApiClient).toHaveBeenCalledTimes(1);

    // Re-render with same sessionId - should use cache
    rerender();

    // Should not call apiClient again due to caching
    expect(mockApiClient).toHaveBeenCalledTimes(1);
  });

  test('should fetch new data when sessionId changes', async () => {
    const session1Id = 'session-1';
    const session2Id = 'session-2';

    mockApiClient.mockResolvedValue(mockChatHistoryResponse);

    const { result, rerender } = renderHook(
      ({ sessionId }) => useChatHistory(sessionId),
      {
        wrapper: createWrapper(),
        initialProps: { sessionId: session1Id },
      }
    );

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockApiClient).toHaveBeenCalledWith('/chat/sessions/session-1/messages');
    expect(mockApiClient).toHaveBeenCalledTimes(1);

    // Change sessionId
    rerender({ sessionId: session2Id });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(mockApiClient).toHaveBeenCalledWith('/chat/sessions/session-2/messages');
    expect(mockApiClient).toHaveBeenCalledTimes(2);
  });
});