import { EnhancedApiError, apiClient } from '@/lib/api/api-client';

// Mock fetch
global.fetch = jest.fn();

const mockFetch = global.fetch as jest.MockedFunction<typeof fetch>;

describe('API Client Error Handling', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('successful responses', () => {
    it('should return data for successful response', async () => {
      const mockData = { id: 1, name: 'Test' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
        headers: new Headers({
          'x-correlation-id': 'test-correlation-id',
        }),
        status: 200,
      } as Response);

      const result = await apiClient('/test');

      expect(result).toEqual(mockData);
      expect(mockFetch).toHaveBeenCalledWith('/test', expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      }));
    });

    it('should include correlation ID from response', async () => {
      const mockData = { id: 1, name: 'Test' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
        headers: new Headers({
          'x-correlation-id': 'response-correlation-id',
        }),
        status: 200,
      } as Response);

      const result = await apiClient('/test');

      expect(result).toEqual(mockData);
    });

    it('should propagate correlation ID from request to response', async () => {
      const mockData = { id: 1, name: 'Test' };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
        headers: new Headers(),
        status: 200,
      } as Response);

      await apiClient('/test', {
        headers: { 'X-Correlation-ID': 'request-correlation-id' },
      });

      expect(mockFetch).toHaveBeenCalledWith('/test', expect.objectContaining({
        headers: expect.objectContaining({
          'X-Correlation-ID': 'request-correlation-id',
        }),
      }));
    });
  });

  describe('error responses', () => {
    it('should throw EnhancedApiError for 400 Bad Request', async () => {
      const errorResponse = {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input provided',
          request_id: 'test-correlation-id',
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => errorResponse,
        headers: new Headers({
          'x-correlation-id': 'test-correlation-id',
        }),
      } as Response);

      await expect(apiClient('/test')).rejects.toThrow(EnhancedApiError);

      try {
        await apiClient('/test');
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.statusCode).toBe(400);
        expect(enhancedError.errorCode).toBe('VALIDATION_ERROR');
        expect(enhancedError.correlationId).toBe('test-correlation-id');
        expect(enhancedError.userMessage).toBe('Invalid input provided');
      }
    });

    it('should throw EnhancedApiError for 401 Unauthorized', async () => {
      const errorResponse = {
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
          request_id: 'auth-correlation-id',
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => errorResponse,
        headers: new Headers({
          'x-correlation-id': 'auth-correlation-id',
        }),
      } as Response);

      await expect(apiClient('/test')).rejects.toThrow(EnhancedApiError);

      try {
        await apiClient('/test');
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.statusCode).toBe(401);
        expect(enhancedError.errorCode).toBe('UNAUTHORIZED');
        expect(enhancedError.userMessage).toBe('Authentication required');
      }
    });

    it('should throw EnhancedApiError for 403 Forbidden', async () => {
      const errorResponse = {
        error: {
          code: 'FORBIDDEN',
          message: 'You do not have permission',
          request_id: 'forbidden-correlation-id',
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 403,
        json: async () => errorResponse,
        headers: new Headers({
          'x-correlation-id': 'forbidden-correlation-id',
        }),
      } as Response);

      await expect(apiClient('/test')).rejects.toThrow(EnhancedApiError);

      try {
        await apiClient('/test');
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.statusCode).toBe(403);
        expect(enhancedError.errorCode).toBe('FORBIDDEN');
        expect(enhancedError.userMessage).toBe('You do not have permission');
      }
    });

    it('should throw EnhancedApiError for 429 Rate Limited', async () => {
      const errorResponse = {
        error: {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests',
          request_id: 'rate-limit-correlation-id',
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: async () => errorResponse,
        headers: new Headers({
          'x-correlation-id': 'rate-limit-correlation-id',
        }),
      } as Response);

      await expect(apiClient('/test')).rejects.toThrow(EnhancedApiError);

      try {
        await apiClient('/test');
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.statusCode).toBe(429);
        expect(enhancedError.errorCode).toBe('RATE_LIMIT_EXCEEDED');
        expect(enhancedError.userMessage).toBe('Too many requests. Please wait a moment and try again.');
      }
    });

    it('should throw EnhancedApiError for 503 Worker Unavailable', async () => {
      const errorResponse = {
        error: {
          code: 'WORKER_UNAVAILABLE',
          message: 'Document processing service unavailable',
          request_id: 'worker-correlation-id',
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: async () => errorResponse,
        headers: new Headers({
          'x-correlation-id': 'worker-correlation-id',
        }),
      } as Response);

      await expect(apiClient('/test')).rejects.toThrow(EnhancedApiError);

      try {
        await apiClient('/test');
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.statusCode).toBe(503);
        expect(enhancedError.errorCode).toBe('WORKER_UNAVAILABLE');
        expect(enhancedError.userMessage).toBe('Document processing service unavailable. Please try again later.');
      }
    });

    it('should throw EnhancedApiError for 500 Internal Server Error', async () => {
      const errorResponse = {
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Internal server error',
          request_id: 'server-error-correlation-id',
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => errorResponse,
        headers: new Headers({
          'x-correlation-id': 'server-error-correlation-id',
        }),
      } as Response);

      await expect(apiClient('/test')).rejects.toThrow(EnhancedApiError);

      try {
        await apiClient('/test');
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.statusCode).toBe(500);
        expect(enhancedError.errorCode).toBe('INTERNAL_SERVER_ERROR');
        expect(enhancedError.userMessage).toBe('An unexpected error occurred. Please try again.');
      }
    });

    it('should handle errors with details', async () => {
      const errorResponse = {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Validation failed',
          request_id: 'validation-correlation-id',
          details: {
            field: 'email',
            issue: 'Invalid format',
          },
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => errorResponse,
        headers: new Headers({
          'x-correlation-id': 'validation-correlation-id',
        }),
      } as Response);

      try {
        await apiClient('/test');
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.details).toEqual({
          field: 'email',
          issue: 'Invalid format',
        });
      }
    });

    it('should generate correlation ID when not provided', async () => {
      const errorResponse = {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input',
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => errorResponse,
        headers: new Headers(),
        statusText: 'Bad Request',
      } as Response);

      try {
        await apiClient('/test');
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.correlationId).toBeDefined();
        expect(enhancedError.correlationId).toMatch(/^[a-f0-9-]{36}$/); // UUID format
      }
    });

    it('should handle malformed error response gracefully', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({ invalid: 'response' }),
        headers: new Headers({
          'x-correlation-id': 'malformed-correlation-id',
        }),
      } as Response);

      await expect(apiClient('/test')).rejects.toThrow(EnhancedApiError);

      try {
        await apiClient('/test');
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.statusCode).toBe(500);
        expect(enhancedError.errorCode).toBe('INTERNAL_SERVER_ERROR');
        expect(enhancedError.userMessage).toBe('An unexpected error occurred. Please try again.');
      }
    });

    it('should handle JSON parsing errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error('Invalid JSON');
        },
        headers: new Headers({
          'x-correlation-id': 'json-error-correlation-id',
        }),
      } as Response);

      await expect(apiClient('/test')).rejects.toThrow(EnhancedApiError);

      try {
        await apiClient('/test');
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.statusCode).toBe(500);
        expect(enhancedError.errorCode).toBe('INTERNAL_SERVER_ERROR');
        expect(enhancedError.userMessage).toBe('An unexpected error occurred. Please try again.');
      }
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network Error'));

      await expect(apiClient('/test')).rejects.toThrow(EnhancedApiError);

      try {
        await apiClient('/test');
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.statusCode).toBe(0);
        expect(enhancedError.errorCode).toBe('NETWORK_ERROR');
        expect(enhancedError.userMessage).toBe('Network error occurred. Please check your connection.');
        expect(enhancedError.correlationId).toBeDefined();
      }
    });

    it('should handle timeout errors', async () => {
      const timeoutError = new Error('Request timeout');
      timeoutError.name = 'AbortError';
      mockFetch.mockRejectedValueOnce(timeoutError);

      await expect(apiClient('/test')).rejects.toThrow(EnhancedApiError);

      try {
        await apiClient('/test');
      } catch (error) {
        const enhancedError = error as EnhancedApiError;
        expect(enhancedError.statusCode).toBe(408);
        expect(enhancedError.errorCode).toBe('REQUEST_TIMEOUT');
        expect(enhancedError.userMessage).toBe('Request timed out. Please try again.');
      }
    });
  });

  describe('request options', () => {
    it('should include authentication token when provided', async () => {
      const mockData = { id: 1 };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
        headers: new Headers(),
        status: 200,
      } as Response);

      // Mock localStorage
      const localStorageMock = {
        getItem: jest.fn(() => 'test-token'),
      };
      Object.defineProperty(window, 'localStorage', {
        value: localStorageMock,
        writable: true,
      });

      await apiClient('/test');

      expect(mockFetch).toHaveBeenCalledWith('/test', expect.objectContaining({
        headers: expect.objectContaining({
          'Authorization': 'Bearer test-token',
        }),
      }));
    });

    it('should not include authorization header when no token', async () => {
      const mockData = { id: 1 };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
        headers: new Headers(),
        status: 200,
      } as Response);

      // Mock empty localStorage
      const localStorageMock = {
        getItem: jest.fn(() => null),
      };
      Object.defineProperty(window, 'localStorage', {
        value: localStorageMock,
        writable: true,
      });

      await apiClient('/test');

      expect(mockFetch).toHaveBeenCalledWith('/test', expect.objectContaining({
        headers: expect.not.objectContaining({
          'Authorization': expect.any(String),
        }),
      }));
    });

    it('should merge custom headers with default headers', async () => {
      const mockData = { id: 1 };
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
        headers: new Headers(),
        status: 200,
      } as Response);

      await apiClient('/test', {
        headers: {
          'X-Custom-Header': 'custom-value',
          'Content-Type': 'text/plain',
        },
      });

      expect(mockFetch).toHaveBeenCalledWith('/test', expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'text/plain', // Should override default
          'X-Custom-Header': 'custom-value',
        }),
      }));
    });

    it('should handle POST requests with body', async () => {
      const mockData = { success: true };
      const requestBody = { name: 'Test Item' };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockData,
        headers: new Headers(),
        status: 201,
      } as Response);

      await apiClient('/test', {
        method: 'POST',
        body: JSON.stringify(requestBody),
      });

      expect(mockFetch).toHaveBeenCalledWith('/test', expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(requestBody),
      }));
    });
  });

  describe('EnhancedApiError', () => {
    it('should create EnhancedApiError with correct properties', () => {
      const error = new EnhancedApiError(
        'Test error message',
        400,
        'VALIDATION_ERROR',
        'test-correlation-id',
        'User-friendly message',
        { field: 'email', issue: 'invalid' }
      );

      expect(error.message).toBe('Test error message');
      expect(error.statusCode).toBe(400);
      expect(error.errorCode).toBe('VALIDATION_ERROR');
      expect(error.correlationId).toBe('test-correlation-id');
      expect(error.userMessage).toBe('User-friendly message');
      expect(error.details).toEqual({ field: 'email', issue: 'invalid' });
      expect(error.name).toBe('EnhancedApiError');
    });

    it('should work with instanceof check', () => {
      const error = new EnhancedApiError('Test', 500, 'SERVER_ERROR', 'corr-id');

      expect(error instanceof EnhancedApiError).toBe(true);
      expect(error instanceof Error).toBe(true);
    });

    it('should serialize to JSON correctly', () => {
      const error = new EnhancedApiError(
        'Test error',
        500,
        'SERVER_ERROR',
        'test-correlation-id',
        'User message'
      );

      const serialized = JSON.stringify(error);
      const parsed = JSON.parse(serialized);

      expect(parsed.message).toBe('Test error');
      expect(parsed.statusCode).toBe(500);
      expect(parsed.errorCode).toBe('SERVER_ERROR');
      expect(parsed.correlationId).toBe('test-correlation-id');
      expect(parsed.userMessage).toBe('User message');
    });
  });
});