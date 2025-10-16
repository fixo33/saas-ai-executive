import { Test, TestingModule } from '@nestjs/testing';
import { HttpModule } from '@nestjs/axios';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { AiWorkerClient, ProcessDocumentResponse } from './ai-worker.client';
import { AxiosError } from 'axios';
import { of, throwError } from 'rxjs';

describe('AiWorkerClient', () => {
  let client: AiWorkerClient;
  let httpService: any;
  let configService: ConfigService;

  const mockDocumentId = '123e4567-e89b-12d3-a456-426614174000';
  const mockFilePath = '/uploads/tenant/document.pdf';
  const mockFileType = 'pdf';
  const mockJobId = 'job-123';

  const mockSuccessResponse: ProcessDocumentResponse = {
    status: 'processing',
    jobId: mockJobId,
  };

  beforeEach(async () => {
    const mockHttpService = {
      post: jest.fn(),
    };

    const mockConfigService = {
      get: jest.fn().mockReturnValue('http://localhost:8000'),
    };

    const module: TestingModule = await Test.createTestingModule({
      imports: [HttpModule],
      providers: [
        AiWorkerClient,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    })
      .overrideProvider(HttpService)
      .useValue(mockHttpService)
      .compile();

    client = module.get<AiWorkerClient>(AiWorkerClient);
    httpService = module.get(HttpService);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(client).toBeDefined();
  });

  describe('processDocument', () => {
    it('should successfully initiate document processing', async () => {
      httpService.post.mockReturnValue(of({ data: mockSuccessResponse }));

      const result = await client.processDocument(
        mockDocumentId,
        mockFilePath,
        mockFileType,
      );

      expect(result).toEqual(mockSuccessResponse);
      expect(httpService.post).toHaveBeenCalledWith(
        'http://localhost:8000/ai/process-document',
        {
          documentId: mockDocumentId,
          filePath: mockFilePath,
          fileType: mockFileType,
        },
        {
          timeout: 30000,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      );
    });

    it('should handle AI Worker connection refused error', async () => {
      const connectionError = new AxiosError('Connection refused');
      connectionError.code = 'ECONNREFUSED';

      httpService.post.mockReturnValue(throwError(() => connectionError));

      await expect(
        client.processDocument(mockDocumentId, mockFilePath, mockFileType),
      ).rejects.toThrow(
        'AI Worker service is unavailable. Please try again later.',
      );
    });

    it('should handle AI Worker timeout error', async () => {
      const timeoutError = new AxiosError('Request timeout');
      timeoutError.code = 'ECONNABORTED';
      timeoutError.message = 'timeout of 30000ms exceeded';

      httpService.post.mockReturnValue(throwError(() => timeoutError));

      await expect(
        client.processDocument(mockDocumentId, mockFilePath, mockFileType),
      ).rejects.toThrow(
        'AI Worker service request timed out. Please try again later.',
      );
    });

    it('should handle AI Worker 400 Bad Request error', async () => {
      const badRequestError = new AxiosError('Bad Request');
      badRequestError.response = {
        status: 400,
        data: { message: 'Invalid document format' },
      };

      httpService.post.mockReturnValue(throwError(() => badRequestError));

      await expect(
        client.processDocument(mockDocumentId, mockFilePath, mockFileType),
      ).rejects.toThrow('AI Worker error: Invalid document format');
    });

    it('should handle AI Worker 500 Internal Server Error', async () => {
      const serverError = new AxiosError('Internal Server Error');
      serverError.response = {
        status: 500,
        data: { message: 'Processing service unavailable' },
      };

      httpService.post.mockReturnValue(throwError(() => serverError));

      await expect(
        client.processDocument(mockDocumentId, mockFilePath, mockFileType),
      ).rejects.toThrow(
        'AI Worker service error: Processing service unavailable',
      );
    });

    it('should handle unknown AI Worker response error', async () => {
      const unknownError = new AxiosError('Unknown Error');
      unknownError.response = {
        status: 500,
        data: {},
      };

      httpService.post.mockReturnValue(throwError(() => unknownError));

      await expect(
        client.processDocument(mockDocumentId, mockFilePath, mockFileType),
      ).rejects.toThrow(
        'AI Worker service error: Unknown error from AI Worker',
      );
    });

    it('should handle network error without response', async () => {
      const networkError = new AxiosError('Network Error');
      networkError.request = {};
      networkError.code = 'ENOTFOUND';

      httpService.post.mockReturnValue(throwError(() => networkError));

      await expect(
        client.processDocument(mockDocumentId, mockFilePath, mockFileType),
      ).rejects.toThrow(
        'Failed to initiate document processing due to an unexpected error.',
      );
    });

    it('should handle unexpected non-Axios error', async () => {
      const unexpectedError = new Error('Unexpected error');

      httpService.post.mockReturnValue(throwError(() => unexpectedError));

      await expect(
        client.processDocument(mockDocumentId, mockFilePath, mockFileType),
      ).rejects.toThrow(
        'Failed to initiate document processing due to an unexpected error.',
      );
    });

    it('should use custom AI_WORKER_URL from config', async () => {
      const customUrl = 'http://custom-ai-worker:9000';
      const customConfigService = {
        get: jest.fn().mockReturnValue(customUrl),
      };
      const customMockHttpService = {
        post: jest.fn(),
      };

      // Create a new client instance to pick up the new config value
      const customModule: TestingModule = await Test.createTestingModule({
        imports: [HttpModule],
        providers: [
          AiWorkerClient,
          {
            provide: ConfigService,
            useValue: customConfigService,
          },
        ],
      })
        .overrideProvider(HttpService)
        .useValue(customMockHttpService)
        .compile();

      const customClient = customModule.get<AiWorkerClient>(AiWorkerClient);

      customMockHttpService.post.mockReturnValue(
        of({ data: mockSuccessResponse }),
      );

      await customClient.processDocument(
        mockDocumentId,
        mockFilePath,
        mockFileType,
      );

      expect(customMockHttpService.post).toHaveBeenCalledWith(
        `${customUrl}/ai/process-document`,
        expect.any(Object),
        expect.any(Object),
      );
    });

    it('should use default AI_WORKER_URL when config is not provided', async () => {
      configService.get.mockReturnValue(undefined);

      httpService.post.mockReturnValue(of({ data: mockSuccessResponse }));

      await client.processDocument(mockDocumentId, mockFilePath, mockFileType);

      expect(httpService.post).toHaveBeenCalledWith(
        'http://localhost:8000/ai/process-document',
        expect.any(Object),
        expect.any(Object),
      );
    });
  });
});
