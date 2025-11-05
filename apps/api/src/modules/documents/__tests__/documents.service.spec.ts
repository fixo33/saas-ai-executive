import { Test, TestingModule } from '@nestjs/testing';
import { DocumentsService } from '../documents.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AiWorkerClient } from '../ai-worker.client';
import { UsageService } from '../../usage/usage.service';
import {
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';

// Mock the file system operations
jest.mock('fs', () => ({
  promises: {
    mkdir: jest.fn(),
    writeFile: jest.fn(),
    unlink: jest.fn(),
  },
}));

// Mock uuid
jest.mock('uuid', () => ({
  v4: jest.fn(() => 'test-uuid-123'),
}));

describe('DocumentsService', () => {
  let service: DocumentsService;
  let prismaService: PrismaService;
  let aiWorkerClient: AiWorkerClient;
  let usageService: UsageService;
  let module: TestingModule;

  const mockTenantId = 'test-tenant-id';
  const mockDocumentId = 'test-document-id';

  beforeEach(async () => {
    // Mock PrismaService
    const mockPrisma = {
      document: {
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      $transaction: jest.fn(),
      tenantUsage: {
        update: jest.fn(),
      },
    };

    // Mock AiWorkerClient
    const mockAiWorkerClient = {
      processDocument: jest.fn(),
    };

    // Mock UsageService
    const mockUsageService = {
      incrementDocumentCount: jest.fn(),
    };

    module = await Test.createTestingModule({
      providers: [
        DocumentsService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: AiWorkerClient,
          useValue: mockAiWorkerClient,
        },
        {
          provide: UsageService,
          useValue: mockUsageService,
        },
      ],
    }).compile();

    service = module.get<DocumentsService>(DocumentsService);
    prismaService = module.get<PrismaService>(PrismaService);
    aiWorkerClient = module.get<AiWorkerClient>(AiWorkerClient);
    usageService = module.get<UsageService>(UsageService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Document Processing Status Update Flow', () => {
    it('should update status from pending to processing when triggerProcessing is called', async () => {
      // Arrange
      const mockDocument = {
        id: mockDocumentId,
        tenantId: mockTenantId,
        filePath: '/uploads/test/document.pdf',
        fileType: 'pdf',
      };

      prismaService.document.findUnique = jest
        .fn()
        .mockResolvedValue(mockDocument);
      prismaService.document.update = jest.fn().mockResolvedValue({
        ...mockDocument,
        processingStatus: 'processing',
        updatedAt: new Date(),
      });

      aiWorkerClient.processDocument = jest.fn().mockResolvedValue({
        status: 'processing_started',
        jobId: 'test-job-id',
      });

      // Act
      await service.triggerProcessing(mockDocumentId);

      // Assert
      expect(prismaService.document.findUnique).toHaveBeenCalledWith({
        where: { id: mockDocumentId },
        select: {
          id: true,
          tenantId: true,
          filePath: true,
          fileType: true,
        },
      });

      // First update: pending -> processing
      expect(prismaService.document.update).toHaveBeenCalledWith({
        where: { id: mockDocumentId },
        data: {
          processingStatus: 'processing',
          errorMessage: null,
          updatedAt: expect.any(Date),
        },
      });

      expect(aiWorkerClient.processDocument).toHaveBeenCalledWith(
        mockDocumentId,
        mockTenantId,
        expect.stringContaining(mockDocument.filePath), // Should convert to absolute path
        'pdf',
        expect.stringContaining('doc_process_'), // correlationId
      );
    });

    it('should update status to completed when AI Worker processing succeeds', async () => {
      // Arrange
      const mockDocument = {
        id: mockDocumentId,
        tenantId: mockTenantId,
        filePath: '/uploads/test/document.pdf',
        fileType: 'pdf',
      };

      prismaService.document.findUnique = jest
        .fn()
        .mockResolvedValue(mockDocument);

      // Mock the first update (processing status)
      prismaService.document.update = jest
        .fn()
        .mockResolvedValueOnce({
          ...mockDocument,
          processingStatus: 'processing',
          updatedAt: new Date(),
        })
        // Mock the second update (completed status) - this is the critical test
        .mockResolvedValueOnce({
          ...mockDocument,
          processingStatus: 'completed',
          errorMessage: null,
          updatedAt: new Date(),
        });

      // Mock AI Worker success
      aiWorkerClient.processDocument = jest.fn().mockResolvedValue({
        status: 'completed',
        jobId: 'test-job-id',
      });

      // Act
      await service.triggerProcessing(mockDocumentId);

      // Wait for async processing to complete
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Assert - Two updates should have occurred
      expect(prismaService.document.update).toHaveBeenCalledTimes(2);

      // First update: pending -> processing
      expect(prismaService.document.update).toHaveBeenNthCalledWith(1, {
        where: { id: mockDocumentId },
        data: {
          processingStatus: 'processing',
          errorMessage: null,
          updatedAt: expect.any(Date),
        },
      });

      // Second update: processing -> completed (the critical fix)
      expect(prismaService.document.update).toHaveBeenNthCalledWith(2, {
        where: { id: mockDocumentId },
        data: {
          processingStatus: 'completed',
          errorMessage: null,
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should update status to failed when AI Worker processing fails', async () => {
      // Arrange
      const mockDocument = {
        id: mockDocumentId,
        tenantId: mockTenantId,
        filePath: '/uploads/test/document.pdf',
        fileType: 'pdf',
      };

      const mockError = new Error('AI Worker processing failed');

      prismaService.document.findUnique = jest
        .fn()
        .mockResolvedValue(mockDocument);

      // Mock the first update (processing status)
      prismaService.document.update = jest
        .fn()
        .mockResolvedValueOnce({
          ...mockDocument,
          processingStatus: 'processing',
          updatedAt: new Date(),
        })
        // Mock the second update (failed status)
        .mockResolvedValueOnce({
          ...mockDocument,
          processingStatus: 'failed',
          errorMessage: 'AI Worker processing failed',
          updatedAt: new Date(),
        });

      // Mock AI Worker failure
      aiWorkerClient.processDocument = jest.fn().mockRejectedValue(mockError);

      // Act
      await service.triggerProcessing(mockDocumentId);

      // Wait for async processing to complete
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Assert - Two updates should have occurred
      expect(prismaService.document.update).toHaveBeenCalledTimes(2);

      // First update: pending -> processing
      expect(prismaService.document.update).toHaveBeenNthCalledWith(1, {
        where: { id: mockDocumentId },
        data: {
          processingStatus: 'processing',
          errorMessage: null,
          updatedAt: expect.any(Date),
        },
      });

      // Second update: processing -> failed
      expect(prismaService.document.update).toHaveBeenNthCalledWith(2, {
        where: { id: mockDocumentId },
        data: {
          processingStatus: 'failed',
          errorMessage: 'AI Worker processing failed',
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should handle document not found gracefully', async () => {
      // Arrange
      prismaService.document.findUnique = jest.fn().mockResolvedValue(null);

      // Act & Assert
      await expect(service.triggerProcessing(mockDocumentId)).rejects.toThrow(
        NotFoundException,
      );

      expect(prismaService.document.update).not.toHaveBeenCalled();
      expect(aiWorkerClient.processDocument).not.toHaveBeenCalled();
    });

    it('should handle database update failures gracefully', async () => {
      // Arrange
      const mockDocument = {
        id: mockDocumentId,
        tenantId: mockTenantId,
        filePath: '/uploads/test/document.pdf',
        fileType: 'pdf',
      };

      prismaService.document.findUnique = jest
        .fn()
        .mockResolvedValue(mockDocument);

      // Mock database update failure
      prismaService.document.update = jest
        .fn()
        .mockRejectedValue(new Error('Database connection failed'));

      // Act & Assert
      await expect(service.triggerProcessing(mockDocumentId)).rejects.toThrow(
        Error,
      );

      expect(aiWorkerClient.processDocument).not.toHaveBeenCalled();
    });
  });

  describe('Document Upload Status Flow', () => {
    it('should create document with pending status initially', async () => {
      // Arrange
      const mockFile = {
        originalname: 'test.pdf',
        mimetype: 'application/pdf',
        size: 1024 * 1024, // 1MB
        buffer: Buffer.from('test content'),
      } as Express.Multer.File;

      const mockCreatedDocument = {
        id: mockDocumentId,
        filename: 'test.pdf',
        processingStatus: 'pending',
        uploadDate: new Date(),
      };

      prismaService.document.create = jest
        .fn()
        .mockResolvedValue(mockCreatedDocument);
      (fs.mkdir as jest.Mock) = jest.fn().mockResolvedValue(undefined);
      (fs.writeFile as jest.Mock) = jest.fn().mockResolvedValue(undefined);

      // Act
      const result = await service.uploadDocument(mockFile, mockTenantId);

      // Assert
      expect(result).toEqual({
        id: mockDocumentId,
        filename: 'test.pdf',
        upload_status: 'pending',
        upload_date: expect.any(Date),
      });

      expect(prismaService.document.create).toHaveBeenCalledWith({
        data: {
          tenantId: mockTenantId,
          filename: 'test.pdf',
          fileType: 'pdf',
          filePath: '/uploads/test-tenant-123/test-uuid-123-test.pdf',
          fileSizeBytes: 1024 * 1024,
          processingStatus: 'pending',
        },
      });

      expect(usageService.incrementDocumentCount).toHaveBeenCalledWith(
        mockTenantId,
      );
    });
  });

  describe('findAll with Processing Status Filter', () => {
    it('should return documents filtered by processing status', async () => {
      // Arrange
      const mockDocuments = [
        {
          id: '1',
          filename: 'doc1.pdf',
          processingStatus: 'completed',
          uploadDate: new Date(),
        },
        {
          id: '2',
          filename: 'doc2.pdf',
          processingStatus: 'processing',
          uploadDate: new Date(),
        },
      ];

      prismaService.document.count = jest.fn().mockResolvedValue(2);
      prismaService.document.findMany = jest
        .fn()
        .mockResolvedValue(mockDocuments);

      // Act
      const result = await service.findAll(mockTenantId, {
        status: 'processing',
      });

      // Assert
      expect(prismaService.document.count).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId, processingStatus: 'processing' },
      });

      expect(prismaService.document.findMany).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId, processingStatus: 'processing' },
        orderBy: { uploadDate: 'desc' },
        take: 50,
        skip: 0,
      });

      expect(result).toEqual({
        documents: [
          {
            id: '1',
            filename: 'doc1.pdf',
            file_type: undefined,
            file_path: undefined,
            file_size_bytes: undefined,
            processing_status: 'completed',
            error_message: undefined,
            upload_date: expect.any(Date),
            updated_at: undefined,
          },
          {
            id: '2',
            filename: 'doc2.pdf',
            file_type: undefined,
            file_path: undefined,
            file_size_bytes: undefined,
            processing_status: 'processing',
            error_message: undefined,
            upload_date: expect.any(Date),
            updated_at: undefined,
          },
        ],
        pagination: {
          total: 2,
          limit: 50,
          offset: 0,
        },
      });
    });
  });
});
