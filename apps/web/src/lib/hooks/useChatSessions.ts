import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useChatStore } from '@/lib/stores/chatStore';
import { env } from '@/lib/env';
import type { ChatSession } from '@/lib/stores/chatStore';


export function useChatSessions() {
  const setSessions = useChatStore((state) => state.setSessions);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['chat-sessions'],
    queryFn: async () => {
      const response = await fetch(`${env.apiUrl}/chat/sessions`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch sessions');
      }

      const result = await response.json();
      return result.sessions;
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