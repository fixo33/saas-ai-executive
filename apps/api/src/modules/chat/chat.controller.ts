import {
  Controller,
  Post,
  Get,
  Delete,
  Patch,
  Param,
  Body,
  UseGuards,
  HttpStatus,
  HttpCode,
  Res,
  Logger,
} from '@nestjs/common';
import { Throttle, SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { SubscriptionGuard } from '../../common/guards/subscription.guard';
import { MessageLimitGuard } from '../../common/guards/message-limit.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import type { UserFromJwt } from '../../modules/auth/strategies/jwt.strategy';
import { ChatService } from './chat.service';
import { SSEService } from './sse.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { StreamChatDto } from './dto/stream-chat.dto';
import { ChatSessionResponseDto, ChatMessageResponseDto, GetMessagesResponseDto, GetSessionsResponseDto } from './dto/chat-response.dto';

@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  private readonly logger = new Logger(ChatController.name);

  constructor(
    private readonly chatService: ChatService,
    private readonly sseService: SSEService
  ) {}

  @Post('sessions')
  @UseGuards(SubscriptionGuard)
  @HttpCode(HttpStatus.CREATED)
  async createSession(
    @CurrentTenant() tenantId: string,
    @CurrentUser() user: UserFromJwt,
    @Body() dto: CreateSessionDto,
  ): Promise<ChatSessionResponseDto> {
    return this.chatService.createSession(tenantId, user.userId, dto);
  }

  @Get('sessions')
  @SkipThrottle()
  async getSessions(
    @CurrentTenant() tenantId: string,
    @CurrentUser() user: UserFromJwt,
  ): Promise<GetSessionsResponseDto> {
    return this.chatService.getAllSessionsWithStats(tenantId, user.userId);
  }

  @Post('messages')
  @HttpCode(HttpStatus.CREATED)
  async createMessage(
    @CurrentTenant() tenantId: string,
    @CurrentUser() user: UserFromJwt,
    @Body() dto: CreateMessageDto,
  ): Promise<ChatMessageResponseDto> {
    return this.chatService.createMessage(dto.session_id, tenantId, user.userId, dto);
  }

  @Get('sessions/:id/messages')
  @SkipThrottle()
  async getMessages(
    @Param('id') sessionId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<GetMessagesResponseDto> {
    return this.chatService.getMessages(sessionId, tenantId);
  }

  @Delete('sessions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteSession(
    @Param('id') sessionId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<void> {
    return this.chatService.deleteSession(sessionId, tenantId);
  }

  @Patch('sessions/:id')
  async updateSession(
    @Param('id') sessionId: string,
    @CurrentTenant() tenantId: string,
    @Body() dto: UpdateSessionDto,
  ): Promise<ChatSessionResponseDto> {
    return this.chatService.updateSession(sessionId, tenantId, dto);
  }

  @Post('stream')
  @UseGuards(SubscriptionGuard, MessageLimitGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async streamChat(
    @CurrentTenant() tenantId: string,
    @CurrentUser() user: UserFromJwt,
    @Body() dto: StreamChatDto,
    @Res() response: Response,
  ): Promise<void> {
    const correlationId = `chat_stream_${Date.now()}_${user.userId}`;

    this.logger.log(
      `POST /api/chat/stream request received`,
      {
        correlationId,
        tenantId,
        userId: user.userId,
        sessionId: dto.session_id,
        language: dto.language,
        contentLength: dto.content.length
      }
    );

    try {
      // Set SSE headers
      response.setHeader('Content-Type', 'text/event-stream');
      response.setHeader('Cache-Control', 'no-cache');
      response.setHeader('Connection', 'keep-alive');
      response.setHeader('Access-Control-Allow-Origin', '*');
      response.setHeader('Access-Control-Allow-Headers', 'Cache-Control');

      // Send connection established event
      response.write(this.sseService.createConnectionEvent(correlationId));

      // Start streaming from ChatService
      const streamGenerator = this.chatService.streamChatResponse(
        dto,
        tenantId,
        correlationId
      );

      // Pipe stream events to response
      for await (const event of streamGenerator) {
        const sseEvent = this.sseService.formatEvent(event);
        response.write(sseEvent);
      }

      // Send completion event
      response.write(this.sseService.createCompletionEvent());

      this.logger.log(
        `Streaming chat completed successfully`,
        { correlationId, tenantId, sessionId: dto.session_id }
      );

      response.end();
    } catch (error) {
      this.logger.error(
        `Streaming chat failed`,
        {
          correlationId,
          tenantId,
          sessionId: dto.session_id,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined
        }
      );

      // Send error event before closing
      const errorEvent = this.sseService.formatEvent({
        type: 'error',
        code: 'STREAMING_ERROR',
        message: error instanceof Error ? error.message : 'Unknown streaming error'
      });

      response.write(errorEvent);
      response.end();
    }
  }
}