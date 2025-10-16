import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { SSEService } from './sse.service';
import { AIWorkerClient } from './ai-worker.client';
import { PrismaService } from '../../prisma/prisma.service';
import { MessageLimitGuard } from '../../common/guards/message-limit.guard';
import { SubscriptionModule } from '../subscription/subscription.module';
import { UsageModule } from '../usage/usage.module';

@Module({
  imports: [ConfigModule, SubscriptionModule, UsageModule],
  controllers: [ChatController],
  providers: [
    ChatService,
    SSEService,
    AIWorkerClient,
    PrismaService,
    MessageLimitGuard,
  ],
  exports: [ChatService],
})
export class ChatModule {}
