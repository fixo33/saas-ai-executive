import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AiWorkerClient } from './ai-worker.client';
import { UsageService } from '../usage/usage.service';
import { promises as fs } from 'fs';
import { join } from 'path';
import { v4 as uuid } from 'uuid';

const MAX_FILE_SIZE_MB = 50;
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
    private usageService: UsageService,
  ) {}

  async findAll(
    tenantId: string,
    options?: { status?: string; limit?: number; offset?: number },
  ) {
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

      // Get documents with pagination and include group information
      const documents = await this.prisma.document.findMany({
        where: whereClause,
        orderBy: { uploadDate: 'desc' },
        take: limit,
        skip: offset,
        include: {
          groupMemberships: {
            include: {
              group: {
                select: {
                  id: true,
                  tenantId: true,
                  name: true,
                  description: true,
                  color: true,
                  icon: true,
                  createdAt: true,
                  updatedAt: true,
                },
              },
            },
          },
        },
      });

      return {
        documents: documents.map((doc: any) => ({
          id: doc.id,
          filename: doc.filename,
          file_type: doc.fileType,
          file_path: doc.filePath,
          file_size_bytes: doc.fileSizeBytes,
          processing_status: doc.processingStatus,
          error_message: doc.errorMessage,
          upload_date: doc.uploadDate,
          updated_at: doc.updatedAt,
          groups: doc.groupMemberships.map((membership: any) => ({
            id: membership.group.id,
            tenant_id: membership.group.tenantId,
            name: membership.group.name,
            description: membership.group.description,
            color: membership.group.color,
            icon: membership.group.icon,
            created_at: membership.group.createdAt,
            updated_at: membership.group.updatedAt,
          })),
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

  async count(tenantId: string): Promise<{ count: number }> {
    try {
      const count = await this.prisma.document.count({
        where: { tenantId },
      });

      return { count };
    } catch (error) {
      this.logger.error('Error counting documents', error);
      throw new InternalServerErrorException('Failed to count documents');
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

      // 5. Increment document usage counter
      try {
        await this.usageService.incrementDocumentCount(tenantId);
      } catch (counterError) {
        this.logger.error(
          `Failed to increment document count for tenant ${tenantId} after successful upload`,
          counterError,
        );
        // Don't fail the upload, just log the error
      }

      // 6. Return formatted response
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

    // 1. Fetch document from database
    const document = await this.prisma.document.findUnique({
      where: { id: documentId },
      select: {
        id: true,
        tenantId: true,
        filePath: true,
        fileType: true,
      },
    });

    if (!document) {
      throw new NotFoundException(`Document with ID ${documentId} not found`);
    }

    // Store tenantId for error logging
    const documentTenantId = document.tenantId;

    try {
      // 2. Update status to 'processing'
      await this.prisma.document.update({
        where: { id: documentId },
        data: {
          processingStatus: 'processing',
          errorMessage: null, // Clear any previous error message
          updatedAt: new Date(),
        },
      });

      this.logger.log(`Document ${documentId} status updated to 'processing'`);

      // 3. Get absolute file path for AI Worker
      const absoluteFilePath = join(process.cwd(), document.filePath);

      // 4. Generate correlation ID for tracking
      const correlationId = `doc_process_${documentId.substring(0, 8)}`;

      // 5. Call AI Worker to process the document asynchronously
      // Don't await to avoid blocking the API response
      this.processDocumentAsync(
        documentId,
        document.tenantId,
        absoluteFilePath,
        document.fileType,
        correlationId,
      );

      this.logger.log(
        `AI processing initiated asynchronously for documentId: ${documentId}`,
        { correlationId },
      );
    } catch (error) {
      // If the error is not a NotFoundException, update status to 'failed'
      if (!(error instanceof NotFoundException)) {
        try {
          // Extract user-friendly error message from error details
          let errorMessage = 'Unknown processing error';

          if (error instanceof Error) {
            errorMessage = error.message;
          }

          // Check if it's an AI worker error with details
          if (error && typeof error === 'object' && 'response' in error) {
            const errorResponse = error.response?.data;
            if (errorResponse?.error?.message) {
              errorMessage = errorResponse.error.message;
            } else if (errorResponse?.error?.details?.reason) {
              errorMessage = errorResponse.error.details.reason;
            }
          }

          await this.prisma.document.update({
            where: { id: documentId },
            data: {
              processingStatus: 'failed',
              errorMessage: errorMessage,
              updatedAt: new Date(),
            },
          });

          this.logger.error(
            `Document ${documentId} processing failed and status updated`,
            {
              documentId,
              errorMessage,
              tenantId: documentTenantId,
            },
          );
        } catch (updateError) {
          this.logger.error(
            `Failed to update document ${documentId} status to 'failed'`,
            updateError,
          );
        }
      }

      this.logger.error(
        `Failed to trigger AI processing for documentId: ${documentId}`,
        {
          documentId,
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      );

      // Re-throw the original error
      throw error;
    }
  }

  /**
   * Process document asynchronously without blocking the main thread
   * Updates status to 'completed' when AI Worker processing succeeds
   *
   * MONITORING: This method includes comprehensive logging for debugging
   * and performance tracking of document processing operations.
   */
  private async processDocumentAsync(
    documentId: string,
    tenantId: string,
    filePath: string,
    fileType: string,
    correlationId: string,
  ): Promise<void> {
    const startTime = Date.now();

    // PERFORMANCE MONITORING: Log processing start time
    this.logger.log(
      `Starting async document processing for documentId: ${documentId}`,
      {
        correlationId,
        documentId,
        tenantId,
        fileType,
        processingStartTime: new Date().toISOString(),
      },
    );

    try {
      const response = await this.aiWorkerClient.processDocument(
        documentId,
        tenantId,
        filePath,
        fileType,
        correlationId,
      );

      const processingDuration = Date.now() - startTime;

      // CRITICAL: Update document status to 'completed' when AI Worker succeeds
      await this.prisma.document.update({
        where: { id: documentId },
        data: {
          processingStatus: 'completed',
          errorMessage: null, // Clear any previous error message
          updatedAt: new Date(),
        },
      });

      // MONITORING: Log successful completion with performance metrics
      this.logger.log(
        `Async document processing completed successfully for documentId: ${documentId}, status updated to 'completed', jobId: ${response.jobId}`,
        {
          correlationId,
          documentId,
          tenantId,
          jobId: response.jobId,
          processingDurationMs: processingDuration,
          processingEndTime: new Date().toISOString(),
        },
      );

      // PERFORMANCE METRICS: Track processing duration for monitoring
      if (processingDuration > 30000) {
        // Log if processing takes longer than 30 seconds
        this.logger.warn(
          `Document processing took longer than expected: ${processingDuration}ms for documentId: ${documentId}`,
          {
            correlationId,
            documentId,
            tenantId,
            processingDurationMs: processingDuration,
          },
        );
      }
    } catch (error) {
      const processingDuration = Date.now() - startTime;

      // MONITORING: Comprehensive error logging with context
      this.logger.error(
        `Async document processing failed for documentId: ${documentId} after ${processingDuration}ms`,
        {
          correlationId,
          documentId,
          tenantId,
          processingDurationMs: processingDuration,
          error: {
            message: error instanceof Error ? error.message : 'Unknown error',
            stack: error instanceof Error ? error.stack : undefined,
            name: error instanceof Error ? error.name : 'Unknown',
          },
          fileType,
          filePath,
        },
      );

      // Update document status to failed
      try {
        await this.prisma.document.update({
          where: { id: documentId },
          data: {
            processingStatus: 'failed',
            errorMessage: this.formatErrorMessage(error),
            updatedAt: new Date(),
          },
        });

        this.logger.error(
          `Document ${documentId} processing failed and status updated in database`,
          {
            documentId,
            tenantId,
            totalProcessingTimeMs: processingDuration,
            failureTime: new Date().toISOString(),
          },
        );
      } catch (updateError) {
        // CRITICAL: Log database update failures separately
        this.logger.error(
          `CRITICAL: Failed to update document status for failed processing - this is a data consistency issue`,
          {
            documentId,
            tenantId,
            originalError:
              error instanceof Error ? error.message : 'Unknown error',
            databaseError:
              updateError instanceof Error
                ? updateError.message
                : 'Unknown error',
            processingDurationMs: processingDuration,
          },
        );
      }
    }
  }

  /**
   * Format error message for database storage
   */
  private formatErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      // Limit error message length to avoid database constraints
      return error.message.substring(0, 500);
    }
    return 'Unknown processing error';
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

  async deleteDocument(
    documentId: string,
    tenantId: string,
  ): Promise<{ message: string }> {
    this.logger.log(`Deleting document ${documentId} for tenant ${tenantId}`);

    try {
      // 1. Find the document and verify tenant ownership
      const document = await this.prisma.document.findUnique({
        where: { id: documentId },
        select: {
          id: true,
          tenantId: true,
          filePath: true,
        },
      });

      if (!document) {
        throw new NotFoundException('Document not found');
      }

      // CRITICAL SECURITY: Verify document belongs to the requesting tenant
      if (document.tenantId !== tenantId) {
        this.logger.warn(
          `Tenant ${tenantId} attempted to delete document ${documentId} belonging to tenant ${document.tenantId}`,
        );
        throw new ForbiddenException(
          'You do not have permission to delete this document',
        );
      }

      // 2. Perform atomic transaction: delete document and decrement usage counter
      await this.prisma.$transaction(async (tx) => {
        // Delete the document (cascade delete will remove chunks via database constraints)
        await tx.document.delete({
          where: { id: documentId },
        });

        // Decrement the tenant's document usage counter
        await tx.tenantUsage.update({
          where: { tenantId },
          data: {
            documentsCount: {
              decrement: 1,
            },
          },
        });

        this.logger.log(
          `Document ${documentId} deleted and usage counter decremented for tenant ${tenantId}`,
        );
      });

      // 3. Delete physical file from filesystem (async, don't wait for success/failure)
      // Note: In tests, we'll expose this for testing purposes
      const fileDeletionPromise = this.deletePhysicalFile(
        document.filePath,
      ).catch((error) => {
        this.logger.error(
          `Failed to delete physical file ${document.filePath} for document ${documentId}`,
          error,
        );
        // Don't fail the operation if file deletion fails
      });

      const result = { message: 'Document deleted successfully' };

      // Expose the promise for testing (only in test environment)
      if (process.env.NODE_ENV === 'test') {
        (result as any)._fileDeletionPromise = fileDeletionPromise;
      }

      return result;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }

      this.logger.error(
        `Failed to delete document ${documentId} for tenant ${tenantId}`,
        error,
      );
      throw new InternalServerErrorException('Failed to delete document');
    }
  }

  private async deletePhysicalFile(filePath: string): Promise<void> {
    try {
      const absolutePath = join(process.cwd(), filePath);
      await fs.unlink(absolutePath);
      this.logger.log(`Physical file deleted: ${absolutePath}`);
    } catch (error) {
      // If file doesn't exist, that's okay - it might have been deleted already
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
      this.logger.log(`Physical file already deleted: ${filePath}`);
    }
  }
}
