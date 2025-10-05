import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { PrismaService } from '../../prisma/prisma.service';

// Mock fs module
const mockMkdir = jest.fn();
const mockWriteFile = jest.fn();

jest.mock('fs', () => ({
  promises: {
    mkdir: mockMkdir,
    writeFile: mockWriteFile,
  },
}));

describe('DocumentsService', () => {
  let service: DocumentsService;
  let prismaService: PrismaService;

  const mockPrismaService = {
    document: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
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
  });
});
