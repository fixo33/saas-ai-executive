import { useQuery } from '@tanstack/react-query';

/**
 * Response interface for document count API
 */
interface DocumentCountResponse {
  count: number;
}

/**
 * Hook to fetch and cache document count for the current tenant
 *
 * Features:
 * - Uses TanStack Query for caching and state management
 * - Includes proper authentication headers
 * - Handles errors gracefully
 * - 5-minute stale time for performance
 * - 10-minute garbage collection time
 *
 * @returns Object with document count, loading state, and error
 *
 * @example
 * const { documentCount, isLoading, error } = useDocumentCount();
 *
 * if (isLoading) return <div>Loading...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 * return <div>You have {documentCount} documents</div>;
 */
export function useDocumentCount() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['document-count'],
    queryFn: async (): Promise<DocumentCountResponse> => {
      // Get auth token from localStorage
      const token = typeof window !== 'undefined'
        ? localStorage.getItem('auth_token')
        : null;

      if (!token) {
        throw new Error('No authentication token found');
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/documents/count`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        // Handle different error status codes
        if (response.status === 401) {
          // Token expired or invalid - redirect to login
          localStorage.removeItem('auth_token');
          window.location.href = '/login';
          throw new Error('Authentication required');
        } else if (response.status === 403) {
          throw new Error('Access denied');
        } else if (response.status >= 500) {
          throw new Error('Server error. Please try again later.');
        } else {
          throw new Error('Failed to fetch document count');
        }
      }

      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes - data considered fresh
    gcTime: 10 * 60 * 1000,   // 10 minutes - garbage collection time
    retry: (failureCount, error) => {
      // Don't retry on authentication errors
      if (error.message.includes('Authentication') || error.message.includes('Access denied')) {
        return false;
      }
      // Retry up to 3 times for other errors
      return failureCount < 3;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
    refetchOnWindowFocus: false, // Don't refetch on window focus for better UX
    refetchOnReconnect: true,    // Refetch when reconnecting to internet
  });

  return {
    documentCount: data?.count ?? 0,
    isLoading,
    error,
    refetch,
  };
}