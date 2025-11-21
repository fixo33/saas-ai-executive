import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  HttpStatus,
  HttpCode,
  Logger,
  Query,
  ValidationPipe,
  NotFoundException,
  ForbiddenException,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentsService } from './documents.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { DocumentLimitGuard } from '../../common/guards/document-limit.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { UserFromJwt } from '../auth/strategies/jwt.strategy';
import { GetDocumentsDto } from './dto/get-documents.dto';

@Controller('documents')
@UseGuards(JwtAuthGuard)
export class DocumentsController {
  private readonly logger = new Logger(DocumentsController.name);

  constructor(private readonly documentsService: DocumentsService) {}

  @Get()
  @Throttle('documents-polling', { limit: 60, ttl: 60000 })
  @HttpCode(HttpStatus.OK)
  async getDocuments(
    @CurrentUser() user: UserFromJwt,
    @Query() query: GetDocumentsDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.documentsService.findAll(user.tenantId, query);

    // Add header to guide client polling frequency (2 seconds for processing documents)
    response.set('X-Polling-Recommended-Interval', '2000');

    return result;
  }

  @Get('count')
  @HttpCode(HttpStatus.OK)
  async getDocumentCount(@CurrentUser() user: UserFromJwt) {
    return this.documentsService.count(user.tenantId);
  }

  @Post('upload')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(DocumentLimitGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 50 * 1024 * 1024, // 50MB
      },
    }),
  )
  async uploadDocument(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: UserFromJwt,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    // Upload document first
    const uploadResult = await this.documentsService.uploadDocument(
      file,
      user.tenantId,
    );

    // Trigger AI processing asynchronously (don't wait for it)
    this.documentsService.triggerProcessing(uploadResult.id).catch((error) => {
      // Log error but don't fail the upload
      this.logger.error(
        `Failed to trigger AI processing for document ${uploadResult.id}`,
        error instanceof Error ? error.stack : error,
      );
    });

    return uploadResult;
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async deleteDocument(
    @Param('id') documentId: string,
    @CurrentUser() user: UserFromJwt,
  ) {
    try {
      return await this.documentsService.deleteDocument(
        documentId,
        user.tenantId,
      );
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw new NotFoundException('Document not found');
      }
      if (error instanceof ForbiddenException) {
        throw new ForbiddenException(
          'You do not have permission to delete this document',
        );
      }
      throw error;
    }
  }
}
