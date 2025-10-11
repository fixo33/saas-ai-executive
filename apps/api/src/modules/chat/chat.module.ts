import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { SSEService } from './sse.service';
import { AIWorkerClient } from './ai-worker.client';
import { PrismaService } from '../../prisma/prisma.service';
import { SubscriptionModule } from '../subscription/subscription.module';

@Module({
  imports: [ConfigModule, SubscriptionModule],
  controllers: [ChatController],
  providers: [ChatService, SSEService, AIWorkerClient, PrismaService],
  exports: [ChatService],
})
export class ChatModule {}