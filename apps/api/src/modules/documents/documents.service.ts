import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AiWorkerClient } from './ai-worker.client';
import { promises as fs } from 'fs';
import { join } from 'path';
import { v4 as uuid } from 'uuid';

const MAX_FILE_SIZE_MB = 10;
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // DOCX
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // XLSX
];
const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.xlsx'];

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);

  constructor(
    private prisma: PrismaService,
    private aiWorkerClient: AiWorkerClient,
  ) {}

  async findAll(tenantId: string, options?: { status?: string; limit?: number; offset?: number }) {
    try {
      const { status, limit = 50, offset = 0 } = options || {};

      // Build where clause
      const whereClause: any = { tenantId };
      if (status) {
        whereClause.processingStatus = status;
      }

      // Get total count for pagination
      const total = await this.prisma.document.count({
        where: whereClause,
      });

      // Get documents with pagination
      const documents = await this.prisma.document.findMany({
        where: whereClause,
        orderBy: { uploadDate: 'desc' },
        take: limit,
        skip: offset,
      });

      return {
        documents: documents.map((doc) => ({
          id: doc.id,
          filename: doc.filename,
          file_type: doc.fileType,
          file_path: doc.filePath,
          file_size_bytes: doc.fileSizeBytes,
          processing_status: doc.processingStatus,
          error_message: doc.errorMessage,
          upload_date: doc.uploadDate,
          updated_at: doc.updatedAt,
        })),
        pagination: {
          total,
          limit,
          offset,
        },
      };
    } catch (error) {
      this.logger.error('Error fetching documents', error);
      throw new InternalServerErrorException('Failed to fetch documents');
    }
  }

  async uploadDocument(file: Express.Multer.File, tenantId: string) {
    try {
      // 1. Validate file type and size
      this.validateFileType(file);
      this.validateFileSize(file);

      // 2. Save file to filesystem with tenant isolation
      const filePath = await this.saveFile(file, tenantId);

      // 3. Determine file type
      const fileType = this.getFileType(file);

      // 4. Create database record
      const document = await this.prisma.document.create({
        data: {
          tenantId: tenantId,
          filename: file.originalname,
          fileType: fileType,
          filePath: filePath,
          fileSizeBytes: file.size,
          processingStatus: 'pending',
        },
      });

      // 5. Return formatted response
      return {
        id: document.id,
        filename: document.filename,
        upload_status: document.processingStatus,
        upload_date: document.uploadDate,
      };
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      this.logger.error('Unexpected error during file upload', error);
      throw new InternalServerErrorException('Failed to upload document');
    }
  }

  async triggerProcessing(documentId: string): Promise<void> {
    this.logger.log(`Triggering AI processing for documentId: ${documentId}`);

    try {
      // 1. Fetch document from database
      const document = await this.prisma.document.findUnique({
        where: { id: documentId },
      });

      if (!document) {
        throw new NotFoundException(`Document with ID ${documentId} not found`);
      }

      // 2. Update status to 'processing'
      await this.prisma.document.update({
        where: { id: documentId },
        data: {
          processingStatus: 'processing',
          updatedAt: new Date(),
        },
      });

      this.logger.log(
        `Document ${documentId} status updated to 'processing'`,
      );

      // 3. Get absolute file path for AI Worker
      const absoluteFilePath = join(process.cwd(), document.filePath);

      // 4. Call AI Worker to process the document
      await this.aiWorkerClient.processDocument(
        documentId,
        absoluteFilePath,
        document.fileType,
      );

      this.logger.log(
        `AI processing initiated successfully for documentId: ${documentId}`,
      );
    } catch (error) {
      // If the error is not a NotFoundException, update status to 'failed'
      if (!(error instanceof NotFoundException)) {
        try {
          await this.prisma.document.update({
            where: { id: documentId },
            data: {
              processingStatus: 'failed',
              errorMessage: error instanceof Error ? error.message : 'Unknown error',
              updatedAt: new Date(),
            },
          });
        } catch (updateError) {
          this.logger.error(
            `Failed to update document ${documentId} status to 'failed'`,
            updateError,
          );
        }
      }

      this.logger.error(
        `Failed to trigger AI processing for documentId: ${documentId}`,
        error,
      );

      // Re-throw the original error
      throw error;
    }
  }

  validateFileType(file: Express.Multer.File): void {
    const fileExtension = this.getFileExtension(file.originalname);

    // Check MIME type
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        `Invalid file type: ${file.originalname}. Only PDF, DOCX, and XLSX files are supported.`,
      );
    }

    // Check file extension
    if (!ALLOWED_EXTENSIONS.includes(fileExtension.toLowerCase())) {
      throw new BadRequestException(
        `Invalid file type: ${file.originalname}. Only PDF, DOCX, and XLSX files are supported.`,
      );
    }
  }

  validateFileSize(file: Express.Multer.File): void {
    const maxSizeBytes = MAX_FILE_SIZE_MB * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
      throw new BadRequestException(
        `File too large: ${file.originalname} (${fileSizeMB}MB). Maximum file size is ${MAX_FILE_SIZE_MB}MB.`,
      );
    }
  }

  async saveFile(file: Express.Multer.File, tenantId: string): Promise<string> {
    try {
      // Create tenant-specific upload directory
      const uploadDir = join(process.cwd(), 'uploads', tenantId);
      await fs.mkdir(uploadDir, { recursive: true });

      // Generate unique filename
      const uniqueFilename = `${uuid()}-${file.originalname}`;
      const fullPath = join(uploadDir, uniqueFilename);

      // Write file to disk
      await fs.writeFile(fullPath, file.buffer);

      // Return relative path for database storage
      return `/uploads/${tenantId}/${uniqueFilename}`;
    } catch (error) {
      this.logger.error('Failed to save file to filesystem', error);
      throw new InternalServerErrorException('Failed to save uploaded file');
    }
  }

  private getFileType(file: Express.Multer.File): string {
    const extension = this.getFileExtension(file.originalname).toLowerCase();
    switch (extension) {
      case '.pdf':
        return 'pdf';
      case '.docx':
        return 'docx';
      case '.xlsx':
        return 'xlsx';
      default:
        return 'unknown';
    }
  }

  private getFileExtension(filename: string): string {
    const lastDotIndex = filename.lastIndexOf('.');
    return lastDotIndex >= 0 ? filename.substring(lastDotIndex) : '';
  }
}
