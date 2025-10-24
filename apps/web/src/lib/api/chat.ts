import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from './api-client';
import { ChatSession, ChatSessionWithStats, ChatMessage, Citation, ResponseType, FallbackReason } from '@saas-ai-executive/shared';

// Response types that match the backend API responses
export interface GetSessionsResponse {
  sessions: ChatSessionWithStats[];
}

export interface CreateSessionResponse {
  id: string;
  title: string;
  created_at: Date;
  updated_at: Date;
}

export interface CreateMessageResponse {
  id: string;
  role: string;
  content: string;
  citations?: Citation[];
  created_at: Date;
}

export interface GetMessagesResponse {
  messages: ChatMessage[];
}

export interface ChatHistoryResponse {
  messages: Array<{
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    citations?: Citation[];
    created_at: string;
    response_type?: ResponseType;
    fallback_reason?: FallbackReason;
    similarity_scores?: number[];
    threshold_used?: number;
  }>;
}

export interface UpdateSessionResponse {
  id: string;
  title: string;
  created_at: Date;
  updated_at: Date;
}

/**
 * Hook to fetch all chat sessions with stats
 */
export function useChatSessions() {
  return useQuery<GetSessionsResponse>({
    queryKey: ['chat', 'sessions'],
    queryFn: () => apiClient<GetSessionsResponse>('/chat/sessions'),
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
}

/**
 * Hook to create a new chat session
 */
export function useCreateSession() {
  const queryClient = useQueryClient();

  return useMutation<CreateSessionResponse, Error, { title?: string }>({
    mutationFn: async (data) => {
      return apiClient<CreateSessionResponse>('/chat/sessions', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      // Invalidate sessions query to trigger refresh
      queryClient.invalidateQueries({ queryKey: ['chat', 'sessions'] });
    },
  });
}

/**
 * Hook to delete a chat session with optimistic UI updates
 */
export function useDeleteSession() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string>({
    mutationFn: async (sessionId: string) => {
      await apiClient(`/chat/sessions/${sessionId}`, {
        method: 'DELETE',
      });
    },
    onMutate: async (sessionId) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['chat', 'sessions'] });

      // Snapshot the previous value
      const previousSessions = queryClient.getQueryData<GetSessionsResponse>(['chat', 'sessions']);

      // Optimistically remove the session from the list
      if (previousSessions) {
        queryClient.setQueryData<GetSessionsResponse>(['chat', 'sessions'], {
          sessions: previousSessions.sessions.filter(session => session.id !== sessionId),
        });
      }

      // Return a context object with the snapshotted value
      return { previousSessions };
    },
    onError: (error, sessionId, context: any) => {
      // If the mutation fails, roll back
      if (context?.previousSessions) {
        queryClient.setQueryData(['chat', 'sessions'], context.previousSessions);
      }
    },
    onSettled: () => {
      // Always refetch after error or success to ensure UI is in sync
      queryClient.invalidateQueries({ queryKey: ['chat', 'sessions'] });
    },
  });
}

/**
 * Hook to rename a chat session
 */
export function useRenameSession() {
  const queryClient = useQueryClient();

  return useMutation<UpdateSessionResponse, Error, { sessionId: string; title: string }>({
    mutationFn: async ({ sessionId, title }) => {
      return apiClient<UpdateSessionResponse>(`/chat/sessions/${sessionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ title }),
      });
    },
    onMutate: async ({ sessionId, title }) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['chat', 'sessions'] });

      // Snapshot the previous value
      const previousSessions = queryClient.getQueryData<GetSessionsResponse>(['chat', 'sessions']);

      // Optimistically update the session title
      if (previousSessions) {
        queryClient.setQueryData<GetSessionsResponse>(['chat', 'sessions'], {
          sessions: previousSessions.sessions.map(session =>
            session.id === sessionId
              ? { ...session, title, updated_at: new Date() }
              : session
          ),
        });
      }

      // Return a context object with the snapshotted value
      return { previousSessions };
    },
    onError: (error, { sessionId }, context: any) => {
      // If the mutation fails, roll back
      if (context?.previousSessions) {
        queryClient.setQueryData(['chat', 'sessions'], context.previousSessions);
      }
    },
    onSettled: () => {
      // Always refetch after error or success to ensure UI is in sync
      queryClient.invalidateQueries({ queryKey: ['chat', 'sessions'] });
    },
  });
}

/**
 * Hook to fetch messages for a specific session
 */
export function useChatMessages(sessionId: string | null) {
  return useQuery<GetMessagesResponse>({
    queryKey: ['chat', 'sessions', sessionId, 'messages'],
    queryFn: () => {
      if (!sessionId) throw new Error('Session ID is required');
      return apiClient<GetMessagesResponse>(`/chat/sessions/${sessionId}/messages`);
    },
    enabled: !!sessionId, // Only run query if sessionId is provided
    staleTime: 1000 * 60 * 1, // 1 minute
  });
}

/**
 * Hook to fetch chat history for a specific session (Story 3.9 requirement)
 */
export function useChatHistory(sessionId: string) {
  return useQuery({
    queryKey: ['chat', 'messages', sessionId],
    queryFn: () => apiClient<ChatHistoryResponse>(`/chat/sessions/${sessionId}/messages`),
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: false, // Don't refetch on window focus (streaming updates UI directly)
    enabled: !!sessionId, // Only run query if sessionId is provided
  });
}

/**
 * Hook to create a message in a session
 */
export function useCreateMessage() {
  const queryClient = useQueryClient();

  return useMutation<CreateMessageResponse, Error, {
    session_id: string;
    role: 'user' | 'assistant';
    content: string;
    citations?: Citation[];
  }>({
    mutationFn: async (data) => {
      return apiClient<CreateMessageResponse>('/chat/messages', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: (_, { session_id }) => {
      // Invalidate messages query for the specific session
      queryClient.invalidateQueries({ queryKey: ['chat', 'sessions', session_id, 'messages'] });
      // Invalidate sessions list to update last_message_preview and updated_at
      queryClient.invalidateQueries({ queryKey: ['chat', 'sessions'] });
    },
  });
}