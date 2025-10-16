import { Test, TestingModule } from '@nestjs/testing';
import { DocumentsService } from './documents.service';
import { UsageService } from '../usage/usage.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AiWorkerClient } from './ai-worker.client';
import { DocumentLimitGuard } from '../../common/guards/document-limit.guard';
import { BadRequestException } from '@nestjs/common';
import { promises as fs } from 'fs';
import { join } from 'path';

// Set test environment
process.env.NODE_ENV = 'test';

describe('Documents Integration Tests', () => {
  let documentsService: DocumentsService;
  let usageService: UsageService;
  let prismaService: PrismaService;

  const mockTenantId = 'integration-test-tenant';
  const mockUserId = 'integration-test-user';

  const mockPrismaService = {
    document: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    tenantUsage: {
      findUnique: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
      upsert: jest.fn(),
    },
    tenantLimits: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockUsageService = {
    incrementDocumentCount: jest.fn().mockResolvedValue(undefined),
    getCurrentUsage: jest.fn().mockResolvedValue({
      documents_count: 0,
      messages_this_month: 0,
      messages_total: 0,
      limits: {
        max_documents: 10,
        max_messages_per_month: 50,
      },
      plan_type: 'trial',
      usage_reset_date: new Date(),
      last_message_at: null,
    }),
  };

  const mockAiWorkerClient = {
    processDocument: jest.fn(),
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
          provide: UsageService,
          useValue: mockUsageService,
        },
        {
          provide: AiWorkerClient,
          useValue: mockAiWorkerClient,
        },
      ],
    }).compile();

    documentsService = module.get<DocumentsService>(DocumentsService);
    usageService = module.get<UsageService>(UsageService);
    prismaService = module.get<PrismaService>(PrismaService);

    // Reset all mocks before each test
    jest.clearAllMocks();
  });

  describe('Document Upload Flow Integration', () => {
    it('should complete full document upload workflow with counter increment', async () => {
      // Create a mock PDF file for testing
      const mockPdfContent = Buffer.from(
        '%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n',
      );
      const tempFilePath = join(process.cwd(), 'test-document.pdf');

      try {
        await fs.writeFile(tempFilePath, mockPdfContent);

        const mockFile = {
          originalname: 'test-document.pdf',
          mimetype: 'application/pdf',
          size: mockPdfContent.length,
          buffer: mockPdfContent,
        } as Express.Multer.File;

        const mockDocument = {
          id: 'doc-123',
          tenantId: mockTenantId,
          filename: 'test-document.pdf',
          fileType: 'pdf',
          filePath: `/uploads/${mockTenantId}/uuid-test-document.pdf`,
          fileSizeBytes: mockPdfContent.length,
          processingStatus: 'pending',
          uploadDate: new Date(),
          updatedAt: new Date(),
        };

        // Mock Prisma calls
        mockPrismaService.document.create.mockResolvedValue(mockDocument);
        mockPrismaService.tenantUsage.findUnique.mockResolvedValue({
          tenantId: mockTenantId,
          documentsCount: 0,
          messagesThisMonth: 0,
          messagesTotal: 0,
          usageResetDate: new Date(),
        });
        mockPrismaService.tenantLimits.findUnique.mockResolvedValue({
          tenantId: mockTenantId,
          planType: 'trial',
          maxDocuments: 10,
          maxMessagesPerMonth: 50,
          trialDurationDays: 7,
        });

        // Step 1: Upload document via service
        const uploadResult = await documentsService.uploadDocument(
          mockFile,
          mockTenantId,
        );

        // Verify document was created
        expect(uploadResult).toBeDefined();
        expect(uploadResult.id).toBe('doc-123');
        expect(uploadResult.filename).toBe('test-document.pdf');
        expect(uploadResult.upload_status).toBe('pending');

        // Verify Prisma create was called correctly
        expect(mockPrismaService.document.create).toHaveBeenCalledWith({
          data: {
            tenantId: mockTenantId,
            filename: 'test-document.pdf',
            fileType: 'pdf',
            filePath: expect.stringContaining('/uploads/'),
            fileSizeBytes: mockPdfContent.length,
            processingStatus: 'pending',
          },
        });

        // Step 2: Verify usage counter was incremented
        expect(mockUsageService.incrementDocumentCount).toHaveBeenCalledWith(
          mockTenantId,
        );

        // Step 3: Verify getCurrentUsage returns correct data
        const currentUsage = await usageService.getCurrentUsage(mockTenantId);
        expect(currentUsage.documents_count).toBe(0); // Initial value from mock
      } finally {
        // Clean up test file
        try {
          await fs.unlink(tempFilePath);
        } catch (error) {
          // Ignore cleanup errors
        }
      }
    });

    it('should not increment counter when document upload fails', async () => {
      // Create an invalid file that should fail validation
      const mockInvalidFile = {
        originalname: 'invalid.txt',
        mimetype: 'text/plain',
        size: 1024,
        buffer: Buffer.from('invalid content'),
      } as Express.Multer.File;

      // Attempt to upload invalid file (should fail)
      await expect(
        documentsService.uploadDocument(mockInvalidFile, mockTenantId),
      ).rejects.toThrow(BadRequestException);

      // Verify usage counter was NOT called
      expect(mockUsageService.incrementDocumentCount).not.toHaveBeenCalled();

      // Verify Prisma create was NOT called
      expect(mockPrismaService.document.create).not.toHaveBeenCalled();
    });

    it('should handle counter increment failure gracefully', async () => {
      // Create a mock PDF file for testing
      const mockPdfContent = Buffer.from(
        '%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n',
      );
      const tempFilePath = join(process.cwd(), 'test-document.pdf');

      try {
        await fs.writeFile(tempFilePath, mockPdfContent);

        const mockFile = {
          originalname: 'test-document.pdf',
          mimetype: 'application/pdf',
          size: mockPdfContent.length,
          buffer: mockPdfContent,
        } as Express.Multer.File;

        const mockDocument = {
          id: 'doc-123',
          tenantId: mockTenantId,
          filename: 'test-document.pdf',
          fileType: 'pdf',
          filePath: `/uploads/${mockTenantId}/uuid-test-document.pdf`,
          fileSizeBytes: mockPdfContent.length,
          processingStatus: 'pending',
          uploadDate: new Date(),
          updatedAt: new Date(),
        };

        // Mock Prisma create to succeed
        mockPrismaService.document.create.mockResolvedValue(mockDocument);

        // Mock UsageService to throw an error
        mockUsageService.incrementDocumentCount.mockRejectedValueOnce(
          new Error('Database connection failed'),
        );

        // Upload should still succeed even though counter increment fails
        const uploadResult = await documentsService.uploadDocument(
          mockFile,
          mockTenantId,
        );

        // Verify document was created successfully
        expect(uploadResult).toBeDefined();
        expect(uploadResult.id).toBe('doc-123');
        expect(uploadResult.filename).toBe('test-document.pdf');

        // Verify counter increment was attempted
        expect(mockUsageService.incrementDocumentCount).toHaveBeenCalledWith(
          mockTenantId,
        );
      } finally {
        // Clean up test file
        try {
          await fs.unlink(tempFilePath);
        } catch (error) {
          // Ignore cleanup errors
        }
      }
    });

    it('should integrate file system operations correctly', async () => {
      // Create a mock PDF file for testing
      const mockPdfContent = Buffer.from(
        '%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n',
      );
      const tempFilePath = join(process.cwd(), 'test-document.pdf');

      try {
        await fs.writeFile(tempFilePath, mockPdfContent);

        const mockFile = {
          originalname: 'test-document.pdf',
          mimetype: 'application/pdf',
          size: mockPdfContent.length,
          buffer: mockPdfContent,
        } as Express.Multer.File;

        const mockDocument = {
          id: 'doc-123',
          tenantId: mockTenantId,
          filename: 'test-document.pdf',
          fileType: 'pdf',
          filePath: `/uploads/${mockTenantId}/uuid-test-document.pdf`,
          fileSizeBytes: mockPdfContent.length,
          processingStatus: 'pending',
          uploadDate: new Date(),
          updatedAt: new Date(),
        };

        // Mock Prisma create to succeed
        mockPrismaService.document.create.mockResolvedValue(mockDocument);

        // Upload document
        const uploadResult = await documentsService.uploadDocument(
          mockFile,
          mockTenantId,
        );

        // Verify the file path was generated correctly
        expect(uploadResult).toBeDefined();
        expect(mockPrismaService.document.create).toHaveBeenCalledWith({
          data: {
            tenantId: mockTenantId,
            filename: 'test-document.pdf',
            fileType: 'pdf',
            filePath: expect.stringMatching(
              new RegExp(
                `^/uploads/${mockTenantId}/[a-f0-9-]+-test-document\\.pdf$`,
              ),
            ),
            fileSizeBytes: mockPdfContent.length,
            processingStatus: 'pending',
          },
        });

        // Verify counter increment was called
        expect(mockUsageService.incrementDocumentCount).toHaveBeenCalledWith(
          mockTenantId,
        );
      } finally {
        // Clean up test file
        try {
          await fs.unlink(tempFilePath);
        } catch (error) {
          // Ignore cleanup errors
        }
      }
    });
  });

  describe('Document Upload Limit Integration', () => {
    it('should allow uploads under document limit', async () => {
      // Create a mock PDF file for testing
      const mockPdfContent = Buffer.from(
        '%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n',
      );
      const tempFilePath = join(process.cwd(), 'test-document.pdf');

      try {
        await fs.writeFile(tempFilePath, mockPdfContent);

        const mockFile = {
          originalname: 'test-document.pdf',
          mimetype: 'application/pdf',
          size: mockPdfContent.length,
          buffer: mockPdfContent,
        } as Express.Multer.File;

        const mockDocument = {
          id: 'doc-123',
          tenantId: mockTenantId,
          filename: 'test-document.pdf',
          fileType: 'pdf',
          filePath: `/uploads/${mockTenantId}/uuid-test-document.pdf`,
          fileSizeBytes: mockPdfContent.length,
          processingStatus: 'pending',
          uploadDate: new Date(),
          updatedAt: new Date(),
        };

        // Mock usage service to return under limit (10/15 documents)
        mockUsageService.getCurrentUsage.mockResolvedValue({
          documents_count: 10,
          messages_this_month: 5,
          messages_total: 20,
          limits: {
            max_documents: 15,
            max_messages_per_month: 50,
          },
          plan_type: 'trial',
          usage_reset_date: new Date(),
          last_message_at: new Date(),
        });

        // Mock Prisma create to succeed
        mockPrismaService.document.create.mockResolvedValue(mockDocument);

        // Upload should succeed
        const uploadResult = await documentsService.uploadDocument(
          mockFile,
          mockTenantId,
        );

        expect(uploadResult).toBeDefined();
        expect(uploadResult.id).toBe('doc-123');
        expect(mockUsageService.incrementDocumentCount).toHaveBeenCalledWith(
          mockTenantId,
        );
      } finally {
        // Clean up test file
        try {
          await fs.unlink(tempFilePath);
        } catch (error) {
          // Ignore cleanup errors
        }
      }
    });

    it('should block upload at document limit for trial user', async () => {
      // Create a mock PDF file for testing
      const mockPdfContent = Buffer.from(
        '%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n',
      );
      const tempFilePath = join(process.cwd(), 'test-document.pdf');

      try {
        await fs.writeFile(tempFilePath, mockPdfContent);

        const mockFile = {
          originalname: 'test-document.pdf',
          mimetype: 'application/pdf',
          size: mockPdfContent.length,
          buffer: mockPdfContent,
        } as Express.Multer.File;

        // Mock usage service to return at limit (15/15 documents)
        mockUsageService.getCurrentUsage.mockResolvedValue({
          documents_count: 15,
          messages_this_month: 5,
          messages_total: 20,
          limits: {
            max_documents: 15,
            max_messages_per_month: 50,
          },
          plan_type: 'trial',
          usage_reset_date: new Date(),
          last_message_at: new Date(),
        });

        // Create DocumentLimitGuard to test guard behavior
        const guard = new DocumentLimitGuard(mockUsageService as any);

        // Create mock execution context
        const mockRequest = {
          user: { tenantId: mockTenantId, email: 'test@example.com' },
        };
        const mockContext = {
          switchToHttp: () => ({
            getRequest: () => mockRequest,
          }),
        } as any;

        // Guard should block the request
        try {
          await guard.canActivate(mockContext);
          fail('Expected ForbiddenException to be thrown');
        } catch (error) {
          expect(error.response).toMatchObject({
            error: {
              code: 'DOCUMENT_LIMIT_EXCEEDED',
              message:
                'Trial limit: 15 documents. Contact us for Premium (100 documents)',
              details: {
                current_count: 15,
                max_documents: 15,
                plan_type: 'trial',
                upgrade_url: '/contact',
              },
            },
          });
        }

        // Verify no database operations were attempted
        expect(mockPrismaService.document.create).not.toHaveBeenCalled();
        expect(mockUsageService.incrementDocumentCount).not.toHaveBeenCalled();
      } finally {
        // Clean up test file
        try {
          await fs.unlink(tempFilePath);
        } catch (error) {
          // Ignore cleanup errors
        }
      }
    });

    it('should block upload at document limit for premium user', async () => {
      // Create a mock PDF file for testing
      const mockPdfContent = Buffer.from(
        '%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n',
      );
      const tempFilePath = join(process.cwd(), 'test-document.pdf');

      try {
        await fs.writeFile(tempFilePath, mockPdfContent);

        const mockFile = {
          originalname: 'test-document.pdf',
          mimetype: 'application/pdf',
          size: mockPdfContent.length,
          buffer: mockPdfContent,
        } as Express.Multer.File;

        // Mock usage service to return at limit (100/100 documents)
        mockUsageService.getCurrentUsage.mockResolvedValue({
          documents_count: 100,
          messages_this_month: 5,
          messages_total: 20,
          limits: {
            max_documents: 100,
            max_messages_per_month: 50,
          },
          plan_type: 'premium',
          usage_reset_date: new Date(),
          last_message_at: new Date(),
        });

        // Create DocumentLimitGuard to test guard behavior
        const guard = new DocumentLimitGuard(mockUsageService as any);

        // Create mock execution context
        const mockRequest = {
          user: { tenantId: mockTenantId, email: 'test@example.com' },
        };
        const mockContext = {
          switchToHttp: () => ({
            getRequest: () => mockRequest,
          }),
        } as any;

        // Guard should block the request
        try {
          await guard.canActivate(mockContext);
          fail('Expected ForbiddenException to be thrown');
        } catch (error) {
          expect(error.response).toMatchObject({
            error: {
              code: 'DOCUMENT_LIMIT_EXCEEDED',
              message:
                'Premium limit: 100 documents. Contact us for Enterprise (unlimited)',
              details: {
                current_count: 100,
                max_documents: 100,
                plan_type: 'premium',
                upgrade_url: '/upgrade',
              },
            },
          });
        }

        // Verify no database operations were attempted
        expect(mockPrismaService.document.create).not.toHaveBeenCalled();
        expect(mockUsageService.incrementDocumentCount).not.toHaveBeenCalled();
      } finally {
        // Clean up test file
        try {
          await fs.unlink(tempFilePath);
        } catch (error) {
          // Ignore cleanup errors
        }
      }
    });

    it('should allow unlimited uploads for enterprise users', async () => {
      // Create a mock PDF file for testing
      const mockPdfContent = Buffer.from(
        '%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n',
      );
      const tempFilePath = join(process.cwd(), 'test-document.pdf');

      try {
        await fs.writeFile(tempFilePath, mockPdfContent);

        const mockFile = {
          originalname: 'test-document.pdf',
          mimetype: 'application/pdf',
          size: mockPdfContent.length,
          buffer: mockPdfContent,
        } as Express.Multer.File;

        const mockDocument = {
          id: 'doc-123',
          tenantId: mockTenantId,
          filename: 'test-document.pdf',
          fileType: 'pdf',
          filePath: `/uploads/${mockTenantId}/uuid-test-document.pdf`,
          fileSizeBytes: mockPdfContent.length,
          processingStatus: 'pending',
          uploadDate: new Date(),
          updatedAt: new Date(),
        };

        // Mock usage service to return unlimited documents (-1)
        mockUsageService.getCurrentUsage.mockResolvedValue({
          documents_count: 150, // Over normal limits
          messages_this_month: 5,
          messages_total: 20,
          limits: {
            max_documents: -1, // Unlimited
            max_messages_per_month: 50,
          },
          plan_type: 'enterprise',
          usage_reset_date: new Date(),
          last_message_at: new Date(),
        });

        // Create DocumentLimitGuard to test guard behavior
        const guard = new DocumentLimitGuard(mockUsageService as any);

        // Create mock execution context
        const mockRequest = {
          user: { tenantId: mockTenantId, email: 'test@example.com' },
        };
        const mockContext = {
          switchToHttp: () => ({
            getRequest: () => mockRequest,
          }),
        } as any;

        // Guard should allow the request
        const guardResult = await guard.canActivate(mockContext);
        expect(guardResult).toBe(true);

        // Mock Prisma create to succeed
        mockPrismaService.document.create.mockResolvedValue(mockDocument);

        // Upload should succeed
        const uploadResult = await documentsService.uploadDocument(
          mockFile,
          mockTenantId,
        );

        expect(uploadResult).toBeDefined();
        expect(uploadResult.id).toBe('doc-123');
        expect(mockUsageService.incrementDocumentCount).toHaveBeenCalledWith(
          mockTenantId,
        );
      } finally {
        // Clean up test file
        try {
          await fs.unlink(tempFilePath);
        } catch (error) {
          // Ignore cleanup errors
        }
      }
    });

    it('should include proper error details in limit exceeded response', async () => {
      // Mock usage service to return at limit
      mockUsageService.getCurrentUsage.mockResolvedValue({
        documents_count: 15,
        messages_this_month: 5,
        messages_total: 20,
        limits: {
          max_documents: 15,
          max_messages_per_month: 50,
        },
        plan_type: 'trial',
        usage_reset_date: new Date(),
        last_message_at: new Date(),
      });

      // Create DocumentLimitGuard to test guard behavior
      const guard = new DocumentLimitGuard(mockUsageService as any);

      // Create mock execution context
      const mockRequest = {
        user: { tenantId: mockTenantId, email: 'test@example.com' },
      };
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
      } as any;

      // Guard should throw ForbiddenException with structured error
      try {
        await guard.canActivate(mockContext);
        fail('Expected ForbiddenException to be thrown');
      } catch (error) {
        expect(error.response).toMatchObject({
          error: {
            code: 'DOCUMENT_LIMIT_EXCEEDED',
            message:
              'Trial limit: 15 documents. Contact us for Premium (100 documents)',
            details: {
              current_count: 15,
              max_documents: 15,
              plan_type: 'trial',
              upgrade_url: '/contact',
            },
          },
        });
        expect(error.response.error.timestamp).toBeDefined();
      }
    });
  });
});
