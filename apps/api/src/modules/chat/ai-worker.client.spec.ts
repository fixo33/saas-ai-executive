import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ServiceUnavailableException } from '@nestjs/common';
import { AIWorkerClient, StreamGenerateRequest } from './ai-worker.client';

// Mock fetch globally
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Mock AbortSignal.timeout
Object.defineProperty(AbortSignal, 'timeout', {
  value: jest.fn(() => ({
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    aborted: false,
  })),
  writable: true,
});

describe('AIWorkerClient', () => {
  let client: AIWorkerClient;
  let configService: ConfigService;

  const mockConfig = {
    AI_WORKER_URL: 'http://localhost:8001',
  };

  const mockRequest: StreamGenerateRequest = {
    query_text: 'Test query',
    tenant_id: 'tenant-123',
    language: 'es',
    session_id: 'session-456',
    stream: true,
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AIWorkerClient,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(
              (key: string) => mockConfig[key as keyof typeof mockConfig],
            ),
          },
        },
      ],
    }).compile();

    client = module.get<AIWorkerClient>(AIWorkerClient);
    configService = module.get<ConfigService>(ConfigService);
  });

  describe('retry logic', () => {
    it('should succeed on first attempt', async () => {
      const mockResponse = createMockStreamResponse([
        'data: {"type": "test"}',
        'data: [DONE]',
      ]);
      mockFetch.mockResolvedValueOnce(mockResponse);

      const events = [];
      for await (const event of client.streamGenerate(
        mockRequest,
        'test-correlation-id',
      )) {
        events.push(event);
      }

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(events).toEqual([{ type: 'test' }, { type: 'done' }]);
    });

    it('should retry on connection errors and succeed', async () => {
      // First attempt fails with connection error
      const connectionError = new Error('ECONNREFUSED');
      mockFetch.mockRejectedValueOnce(connectionError);

      // Second attempt succeeds
      const mockResponse = createMockStreamResponse([
        'data: {"type": "success"}',
        'data: [DONE]',
      ]);
      mockFetch.mockResolvedValueOnce(mockResponse);

      const events = [];
      const startTime = Date.now();

      for await (const event of client.streamGenerate(
        mockRequest,
        'test-correlation-id',
      )) {
        events.push(event);
      }

      const endTime = Date.now();
      const elapsedTime = endTime - startTime;

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(events).toEqual([{ type: 'success' }, { type: 'done' }]);

      // Should have waited approximately 1 second (first retry delay)
      expect(elapsedTime).toBeGreaterThan(900);
      expect(elapsedTime).toBeLessThan(1200);
    });

    it('should retry on 503 Service Unavailable and succeed', async () => {
      // First attempt fails with 503
      const errorResponse = {
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        text: jest.fn().mockResolvedValue('Service Unavailable'),
      };
      mockFetch.mockResolvedValueOnce(errorResponse);

      // Second attempt succeeds
      const mockResponse = createMockStreamResponse([
        'data: {"type": "success"}',
        'data: [DONE]',
      ]);
      mockFetch.mockResolvedValueOnce(mockResponse);

      const events = [];
      for await (const event of client.streamGenerate(
        mockRequest,
        'test-correlation-id',
      )) {
        events.push(event);
      }

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(events).toEqual([{ type: 'success' }, { type: 'done' }]);
    });

    it('should retry on timeout errors and succeed', async () => {
      // First attempt fails with timeout
      const timeoutError = new Error('Request timeout');
      timeoutError.name = 'AbortError';
      mockFetch.mockRejectedValueOnce(timeoutError);

      // Second attempt succeeds
      const mockResponse = createMockStreamResponse([
        'data: {"type": "success"}',
        'data: [DONE]',
      ]);
      mockFetch.mockResolvedValueOnce(mockResponse);

      const events = [];
      for await (const event of client.streamGenerate(
        mockRequest,
        'test-correlation-id',
      )) {
        events.push(event);
      }

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(events).toEqual([{ type: 'success' }, { type: 'done' }]);
    });

    it('should retry with exponential backoff', async () => {
      // First two attempts fail
      const connectionError = new Error('ECONNREFUSED');
      mockFetch.mockRejectedValueOnce(connectionError);
      mockFetch.mockRejectedValueOnce(connectionError);

      // Third attempt succeeds
      const mockResponse = createMockStreamResponse([
        'data: {"type": "success"}',
        'data: [DONE]',
      ]);
      mockFetch.mockResolvedValueOnce(mockResponse);

      const events = [];
      const startTime = Date.now();

      for await (const event of client.streamGenerate(
        mockRequest,
        'test-correlation-id',
      )) {
        events.push(event);
      }

      const endTime = Date.now();
      const elapsedTime = endTime - startTime;

      expect(mockFetch).toHaveBeenCalledTimes(3);
      expect(events).toEqual([{ type: 'success' }, { type: 'done' }]);

      // Should have waited approximately 1s + 2s = 3s total
      expect(elapsedTime).toBeGreaterThan(2900);
      expect(elapsedTime).toBeLessThan(3500);
    });

    it('should exhaust all retries and throw ServiceUnavailableException', async () => {
      // All attempts fail with connection errors
      const connectionError = new Error('ECONNREFUSED');
      mockFetch.mockRejectedValue(connectionError);

      await expect(
        client.streamGenerate(mockRequest, 'test-correlation-id'),
      ).rejects.toThrow(ServiceUnavailableException);

      // Should have attempted 4 times (1 initial + 3 retries)
      expect(mockFetch).toHaveBeenCalledTimes(4);
    });

    it('should not retry on non-retryable errors', async () => {
      // First attempt fails with 400 Bad Request (non-retryable)
      const errorResponse = {
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        text: jest.fn().mockResolvedValue('Bad Request'),
      };
      mockFetch.mockResolvedValueOnce(errorResponse);

      await expect(
        client.streamGenerate(mockRequest, 'test-correlation-id'),
      ).rejects.toThrow('AI worker request failed: 400 Bad Request');

      // Should have attempted only once
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should not retry on 401 Unauthorized', async () => {
      const errorResponse = {
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        text: jest.fn().mockResolvedValue('Unauthorized'),
      };
      mockFetch.mockResolvedValueOnce(errorResponse);

      await expect(
        client.streamGenerate(mockRequest, 'test-correlation-id'),
      ).rejects.toThrow('AI worker request failed: 401 Unauthorized');

      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should handle mixed retry and non-retryable errors', async () => {
      // First attempt fails with 503 (retryable)
      const serviceUnavailableResponse = {
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
        text: jest.fn().mockResolvedValue('Service Unavailable'),
      };
      mockFetch.mockResolvedValueOnce(serviceUnavailableResponse);

      // Second attempt fails with 400 (non-retryable)
      const badRequestResponse = {
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        text: jest.fn().mockResolvedValue('Bad Request'),
      };
      mockFetch.mockResolvedValueOnce(badRequestResponse);

      await expect(
        client.streamGenerate(mockRequest, 'test-correlation-id'),
      ).rejects.toThrow('AI worker request failed: 400 Bad Request');

      // Should have attempted twice (retry on 503, then fail on 400)
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should include correlation ID in retry attempts', async () => {
      const connectionError = new Error('ECONNREFUSED');
      mockFetch.mockRejectedValue(connectionError);

      try {
        await client.streamGenerate(mockRequest, 'test-correlation-id');
      } catch (error) {
        // Expected to throw
      }

      // All retry attempts should include correlation ID
      expect(mockFetch).toHaveBeenCalledTimes(4);
      mockFetch.mock.calls.forEach((call) => {
        const [, options] = call;
        expect(options.headers['X-Correlation-ID']).toBe('test-correlation-id');
      });
    });
  });

  describe('stream processing', () => {
    it('should process multiple SSE events correctly', async () => {
      const mockResponse = createMockStreamResponse([
        'data: {"type": "delta", "delta": "Hello"}',
        'data: {"type": "delta", "delta": " world"}',
        'data: {"type": "citation", "document_id": "doc123"}',
        'data: [DONE]',
      ]);
      mockFetch.mockResolvedValueOnce(mockResponse);

      const events = [];
      for await (const event of client.streamGenerate(mockRequest)) {
        events.push(event);
      }

      expect(events).toEqual([
        { type: 'delta', delta: 'Hello' },
        { type: 'delta', delta: ' world' },
        { type: 'citation', document_id: 'doc123' },
        { type: 'done' },
      ]);
    });

    it('should handle malformed SSE events gracefully', async () => {
      const mockResponse = createMockStreamResponse([
        'data: {"type": "delta", "delta": "Hello"}',
        'data: invalid json',
        'data: {"type": "delta", "delta": " world"}',
        'data: [DONE]',
      ]);
      mockFetch.mockResolvedValueOnce(mockResponse);

      const events = [];
      for await (const event of client.streamGenerate(mockRequest)) {
        events.push(event);
      }

      // Should skip invalid JSON and continue processing
      expect(events).toEqual([
        { type: 'delta', delta: 'Hello' },
        { type: 'delta', delta: ' world' },
        { type: 'done' },
      ]);
    });

    it('should handle empty response body error', async () => {
      const mockResponse = {
        ok: true,
        body: null,
      };
      mockFetch.mockResolvedValueOnce(mockResponse);

      await expect(client.streamGenerate(mockRequest)).rejects.toThrow(
        'No response body from AI worker',
      );
    });
  });

  describe('health check', () => {
    it('should return healthy status when AI worker responds correctly', async () => {
      const mockHealthResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({ status: 'healthy' }),
      };
      mockFetch.mockResolvedValueOnce(mockHealthResponse);

      const result = await client.healthCheck();

      expect(result).toEqual({ status: 'healthy' });
      expect(mockFetch).toHaveBeenCalledWith(
        'http://localhost:8001/ai/health',
        expect.objectContaining({
          method: 'GET',
          signal: expect.any(Object),
        }),
      );
    });

    it('should return unhealthy status when AI worker returns error', async () => {
      const mockHealthResponse = {
        ok: false,
        status: 503,
        statusText: 'Service Unavailable',
      };
      mockFetch.mockResolvedValueOnce(mockHealthResponse);

      const result = await client.healthCheck();

      expect(result).toEqual({
        status: 'unhealthy',
        error: 'HTTP 503: Service Unavailable',
      });
    });

    it('should return unhealthy status when connection fails', async () => {
      const connectionError = new Error('ECONNREFUSED');
      mockFetch.mockRejectedValueOnce(connectionError);

      const result = await client.healthCheck();

      expect(result).toEqual({
        status: 'unhealthy',
        error: 'ECONNREFUSED',
      });
    });

    it('should timeout health check after 5 seconds', async () => {
      // Mock setTimeout to track timeout
      const mockSetTimeout = jest.fn();
      const originalSetTimeout = global.setTimeout;
      global.setTimeout = mockSetTimeout;

      const mockHealthResponse = {
        ok: true,
        json: jest.fn().mockResolvedValue({ status: 'healthy' }),
      };
      mockFetch.mockResolvedValueOnce(mockHealthResponse);

      await client.healthCheck();

      expect(mockSetTimeout).toHaveBeenCalledWith(expect.any(Function), 5000);

      global.setTimeout = originalSetTimeout;
    });
  });
});

// Helper function to create mock streaming responses
function createMockStreamResponse(dataLines: string[]) {
  const streamData = dataLines.join('\n\n');
  const encoder = new TextEncoder();

  return {
    ok: true,
    body: {
      getReader: () => {
        let index = 0;
        return {
          read: async () => {
            if (index >= streamData.length) {
              return { done: true, value: undefined };
            }

            const chunk = streamData.slice(index, index + 10);
            index += 10;

            return {
              done: false,
              value: encoder.encode(chunk),
            };
          },
          releaseLock: jest.fn(),
        };
      },
    },
  };
}
