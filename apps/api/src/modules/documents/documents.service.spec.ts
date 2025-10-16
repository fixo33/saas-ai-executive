import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AiWorkerClient } from './ai-worker.client';
import { UsageService } from '../usage/usage.service';

// Set test environment
process.env.NODE_ENV = 'test';

// Mock fs module
const mockMkdir = jest.fn();
const mockWriteFile = jest.fn();
const mockUnlink = jest.fn();

jest.mock('fs', () => ({
  promises: {
    mkdir: mockMkdir,
    writeFile: mockWriteFile,
    unlink: mockUnlink,
  },
}));

describe('DocumentsService', () => {
  let service: DocumentsService;
  let prismaService: PrismaService;

  const mockPrismaService = {
    document: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      delete: jest.fn(),
    },
    tenantUsage: {
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockAiWorkerClient = {
    processDocument: jest.fn(),
  };

  const mockUsageService = {
    incrementDocumentCount: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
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

    // Reset mocks before each test
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateFileType', () => {
    it('should accept PDF files', () => {
      const mockFile = {
        originalname: 'test.pdf',
        mimetype: 'application/pdf',
        size: 1024,
      } as Express.Multer.File;

      expect(() => service.validateFileType(mockFile)).not.toThrow();
    });

    it('should accept DOCX files', () => {
      const mockFile = {
        originalname: 'test.docx',
        mimetype:
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        size: 1024,
      } as Express.Multer.File;

      expect(() => service.validateFileType(mockFile)).not.toThrow();
    });

    it('should accept XLSX files', () => {
      const mockFile = {
        originalname: 'test.xlsx',
        mimetype:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        size: 1024,
      } as Express.Multer.File;

      expect(() => service.validateFileType(mockFile)).not.toThrow();
    });

    it('should reject TXT files', () => {
      const mockFile = {
        originalname: 'test.txt',
        mimetype: 'text/plain',
        size: 1024,
      } as Express.Multer.File;

      expect(() => service.validateFileType(mockFile)).toThrow(
        BadRequestException,
      );
      expect(() => service.validateFileType(mockFile)).toThrow(
        'Invalid file type: test.txt. Only PDF, DOCX, and XLSX files are supported.',
      );
    });

    it('should reject JPG files', () => {
      const mockFile = {
        originalname: 'image.jpg',
        mimetype: 'image/jpeg',
        size: 1024,
      } as Express.Multer.File;

      expect(() => service.validateFileType(mockFile)).toThrow(
        BadRequestException,
      );
    });

    it('should reject PNG files', () => {
      const mockFile = {
        originalname: 'image.png',
        mimetype: 'image/png',
        size: 1024,
      } as Express.Multer.File;

      expect(() => service.validateFileType(mockFile)).toThrow(
        BadRequestException,
      );
    });

    it('should reject files with wrong MIME type even if extension is correct', () => {
      const mockFile = {
        originalname: 'fake.pdf',
        mimetype: 'text/plain',
        size: 1024,
      } as Express.Multer.File;

      expect(() => service.validateFileType(mockFile)).toThrow(
        BadRequestException,
      );
    });
  });

  describe('validateFileSize', () => {
    it('should accept files under 10MB', () => {
      const mockFile = {
        originalname: 'small.pdf',
        mimetype: 'application/pdf',
        size: 5 * 1024 * 1024, // 5MB
      } as Express.Multer.File;

      expect(() => service.validateFileSize(mockFile)).not.toThrow();
    });

    it('should accept files exactly 10MB', () => {
      const mockFile = {
        originalname: 'exact.pdf',
        mimetype: 'application/pdf',
        size: 10 * 1024 * 1024, // 10MB
      } as Express.Multer.File;

      expect(() => service.validateFileSize(mockFile)).not.toThrow();
    });

    it('should reject files over 10MB', () => {
      const mockFile = {
        originalname: 'large.pdf',
        mimetype: 'application/pdf',
        size: 15 * 1024 * 1024, // 15MB
      } as Express.Multer.File;

      expect(() => service.validateFileSize(mockFile)).toThrow(
        BadRequestException,
      );
      expect(() => service.validateFileSize(mockFile)).toThrow(
        /File too large/,
      );
      expect(() => service.validateFileSize(mockFile)).toThrow(/15.00MB/);
    });

    it('should reject files slightly over 10MB', () => {
      const mockFile = {
        originalname: 'slightly-large.pdf',
        mimetype: 'application/pdf',
        size: 10 * 1024 * 1024 + 1, // 10MB + 1 byte
      } as Express.Multer.File;

      expect(() => service.validateFileSize(mockFile)).toThrow(
        BadRequestException,
      );
    });
  });

  describe('saveFile', () => {
    it('should generate filename with UUID prefix and return path', async () => {
      const mockFile = {
        originalname: 'test.pdf',
        mimetype: 'application/pdf',
        size: 1024,
        buffer: Buffer.from('test content'),
      } as Express.Multer.File;

      const tenantId = 'tenant-123';

      const filePath = await service.saveFile(mockFile, tenantId);

      // Should return path with UUID prefix
      expect(filePath).toMatch(/^\/uploads\/tenant-123\/[a-f0-9-]+-test\.pdf$/);
    });
  });

  describe('uploadDocument', () => {
    it('should create document record with correct tenant_id', async () => {
      const mockFile = {
        originalname: 'report.pdf',
        mimetype: 'application/pdf',
        size: 2 * 1024 * 1024, // 2MB
        buffer: Buffer.from('test content'),
      } as Express.Multer.File;

      const tenantId = 'tenant-456';

      mockMkdir.mockResolvedValue(undefined);
      mockWriteFile.mockResolvedValue(undefined);

      const mockDocument = {
        id: 'doc-123',
        tenantId: tenantId,
        filename: 'report.pdf',
        fileType: 'pdf',
        filePath: '/uploads/tenant-456/uuid-report.pdf',
        fileSizeBytes: 2 * 1024 * 1024,
        processingStatus: 'pending',
        uploadDate: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.document.create.mockResolvedValue(mockDocument);

      const result = await service.uploadDocument(mockFile, tenantId);

      // Should create document with correct tenant_id
      expect(mockPrismaService.document.create).toHaveBeenCalledWith({
        data: {
          tenantId: tenantId,
          filename: 'report.pdf',
          fileType: 'pdf',
          filePath: expect.stringMatching(/^\/uploads\/tenant-456\/.+/),
          fileSizeBytes: 2 * 1024 * 1024,
          processingStatus: 'pending',
        },
      });

      // Should return formatted response
      expect(result).toEqual({
        id: 'doc-123',
        filename: 'report.pdf',
        upload_status: 'pending',
        upload_date: expect.any(Date),
      });
    });

    it('should reject invalid file types', async () => {
      const mockFile = {
        originalname: 'invalid.txt',
        mimetype: 'text/plain',
        size: 1024,
        buffer: Buffer.from('test'),
      } as Express.Multer.File;

      await expect(
        service.uploadDocument(mockFile, 'tenant-123'),
      ).rejects.toThrow(BadRequestException);

      // Should not create database record
      expect(mockPrismaService.document.create).not.toHaveBeenCalled();
    });

    it('should reject files over size limit', async () => {
      const mockFile = {
        originalname: 'huge.pdf',
        mimetype: 'application/pdf',
        size: 20 * 1024 * 1024, // 20MB
        buffer: Buffer.from('test'),
      } as Express.Multer.File;

      await expect(
        service.uploadDocument(mockFile, 'tenant-123'),
      ).rejects.toThrow(BadRequestException);

      // Should not create database record
      expect(mockPrismaService.document.create).not.toHaveBeenCalled();
    });

    it('should handle database errors', async () => {
      const mockFile = {
        originalname: 'test.pdf',
        mimetype: 'application/pdf',
        size: 1024,
        buffer: Buffer.from('test'),
      } as Express.Multer.File;

      mockMkdir.mockResolvedValue(undefined);
      mockWriteFile.mockResolvedValue(undefined);

      mockPrismaService.document.create.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(
        service.uploadDocument(mockFile, 'tenant-123'),
      ).rejects.toThrow(InternalServerErrorException);
    });

    describe('UsageService Integration', () => {
      it('should call incrementDocumentCount after successful document upload', async () => {
        const mockFile = {
          originalname: 'report.pdf',
          mimetype: 'application/pdf',
          size: 2 * 1024 * 1024, // 2MB
          buffer: Buffer.from('test content'),
        } as Express.Multer.File;

        const tenantId = 'tenant-456';
        const mockDocument = {
          id: 'doc-123',
          tenantId,
          filename: 'report.pdf',
          fileType: 'pdf',
          filePath: '/uploads/tenant-456/uuid-report.pdf',
          fileSizeBytes: 2 * 1024 * 1024,
          processingStatus: 'pending',
          uploadDate: new Date(),
          updatedAt: new Date(),
        };

        mockMkdir.mockResolvedValue(undefined);
        mockWriteFile.mockResolvedValue(undefined);
        mockPrismaService.document.create.mockResolvedValue(mockDocument);

        const result = await service.uploadDocument(mockFile, tenantId);

        // Verify document creation
        expect(mockPrismaService.document.create).toHaveBeenCalledWith({
          data: {
            tenantId: tenantId,
            filename: 'report.pdf',
            fileType: 'pdf',
            filePath: expect.stringMatching(/^\/uploads\/tenant-456\/.+/),
            fileSizeBytes: 2 * 1024 * 1024,
            processingStatus: 'pending',
          },
        });

        // Verify counter increment was called
        expect(mockUsageService.incrementDocumentCount).toHaveBeenCalledWith(
          tenantId,
        );

        // Verify successful upload response
        expect(result).toEqual({
          id: 'doc-123',
          filename: 'report.pdf',
          upload_status: 'pending',
          upload_date: expect.any(Date),
        });
      });

      it('should NOT increment counter if document creation fails', async () => {
        const mockFile = {
          originalname: 'report.pdf',
          mimetype: 'application/pdf',
          size: 2 * 1024 * 1024, // 2MB
          buffer: Buffer.from('test content'),
        } as Express.Multer.File;

        const tenantId = 'tenant-456';

        mockMkdir.mockResolvedValue(undefined);
        mockWriteFile.mockResolvedValue(undefined);

        // Mock document creation to fail
        mockPrismaService.document.create.mockRejectedValue(
          new Error('Database error'),
        );

        // Should reject and not increment counter
        await expect(
          service.uploadDocument(mockFile, tenantId),
        ).rejects.toThrow(InternalServerErrorException);

        // Ensure counter increment was NOT called
        expect(mockUsageService.incrementDocumentCount).not.toHaveBeenCalled();
      });

      it('should handle counter increment errors gracefully', async () => {
        const mockFile = {
          originalname: 'report.pdf',
          mimetype: 'application/pdf',
          size: 2 * 1024 * 1024, // 2MB
          buffer: Buffer.from('test content'),
        } as Express.Multer.File;

        const tenantId = 'tenant-456';
        const mockDocument = {
          id: 'doc-123',
          tenantId,
          filename: 'report.pdf',
          fileType: 'pdf',
          filePath: '/uploads/tenant-456/uuid-report.pdf',
          fileSizeBytes: 2 * 1024 * 1024, // 2MB
          processingStatus: 'pending',
          uploadDate: new Date(),
          updatedAt: new Date(),
        };

        mockMkdir.mockResolvedValue(undefined);
        mockWriteFile.mockResolvedValue(undefined);
        mockPrismaService.document.create.mockResolvedValue(mockDocument);

        // Mock UsageService to throw error
        mockUsageService.incrementDocumentCount.mockRejectedValue(
          new Error('Database error'),
        );

        // Upload should still succeed even though counter increment fails
        const result = await service.uploadDocument(mockFile, tenantId);

        // Verify document creation
        expect(mockPrismaService.document.create).toHaveBeenCalledWith({
          data: {
            tenantId: tenantId,
            filename: 'report.pdf',
            fileType: 'pdf',
            filePath: expect.stringMatching(/^\/uploads\/tenant-456\/.+/),
            fileSizeBytes: 2 * 1024 * 1024, // 2MB
            processingStatus: 'pending',
          },
        });

        // Verify successful upload response despite counter increment failure
        expect(result).toEqual({
          id: 'doc-123',
          filename: 'report.pdf',
          upload_status: 'pending',
          upload_date: expect.any(Date),
        });

        // Verify counter increment was attempted
        expect(mockUsageService.incrementDocumentCount).toHaveBeenCalledWith(
          tenantId,
        );
      });
    });
  });

  describe('triggerProcessing', () => {
    const mockDocumentId = 'doc-123';
    const mockDocument = {
      id: mockDocumentId,
      tenantId: 'tenant-123',
      filename: 'test.pdf',
      fileType: 'pdf',
      filePath: '/uploads/tenant-123/uuid-test.pdf',
      fileSizeBytes: 1024,
      processingStatus: 'pending',
      uploadDate: new Date(),
      updatedAt: new Date(),
    };

    it('should successfully trigger AI processing', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(mockDocument);
      mockPrismaService.document.update.mockResolvedValue({
        ...mockDocument,
        processingStatus: 'processing',
      });
      mockAiWorkerClient.processDocument.mockResolvedValue({
        status: 'processing',
        jobId: 'job-123',
      });

      await service.triggerProcessing(mockDocumentId);

      expect(mockPrismaService.document.findUnique).toHaveBeenCalledWith({
        where: { id: mockDocumentId },
      });

      expect(mockPrismaService.document.update).toHaveBeenCalledWith({
        where: { id: mockDocumentId },
        data: {
          processingStatus: 'processing',
          errorMessage: null,
          updatedAt: expect.any(Date),
        },
      });

      expect(mockAiWorkerClient.processDocument).toHaveBeenCalledWith(
        mockDocumentId,
        expect.any(String), // The absolute path will vary by system
        mockDocument.fileType,
        expect.any(String), // correlationId
      );

      // Verify that the path contains the expected relative path (normalize path separators)
      const [calledId, calledPath, calledType, calledCorrelationId] =
        mockAiWorkerClient.processDocument.mock.calls[0];
      expect(calledId).toBe(mockDocumentId);
      expect(calledPath.replace(/\\/g, '/')).toContain(
        'uploads/tenant-123/uuid-test.pdf',
      );
      expect(calledType).toBe(mockDocument.fileType);
      expect(calledCorrelationId).toMatch(/^doc_process_doc-123/);
    });

    it('should throw NotFoundException when document does not exist', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(null);

      await expect(service.triggerProcessing(mockDocumentId)).rejects.toThrow(
        NotFoundException,
      );
      await expect(service.triggerProcessing(mockDocumentId)).rejects.toThrow(
        `Document with ID ${mockDocumentId} not found`,
      );

      expect(mockPrismaService.document.update).not.toHaveBeenCalled();
      expect(mockAiWorkerClient.processDocument).not.toHaveBeenCalled();
    });

    it('should update status to failed and rethrow when AI Worker client throws error', async () => {
      const error = new Error('AI Worker unavailable');
      mockPrismaService.document.findUnique.mockResolvedValue(mockDocument);
      mockPrismaService.document.update
        .mockResolvedValueOnce({
          ...mockDocument,
          processingStatus: 'processing',
        })
        .mockResolvedValueOnce({
          ...mockDocument,
          processingStatus: 'failed',
          errorMessage: error.message,
        });
      mockAiWorkerClient.processDocument.mockRejectedValue(error);

      await expect(service.triggerProcessing(mockDocumentId)).rejects.toThrow(
        error,
      );

      // Should update status to 'processing' first
      expect(mockPrismaService.document.update).toHaveBeenNthCalledWith(1, {
        where: { id: mockDocumentId },
        data: {
          processingStatus: 'processing',
          errorMessage: null,
          updatedAt: expect.any(Date),
        },
      });

      // Should update status to 'failed' on error
      expect(mockPrismaService.document.update).toHaveBeenNthCalledWith(2, {
        where: { id: mockDocumentId },
        data: {
          processingStatus: 'failed',
          errorMessage: error.message,
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should handle database update failure when setting status to failed', async () => {
      const error = new Error('AI Worker unavailable');
      const dbError = new Error('Database update failed');
      mockPrismaService.document.findUnique.mockResolvedValue(mockDocument);
      mockPrismaService.document.update
        .mockResolvedValueOnce({
          ...mockDocument,
          processingStatus: 'processing',
        })
        .mockRejectedValueOnce(dbError);
      mockAiWorkerClient.processDocument.mockRejectedValue(error);

      await expect(service.triggerProcessing(mockDocumentId)).rejects.toThrow(
        error,
      );

      // Should still attempt to update status to 'failed' even if it fails
      expect(mockPrismaService.document.update).toHaveBeenCalledTimes(2);
    });

    it('should not update status to failed when error is NotFoundException', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(null);

      await expect(service.triggerProcessing(mockDocumentId)).rejects.toThrow(
        NotFoundException,
      );

      // Should not attempt to update status when document doesn't exist
      expect(mockPrismaService.document.update).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    const tenantId = 'tenant-123';
    const mockDocuments = [
      {
        id: 'doc-1',
        tenantId,
        filename: 'document1.pdf',
        fileType: 'pdf',
        filePath: '/uploads/tenant-123/uuid1-document1.pdf',
        fileSizeBytes: 1024,
        processingStatus: 'completed',
        errorMessage: null,
        uploadDate: new Date('2025-01-10T10:00:00Z'),
        updatedAt: new Date('2025-01-10T10:05:00Z'),
      },
      {
        id: 'doc-2',
        tenantId,
        filename: 'document2.docx',
        fileType: 'docx',
        filePath: '/uploads/tenant-123/uuid2-document2.docx',
        fileSizeBytes: 2048,
        processingStatus: 'processing',
        errorMessage: null,
        uploadDate: new Date('2025-01-10T09:00:00Z'),
        updatedAt: new Date('2025-01-10T09:30:00Z'),
      },
      {
        id: 'doc-3',
        tenantId,
        filename: 'document3.xlsx',
        fileType: 'xlsx',
        filePath: '/uploads/tenant-123/uuid3-document3.xlsx',
        fileSizeBytes: 3072,
        processingStatus: 'failed',
        errorMessage: 'AI processing failed',
        uploadDate: new Date('2025-01-10T08:00:00Z'),
        updatedAt: new Date('2025-01-10T08:15:00Z'),
      },
    ];

    it('should return documents sorted by upload date DESC', async () => {
      mockPrismaService.document.count.mockResolvedValue(3);
      mockPrismaService.document.findMany.mockResolvedValue(mockDocuments);

      const result = await service.findAll(tenantId);

      expect(mockPrismaService.document.count).toHaveBeenCalledWith({
        where: { tenantId },
      });

      expect(mockPrismaService.document.findMany).toHaveBeenCalledWith({
        where: { tenantId },
        orderBy: { uploadDate: 'desc' },
        take: 50,
        skip: 0,
      });

      expect(result).toEqual({
        documents: [
          {
            id: 'doc-1',
            filename: 'document1.pdf',
            file_type: 'pdf',
            file_path: '/uploads/tenant-123/uuid1-document1.pdf',
            file_size_bytes: 1024,
            processing_status: 'completed',
            error_message: null,
            upload_date: new Date('2025-01-10T10:00:00Z'),
            updated_at: new Date('2025-01-10T10:05:00Z'),
          },
          {
            id: 'doc-2',
            filename: 'document2.docx',
            file_type: 'docx',
            file_path: '/uploads/tenant-123/uuid2-document2.docx',
            file_size_bytes: 2048,
            processing_status: 'processing',
            error_message: null,
            upload_date: new Date('2025-01-10T09:00:00Z'),
            updated_at: new Date('2025-01-10T09:30:00Z'),
          },
          {
            id: 'doc-3',
            filename: 'document3.xlsx',
            file_type: 'xlsx',
            file_path: '/uploads/tenant-123/uuid3-document3.xlsx',
            file_size_bytes: 3072,
            processing_status: 'failed',
            error_message: 'AI processing failed',
            upload_date: new Date('2025-01-10T08:00:00Z'),
            updated_at: new Date('2025-01-10T08:15:00Z'),
          },
        ],
        pagination: {
          total: 3,
          limit: 50,
          offset: 0,
        },
      });
    });

    it('should filter documents by status', async () => {
      const completedDocuments = mockDocuments.filter(
        (doc) => doc.processingStatus === 'completed',
      );

      mockPrismaService.document.count.mockResolvedValue(1);
      mockPrismaService.document.findMany.mockResolvedValue(completedDocuments);

      const result = await service.findAll(tenantId, { status: 'completed' });

      expect(mockPrismaService.document.count).toHaveBeenCalledWith({
        where: { tenantId, processingStatus: 'completed' },
      });

      expect(mockPrismaService.document.findMany).toHaveBeenCalledWith({
        where: { tenantId, processingStatus: 'completed' },
        orderBy: { uploadDate: 'desc' },
        take: 50,
        skip: 0,
      });

      expect(result.documents).toHaveLength(1);
      expect(result.documents[0].processing_status).toBe('completed');
    });

    it('should handle pagination correctly', async () => {
      mockPrismaService.document.count.mockResolvedValue(100);
      mockPrismaService.document.findMany.mockResolvedValue(mockDocuments);

      const result = await service.findAll(tenantId, { limit: 10, offset: 20 });

      expect(mockPrismaService.document.count).toHaveBeenCalledWith({
        where: { tenantId },
      });

      expect(mockPrismaService.document.findMany).toHaveBeenCalledWith({
        where: { tenantId },
        orderBy: { uploadDate: 'desc' },
        take: 10,
        skip: 20,
      });

      expect(result.pagination).toEqual({
        total: 100,
        limit: 10,
        offset: 20,
      });
    });

    it('should handle combined status filtering and pagination', async () => {
      const processingDocuments = mockDocuments.filter(
        (doc) => doc.processingStatus === 'processing',
      );

      mockPrismaService.document.count.mockResolvedValue(1);
      mockPrismaService.document.findMany.mockResolvedValue(
        processingDocuments,
      );

      const result = await service.findAll(tenantId, {
        status: 'processing',
        limit: 5,
        offset: 10,
      });

      expect(mockPrismaService.document.count).toHaveBeenCalledWith({
        where: { tenantId, processingStatus: 'processing' },
      });

      expect(mockPrismaService.document.findMany).toHaveBeenCalledWith({
        where: { tenantId, processingStatus: 'processing' },
        orderBy: { uploadDate: 'desc' },
        take: 5,
        skip: 10,
      });

      expect(result.documents).toHaveLength(1);
      expect(result.documents[0].processing_status).toBe('processing');
      expect(result.pagination).toEqual({
        total: 1,
        limit: 5,
        offset: 10,
      });
    });

    it('should return empty result when no documents found', async () => {
      mockPrismaService.document.count.mockResolvedValue(0);
      mockPrismaService.document.findMany.mockResolvedValue([]);

      const result = await service.findAll(tenantId);

      expect(result).toEqual({
        documents: [],
        pagination: {
          total: 0,
          limit: 50,
          offset: 0,
        },
      });
    });

    it('should handle database errors', async () => {
      mockPrismaService.document.count.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(service.findAll(tenantId)).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.findAll(tenantId)).rejects.toThrow(
        'Failed to fetch documents',
      );
    });

    it('should ensure tenant isolation', async () => {
      const otherTenantId = 'tenant-456';

      mockPrismaService.document.count.mockResolvedValue(3);
      mockPrismaService.document.findMany.mockResolvedValue(mockDocuments);

      await service.findAll(tenantId);

      // Verify that the query is filtered by tenantId
      expect(mockPrismaService.document.count).toHaveBeenCalledWith({
        where: { tenantId },
      });

      expect(mockPrismaService.document.findMany).toHaveBeenCalledWith({
        where: { tenantId },
        orderBy: { uploadDate: 'desc' },
        take: 50,
        skip: 0,
      });

      // Ensure other tenant's documents are not queried
      expect(mockPrismaService.document.count).not.toHaveBeenCalledWith({
        where: { tenantId: otherTenantId },
      });

      expect(mockPrismaService.document.findMany).not.toHaveBeenCalledWith({
        where: { tenantId: otherTenantId },
      });
    });
  });

  describe('deleteDocument', () => {
    const documentId = 'doc-123';
    const tenantId = 'tenant-123';
    const otherTenantId = 'tenant-456';

    const mockDocument = {
      id: documentId,
      tenantId,
      filename: 'test.pdf',
      fileType: 'pdf',
      filePath: '/uploads/tenant-123/uuid-test.pdf',
      fileSizeBytes: 1024,
      processingStatus: 'completed',
      uploadDate: new Date(),
      updatedAt: new Date(),
    };

    beforeEach(() => {
      mockUnlink.mockReset();
    });

    it('should successfully delete document and decrement usage counter', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(mockDocument);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        await callback(mockPrismaService);
      });
      mockPrismaService.document.delete.mockResolvedValue(mockDocument);
      mockPrismaService.tenantUsage.update.mockResolvedValue({
        documentsCount: 9,
      });
      mockUnlink.mockResolvedValue(undefined);

      const result = await service.deleteDocument(documentId, tenantId);

      expect(mockPrismaService.document.findUnique).toHaveBeenCalledWith({
        where: { id: documentId },
      });

      expect(mockPrismaService.$transaction).toHaveBeenCalled();
      expect(mockPrismaService.document.delete).toHaveBeenCalledWith({
        where: { id: documentId },
      });
      expect(mockPrismaService.tenantUsage.update).toHaveBeenCalledWith({
        where: { tenantId },
        data: {
          documentsCount: { decrement: 1 },
        },
      });

      expect(result.message).toBe('Document deleted successfully');
      expect(result._fileDeletionPromise).toBeDefined();
    });

    it('should throw NotFoundException when document does not exist', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(null);

      await expect(
        service.deleteDocument(documentId, tenantId),
      ).rejects.toThrow(NotFoundException);
      await expect(
        service.deleteDocument(documentId, tenantId),
      ).rejects.toThrow('Document not found');

      expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
      expect(mockPrismaService.document.delete).not.toHaveBeenCalled();
      expect(mockPrismaService.tenantUsage.update).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when document belongs to different tenant', async () => {
      const otherTenantDocument = { ...mockDocument, tenantId: otherTenantId };
      mockPrismaService.document.findUnique.mockResolvedValue(
        otherTenantDocument,
      );

      await expect(
        service.deleteDocument(documentId, tenantId),
      ).rejects.toThrow(ForbiddenException);
      await expect(
        service.deleteDocument(documentId, tenantId),
      ).rejects.toThrow('You do not have permission to delete this document');

      expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
      expect(mockPrismaService.document.delete).not.toHaveBeenCalled();
      expect(mockPrismaService.tenantUsage.update).not.toHaveBeenCalled();
    });

    it('should handle transaction rollback when database operations fail', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(mockDocument);
      mockPrismaService.$transaction.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(
        service.deleteDocument(documentId, tenantId),
      ).rejects.toThrow(InternalServerErrorException);
      await expect(
        service.deleteDocument(documentId, tenantId),
      ).rejects.toThrow('Failed to delete document');

      expect(mockPrismaService.document.delete).not.toHaveBeenCalled();
      expect(mockPrismaService.tenantUsage.update).not.toHaveBeenCalled();
    });

    it('should handle file deletion errors gracefully', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(mockDocument);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        await callback(mockPrismaService);
      });
      mockPrismaService.document.delete.mockResolvedValue(mockDocument);
      mockPrismaService.tenantUsage.update.mockResolvedValue({
        documentsCount: 9,
      });
      mockUnlink.mockRejectedValue(new Error('Permission denied'));

      const result = await service.deleteDocument(documentId, tenantId);

      // Should still succeed even if file deletion fails
      expect(result.message).toBe('Document deleted successfully');
      expect(result._fileDeletionPromise).toBeDefined();
    });

    it('should handle file already deleted case', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(mockDocument);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        await callback(mockPrismaService);
      });
      mockPrismaService.document.delete.mockResolvedValue(mockDocument);
      mockPrismaService.tenantUsage.update.mockResolvedValue({
        documentsCount: 9,
      });

      const fileNotFoundError = new Error(
        'File not found',
      ) as NodeJS.ErrnoException;
      fileNotFoundError.code = 'ENOENT';
      mockUnlink.mockRejectedValue(fileNotFoundError);

      const result = await service.deleteDocument(documentId, tenantId);

      // Should still succeed even if file was already deleted
      expect(result.message).toBe('Document deleted successfully');
      expect(result._fileDeletionPromise).toBeDefined();
    });

    it('should verify tenant isolation in database operations', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(mockDocument);
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        await callback(mockPrismaService);
      });
      mockPrismaService.document.delete.mockResolvedValue(mockDocument);
      mockPrismaService.tenantUsage.update.mockResolvedValue({
        documentsCount: 9,
      });
      mockUnlink.mockResolvedValue(undefined);

      await service.deleteDocument(documentId, tenantId);

      // Verify that tenant usage update uses the correct tenant ID
      expect(mockPrismaService.tenantUsage.update).toHaveBeenCalledWith({
        where: { tenantId },
        data: {
          documentsCount: { decrement: 1 },
        },
      });

      // Ensure other tenant's usage is not affected
      expect(mockPrismaService.tenantUsage.update).not.toHaveBeenCalledWith({
        where: { tenantId: otherTenantId },
        data: expect.any(Object),
      });
    });
  });
});
