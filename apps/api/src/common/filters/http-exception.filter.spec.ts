import { Test, TestingModule } from '@nestjs/testing';
import { HttpExceptionFilter } from './http-exception.filter';
import { ConfigService } from '@nestjs/config';
import { ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';

describe('HttpExceptionFilter', () => {
  let filter: HttpExceptionFilter;
  let configService: ConfigService;

  const mockResponse = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    setHeader: jest.fn().mockReturnThis(),
  } as unknown as Response;

  const mockRequest = {
    url: '/test',
    method: 'GET',
    ip: '127.0.0.1',
    get: jest.fn(),
    correlationId: 'test-correlation-id',
    tenantId: 'test-tenant-id',
  } as unknown as Request;

  const mockArgumentsHost = {
    switchToHttp: jest.fn().mockReturnValue({
      getResponse: () => mockResponse,
      getRequest: () => mockRequest,
    }),
  } as unknown as ArgumentsHost;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HttpExceptionFilter,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(),
          },
        },
      ],
    }).compile();

    filter = module.get<HttpExceptionFilter>(HttpExceptionFilter);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(filter).toBeDefined();
  });

  describe('correlation ID handling', () => {
    it('should include correlation ID in error response when available', () => {
      const exception = new Error('Test error');
      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            request_id: 'test-correlation-id',
          }),
        }),
      );
    });

    it('should use "unknown" when correlation ID is not available', () => {
      const requestWithoutCorrelationId = {
        ...mockRequest,
        correlationId: undefined,
      };

      const hostWithoutCorrelationId = {
        switchToHttp: jest.fn().mockReturnValue({
          getResponse: () => mockResponse,
          getRequest: () => requestWithoutCorrelationId,
        }),
      } as unknown as ArgumentsHost;

      const exception = new Error('Test error');
      filter.catch(exception, hostWithoutCorrelationId);

      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            request_id: 'unknown',
          }),
        }),
      );
    });

    it('should handle tenant ID in error response', () => {
      const exception = new Error('Test error');
      filter.catch(exception, mockArgumentsHost);

      // Verify that tenant ID is used in logging (through the error response structure)
      expect(mockResponse.json).toHaveBeenCalled();
    });
  });

  describe('HTTP exception handling', () => {
    it('should handle validation errors correctly', () => {
      const exception = new HttpException(
        { message: 'Validation failed' },
        HttpStatus.BAD_REQUEST,
      );

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message:
              'Invalid input provided. Please check your data and try again.',
            request_id: 'test-correlation-id',
          }),
        }),
      );
    });

    it('should handle unauthorized errors correctly', () => {
      const exception = new HttpException(
        { message: 'Unauthorized' },
        HttpStatus.UNAUTHORIZED,
      );

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'UNAUTHORIZED',
            message: 'Authentication required. Please log in.',
          }),
        }),
      );
    });

    it('should handle rate limit errors correctly', () => {
      const exception = new HttpException(
        { message: 'Too many requests' },
        HttpStatus.TOO_MANY_REQUESTS,
      );

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(429);
      expect(mockResponse.setHeader).toHaveBeenCalledWith('Retry-After', '60');
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests. Please wait a moment and try again.',
          }),
        }),
      );
    });

    it('should handle worker unavailability errors correctly', () => {
      const exception = new HttpException(
        { message: 'Worker service unavailable' },
        HttpStatus.SERVICE_UNAVAILABLE,
      );

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(503);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'WORKER_UNAVAILABLE',
            message:
              'Document processing service unavailable. Please try again later.',
          }),
        }),
      );
    });

    it('should handle OpenAI rate limit errors correctly', () => {
      const exception = new HttpException(
        { message: 'OpenAI rate limit exceeded' },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'OPENAI_RATE_LIMIT',
            message:
              'AI service temporarily unavailable. Please try again in a moment.',
          }),
        }),
      );
    });

    it('should handle timeout errors correctly', () => {
      const exception = new HttpException(
        { message: 'Request timeout occurred' },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'SERVICE_TIMEOUT',
            message: 'Service request timed out. Please try again.',
          }),
        }),
      );
    });

    it('should handle generic internal server errors', () => {
      const exception = new HttpException(
        { message: 'Internal server error' },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'An unexpected error occurred. Please try again.',
          }),
        }),
      );
    });

    it('should include timestamp in error response', () => {
      const exception = new Error('Test error');
      const beforeCatch = new Date();

      filter.catch(exception, mockArgumentsHost);

      const afterCatch = new Date();
      const responseCall = mockResponse.json.mock.calls[0][0];
      const responseTimestamp = new Date(responseCall.error.timestamp);

      expect(responseTimestamp.getTime()).toBeGreaterThanOrEqual(
        beforeCatch.getTime(),
      );
      expect(responseTimestamp.getTime()).toBeLessThanOrEqual(
        afterCatch.getTime(),
      );
    });

    it('should include stack trace in non-production environment', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      const exception = new Error('Test error with stack');
      filter.catch(exception, mockArgumentsHost);

      const responseCall = mockResponse.json.mock.calls[0][0];
      expect(responseCall.error.stack).toBeDefined();
      expect(responseCall.error.stack).toBe(exception.stack);

      process.env.NODE_ENV = originalEnv;
    });

    it('should not include stack trace in production environment', () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      const exception = new Error('Test error with stack');
      filter.catch(exception, mockArgumentsHost);

      const responseCall = mockResponse.json.mock.calls[0][0];
      expect(responseCall.error.stack).toBeUndefined();

      process.env.NODE_ENV = originalEnv;
    });

    it('should handle exception with details', () => {
      const exception = new HttpException(
        {
          message: 'Validation failed',
          details: { field: 'email', issue: 'Invalid format' },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(422);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'UNPROCESSABLE_ENTITY',
            message: 'Unable to process the provided data.',
            details: { field: 'email', issue: 'Invalid format' },
          }),
        }),
      );
    });

    it('should preserve "Invalid credentials" message for unauthorized errors', () => {
      const exception = new HttpException(
        { message: 'Invalid credentials' },
        HttpStatus.UNAUTHORIZED,
      );

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'UNAUTHORIZED',
            message: 'Invalid credentials', // Should preserve original message
          }),
        }),
      );
    });

    it('should use fallback message for other unauthorized errors', () => {
      const exception = new HttpException(
        { message: 'Token expired' },
        HttpStatus.UNAUTHORIZED,
      );

      filter.catch(exception, mockArgumentsHost);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'UNAUTHORIZED',
            message: 'Authentication required. Please log in.', // Should use fallback
          }),
        }),
      );
    });
  });
});
