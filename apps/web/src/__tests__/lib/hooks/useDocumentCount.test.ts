import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useDocumentCount } from '@/lib/hooks/useDocumentCount';

// Mock fetch
global.fetch = jest.fn();

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

// Mock window.location
Object.defineProperty(window, 'location', {
  value: {
    href: '',
  },
  writable: true,
});

describe('useDocumentCount', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
          gcTime: 0, // Disable caching for tests
        },
      },
    });

    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue('test-token');
  });

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  describe('Successful API Response', () => {
    it('fetches document count from API', async () => {
      const mockResponse = { count: 5 };
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const { result } = renderHook(() => useDocumentCount(), { wrapper });

      expect(result.current.isLoading).toBe(true);
      expect(result.current.documentCount).toBe(0);

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.documentCount).toBe(5);
      expect(result.current.error).toBe(null);

      expect(fetch).toHaveBeenCalledWith('/api/documents/count', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer test-token',
        },
      });
    });

    it('returns 0 when API returns empty data', async () => {
      const mockResponse = { count: 0 };
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const { result } = renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.documentCount).toBe(0);
      expect(result.current.error).toBe(null);
    });

    it('includes correct query key', async () => {
      const mockResponse = { count: 3 };
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      renderHook(() => useDocumentCount(), { wrapper });

      // Check that the query key is used correctly by accessing the cache
      const cache = queryClient.getQueryCache();
      const queries = cache.getAll();
      expect(queries.some(q => q.queryKey[0] === 'document-count')).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('handles 401 unauthorized error', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 401,
      });

      const { result } = renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.error?.message).toBe('Authentication required');

      // Should remove token and redirect to login
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('auth_token');
      expect(window.location.href).toBe('/login');
    });

    it('handles 403 forbidden error', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 403,
      });

      const { result } = renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.error?.message).toBe('Access denied');
    });

    it('handles 500 server error', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 500,
      });

      const { result } = renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.error?.message).toBe('Server error. Please try again later.');
    });

    it('handles generic HTTP error', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 400,
      });

      const { result } = renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.error?.message).toBe('Failed to fetch document count');
    });

    it('handles network error', async () => {
      (fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const { result } = renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.error?.message).toBe('Network error');
    });

    it('handles missing auth token', () => {
      localStorageMock.getItem.mockReturnValue(null);

      const { result } = renderHook(() => useDocumentCount(), { wrapper });

      expect(result.current.error).toBeInstanceOf(Error);
      expect(result.current.error?.message).toBe('No authentication token found');
    });
  });

  describe('Refetch Functionality', () => {
    it('provides refetch function', async () => {
      const mockResponse = { count: 2 };
      (fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: async () => mockResponse,
      });

      const { result } = renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(typeof result.current.refetch).toBe('function');

      // Call refetch
      await result.current.refetch();

      // Fetch should be called again
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('refetch updates data', async () => {
      // Initial response
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ count: 1 }),
      });

      const { result } = renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(result.current.documentCount).toBe(1);
      });

      // Refetch with different data
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ count: 10 }),
      });

      await result.current.refetch();

      await waitFor(() => {
        expect(result.current.documentCount).toBe(10);
      });
    });
  });

  describe('Query Configuration', () => {
    it('uses correct cache configuration', async () => {
      const mockResponse = { count: 3 };
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledTimes(1);
      });

      // Get the query from cache
      const cache = queryClient.getQueryCache();
      const query = cache.getAll().find(q => q.queryKey[0] === 'document-count');

      expect(query).toBeDefined();
      expect(query?.options.staleTime).toBe(5 * 60 * 1000); // 5 minutes
      expect(query?.options.gcTime).toBe(10 * 60 * 1000); // 10 minutes
    });

    it('does not refetch on window focus by default', async () => {
      const mockResponse = { count: 3 };
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledTimes(1);
      });

      // Simulate window focus
      window.dispatchEvent(new Event('focus'));

      // Should not trigger additional fetch
      expect(fetch).toHaveBeenCalledTimes(1);
    });
  });

  describe('Retry Logic', () => {
    it('retries on non-auth errors', async () => {
      // First call fails with 500 error
      (fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: false,
          status: 500,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ count: 5 }),
        });

      const { result } = renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      }, { timeout: 5000 }); // Allow time for retries

      // Should have succeeded after retry
      expect(result.current.documentCount).toBe(5);
      expect(result.current.error).toBe(null);
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('does not retry on auth errors', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 401,
      });

      const { result } = renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Should not retry on auth error
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(result.current.error?.message).toBe('Authentication required');
    });
  });

  describe('Authorization Header', () => {
    it('includes authorization header with bearer token', async () => {
      const mockResponse = { count: 3 };
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      localStorageMock.getItem.mockReturnValue('my-secret-token');

      renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledTimes(1);
      });

      expect(fetch).toHaveBeenCalledWith('/api/documents/count', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer my-secret-token',
        },
      });
    });

    it('uses correct API endpoint', async () => {
      const mockResponse = { count: 3 };
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      renderHook(() => useDocumentCount(), { wrapper });

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledTimes(1);
      });

      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('/api/documents/count'),
        expect.any(Object)
      );
    });
  });
});