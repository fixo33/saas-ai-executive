import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { SSEService } from './sse.service';
import { AIWorkerClient } from './ai-worker.client';
import { AudioController } from './controllers/audio.controller';
import { AudioService } from './services/audio.service';
import { WhisperClient } from './services/whisper.client';
import { AudioCleanupService } from './services/audio-cleanup.service';
import { AudioCacheService } from './services/audio-cache.service';
import { PrismaService } from '../../prisma/prisma.service';
import { MessageLimitGuard } from '../../common/guards/message-limit.guard';
import { SubscriptionModule } from '../subscription/subscription.module';
import { UsageModule } from '../usage/usage.module';

@Module({
  imports: [
    ConfigModule,
    SubscriptionModule,
    UsageModule,
    ThrottlerModule.forRoot([{
      ttl: 60000, // 1 minute
      limit: 10,  // 10 requests per minute for audio uploads
    }]),
    ScheduleModule.forRoot(),
  ],
  controllers: [ChatController, AudioController],
  providers: [
    ChatService,
    SSEService,
    AIWorkerClient,
    AudioService,
    WhisperClient,
    AudioCleanupService,
    AudioCacheService,
    PrismaService,
    MessageLimitGuard,
  ],
  exports: [ChatService, AudioService],
})
export class ChatModule {}
