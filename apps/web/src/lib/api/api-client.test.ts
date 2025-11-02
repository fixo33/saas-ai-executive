import { apiClient, EnhancedApiError, isRetryableError, getRetryDelay } from './api-client';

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

// Mock document.cookie
Object.defineProperty(document, 'cookie', {
  value: '',
  writable: true,
});

// Mock environment
const mockEnv = {
  apiUrl: 'http://localhost:3001',
};

jest.mock('../env', () => ({
  env: mockEnv,
}));

describe('apiClient', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
    document.cookie = '';
  });

  describe('successful requests', () => {
    it('should make successful API request with token', async () => {
      const mockResponse = { data: 'test data' };
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
        headers: {
          get: () => 'test-correlation-id',
        },
      });

      localStorageMock.getItem.mockReturnValue('test-token');

      const result = await apiClient('/test', { method: 'GET' });

      expect(fetch).toHaveBeenCalledWith('http://localhost:3001/test', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Correlation-ID': expect.stringMatching(/^web_\d+_[a-z0-9]+$/),
          'Authorization': 'Bearer test-token',
        },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should make successful API request without token', async () => {
      const mockResponse = { data: 'test data' };
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
        headers: {
          get: () => 'test-correlation-id',
        },
      });

      const result = await apiClient('/public/test', { method: 'GET' });

      expect(fetch).toHaveBeenCalledWith('http://localhost:3001/public/test', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Correlation-ID': expect.stringMatching(/^web_\d+_[a-z0-9]+$/),
        },
      });
      expect(result).toEqual(mockResponse);
    });

    it('should fall back to cookie for token when localStorage is empty', async () => {
      const mockResponse = { data: 'test data' };
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
        headers: {
          get: () => 'test-correlation-id',
        },
      });

      localStorageMock.getItem.mockReturnValue(null);
      document.cookie = 'auth_token=cookie-token';

      const result = await apiClient('/test', { method: 'GET' });

      expect(fetch).toHaveBeenCalledWith('http://localhost:3001/test', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Correlation-ID': expect.stringMatching(/^web_\d+_[a-z0-9]+$/),
          'Authorization': 'Bearer cookie-token',
        },
      });
      expect(result).toEqual(mockResponse);
    });
  });

  describe('error handling', () => {
    it('should preserve "Invalid credentials" message from backend', async () => {
      const errorResponse = {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid credentials',
          timestamp: '2025-11-02T10:00:00.000Z',
          request_id: 'test-123',
        },
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve(errorResponse),
      });

      await expect(apiClient('/auth/login', { method: 'POST' })).rejects.toThrow(
        'Invalid credentials'
      );
    });

    it('should use fallback message for other unauthorized errors', async () => {
      const errorResponse = {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Token expired',
          timestamp: '2025-11-02T10:00:00.000Z',
          request_id: 'test-123',
        },
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve(errorResponse),
      });

      await expect(apiClient('/protected', { method: 'GET' })).rejects.toThrow(
        'Authentication required. Please log in.'
      );
    });

    it('should use predefined messages for known error codes', async () => {
      const errorResponse = {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Some validation message',
          timestamp: '2025-11-02T10:00:00.000Z',
          request_id: 'test-123',
        },
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: () => Promise.resolve(errorResponse),
      });

      await expect(apiClient('/test', { method: 'POST' })).rejects.toThrow(
        'Invalid input provided. Please check your data and try again.'
      );
    });

    it('should use backend message for unknown error codes', async () => {
      const errorResponse = {
        error: {
          code: 'UNKNOWN_CODE',
          message: 'Some unknown error occurred',
          timestamp: '2025-11-02T10:00:00.000Z',
          request_id: 'test-123',
        },
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () => Promise.resolve(errorResponse),
      });

      await expect(apiClient('/test', { method: 'GET' })).rejects.toThrow(
        'Some unknown error occurred'
      );
    });

    it('should create enhanced error object with correct properties', async () => {
      const errorResponse = {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Invalid credentials',
          timestamp: '2025-11-02T10:00:00.000Z',
          request_id: 'test-123',
          details: { attempt: 3 },
        },
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: () => Promise.resolve(errorResponse),
      });

      try {
        await apiClient('/auth/login', { method: 'POST' });
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.statusCode).toBe(401);
        expect(enhancedError.errorCode).toBe('UNAUTHORIZED');
        expect(enhancedError.correlationId).toBe('test-123');
        expect(enhancedError.userMessage).toBe('Invalid credentials');
        expect(enhancedError.details).toEqual({ attempt: 3 });
      }
    });

    it('should handle malformed error responses', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () => Promise.reject(new Error('Invalid JSON')),
      });

      await expect(apiClient('/test', { method: 'GET' })).rejects.toThrow(
        'API request failed'
      );
    });

    it('should handle non-JSON error responses', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: () => Promise.reject(new Error('Not JSON')),
      });

      await expect(apiClient('/test', { method: 'GET' })).rejects.toThrow(
        'API request failed'
      );
    });
  });

  describe('utility functions', () => {
    describe('isRetryableError', () => {
      it('should return true for retryable error codes with 5xx status', () => {
        const retryableError = {
          statusCode: 500,
          errorCode: 'RATE_LIMIT_EXCEEDED',
        } as EnhancedApiError;

        expect(isRetryableError(retryableError)).toBe(true);
      });

      it('should return false for retryable error codes with 4xx status', () => {
        const nonRetryableError = {
          statusCode: 429,
          errorCode: 'RATE_LIMIT_EXCEEDED',
        } as EnhancedApiError;

        expect(isRetryableError(nonRetryableError)).toBe(false);
      });

      it('should return false for non-retryable error codes', () => {
        const nonRetryableError = {
          statusCode: 500,
          errorCode: 'VALIDATION_ERROR',
        } as EnhancedApiError;

        expect(isRetryableError(nonRetryableError)).toBe(false);
      });
    });

    describe('getRetryDelay', () => {
      it('should calculate exponential backoff for rate limit errors', () => {
        const rateLimitError = {
          errorCode: 'RATE_LIMIT_EXCEEDED',
        } as EnhancedApiError;

        expect(getRetryDelay(rateLimitError, 1)).toBe(5000); // Base delay
        expect(getRetryDelay(rateLimitError, 2)).toBe(10000); // 2x
        expect(getRetryDelay(rateLimitError, 3)).toBe(20000); // 4x
        expect(getRetryDelay(rateLimitError, 4)).toBe(40000); // 8x (max)
        expect(getRetryDelay(rateLimitError, 5)).toBe(40000); // Still 8x (max)
      });

      it('should use default delay for unknown error codes', () => {
        const unknownError = {
          errorCode: 'UNKNOWN_ERROR',
        } as EnhancedApiError;

        expect(getRetryDelay(unknownError, 1)).toBe(1000); // Default delay
      });

      it('should calculate exponential backoff for timeout errors', () => {
        const timeoutError = {
          errorCode: 'REQUEST_TIMEOUT',
        } as EnhancedApiError;

        expect(getRetryDelay(timeoutError, 1)).toBe(1000); // Base delay
        expect(getRetryDelay(timeoutError, 2)).toBe(2000); // 2x
        expect(getRetryDelay(timeoutError, 3)).toBe(4000); // 4x
      });
    });
  });
});