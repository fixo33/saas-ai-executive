import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useChatStore } from '@/lib/stores/chatStore';
import type { ChatSession } from '@/lib/stores/chatStore';

// Mock data for Story 7.1 - API endpoint will be created in later stories
const mockChatSessions: ChatSession[] = [
  {
    id: '1',
    tenant_id: 'tenant-1',
    title: 'Business Strategy Discussion',
    created_at: '2025-10-16T10:00:00Z',
    updated_at: '2025-10-16T10:30:00Z',
  },
  {
    id: '2',
    tenant_id: 'tenant-1',
    title: 'Marketing Campaign Ideas',
    created_at: '2025-10-16T09:00:00Z',
    updated_at: '2025-10-16T09:45:00Z',
  },
  {
    id: '3',
    tenant_id: 'tenant-1',
    title: 'Financial Analysis Q4',
    created_at: '2025-10-15T14:00:00Z',
    updated_at: '2025-10-15T15:20:00Z',
  },
];

export function useChatSessions() {
  const setSessions = useChatStore((state) => state.setSessions);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['chat-sessions'],
    queryFn: async () => {
      // TODO: Replace with actual API call when endpoint is available
      // const response = await fetch('/api/chat/sessions', {
      //   headers: {
      //     Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
      //   },
      // });

      // if (!response.ok) {
      //   throw new Error('Failed to fetch sessions');
      // }

      // const result = await response.json();
      // return result.sessions;

      // Mock implementation for Story 7.1
      await new Promise(resolve => setTimeout(resolve, 500)); // Simulate network delay
      return mockChatSessions;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes (gcTime replaced cacheTime in v5)
  });

  // Update store when data changes
  React.useEffect(() => {
    if (data) {
      setSessions(data);
    }
  }, [data, setSessions]);

  return {
    sessions: data || [],
    isLoading,
    error,
    refetch,
  };
}