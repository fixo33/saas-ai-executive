import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { AiWorkerClient } from './ai-worker.client';
import { PrismaModule } from '../../prisma/prisma.module';
import { UsageModule } from '../usage/usage.module';
import { DocumentLimitGuard } from '../../common/guards/document-limit.guard';

@Module({
  imports: [PrismaModule, HttpModule, UsageModule],
  controllers: [DocumentsController],
  providers: [DocumentsService, AiWorkerClient, DocumentLimitGuard],
  exports: [DocumentsService],
})
export class DocumentsModule {}
