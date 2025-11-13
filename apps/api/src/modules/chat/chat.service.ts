import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AIWorkerClient, StreamEvent } from './ai-worker.client';
import { UsageService } from '../usage/usage.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import {
  ChatSessionResponseDto,
  ChatSessionWithStatsResponseDto,
  ChatMessageResponseDto,
  GetMessagesResponseDto,
  GetSessionsResponseDto,
} from './dto/chat-response.dto';
import { StreamChatDto } from './dto/stream-chat.dto';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly aiWorkerClient: AIWorkerClient,
    private readonly usageService: UsageService,
  ) {}

  async createSession(
    tenantId: string,
    userId: string,
    dto: CreateSessionDto,
  ): Promise<ChatSessionResponseDto> {
    const title = dto.title || 'New Conversation';

    const session = await this.prisma.chatSession.create({
      data: {
        tenantId,
        userId,
        title,
      },
    });

    return {
      id: session.id,
      title: session.title,
      created_at: session.createdAt,
      updated_at: session.updatedAt,
    };
  }

  async getSessions(
    tenantId: string,
    userId: string,
  ): Promise<ChatSessionResponseDto[]> {
    const sessions = await this.prisma.chatSession.findMany({
      where: {
        tenantId,
        userId,
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    return sessions.map((session) => ({
      id: session.id,
      title: session.title,
      created_at: session.createdAt,
      updated_at: session.updatedAt,
    }));
  }

  async getAllSessionsWithStats(
    tenantId: string,
    userId: string,
  ): Promise<GetSessionsResponseDto> {
    const sessions = await this.prisma.chatSession.findMany({
      where: {
        tenantId,
        userId,
      },
      orderBy: {
        updatedAt: 'desc',
      },
      include: {
        _count: {
          select: {
            messages: true,
          },
        },
        messages: {
          take: 1,
          orderBy: {
            createdAt: 'desc',
          },
          select: {
            content: true,
          },
        },
      },
    });

    const sessionsWithStats = sessions.map((session) => ({
      id: session.id,
      title: session.title,
      message_count: session._count.messages,
      last_message_preview:
        session.messages[0]?.content.substring(0, 50) || null,
      created_at: session.createdAt,
      updated_at: session.updatedAt,
    }));

    return {
      sessions: sessionsWithStats,
    };
  }

  async createMessage(
    sessionId: string,
    tenantId: string,
    userId: string,
    dto: CreateMessageDto,
  ): Promise<ChatMessageResponseDto> {
    // First verify the session belongs to the tenant
    const session = await this.prisma.chatSession.findFirst({
      where: {
        id: sessionId,
        tenantId,
      },
    });

    if (!session) {
      throw new ForbiddenException('Session does not belong to this tenant');
    }

    // Handle audio file if provided
    let content = dto.content;
    let inputType = dto.input_type || 'text';
    let audioFileId = dto.audio_file_id;
    let confidence = dto.confidence;

    // If audioFileId is provided, fetch the transcription
    if (audioFileId && inputType === 'audio') {
      const audioFile = await this.prisma.audioFile.findFirst({
        where: {
          id: audioFileId,
          userId, // Ensure user owns the audio file
          sessionId, // Ensure audio file belongs to this session
        },
      });

      if (!audioFile) {
        throw new ForbiddenException('Audio file not found or access denied');
      }

      if (!audioFile.transcription) {
        throw new ForbiddenException('Audio transcription not available');
      }

      content = audioFile.transcription;
      confidence = audioFile.confidence || undefined;

      this.logger.log(`Message created from audio transcription: ${audioFileId}`);
    }

    // Create message and update session timestamp in a transaction
    const result = await this.prisma.$transaction(async (tx) => {
      const message = await tx.chatMessage.create({
        data: {
          sessionId,
          role: dto.role,
          content,
          inputType,
          audioFileId,
          confidence,
          citations: (dto.citations as any) || undefined,
        },
      });

      // Update session's updated_at timestamp
      await tx.chatSession.update({
        where: { id: sessionId },
        data: { updatedAt: new Date() },
      });

      return message;
    });

    // Increment usage counters for user messages only (not assistant messages)
    if (dto.role === 'user') {
      try {
        // Fetch user to determine subscription status
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          select: { subscriptionStatus: true },
        });

        if (user) {
          // Determine plan type for counter logic
          const planType =
            user.subscriptionStatus === 'active' ? 'active' : 'trial';

          // Increment appropriate counters
          await this.usageService.incrementMessageCounters(tenantId, planType);
        }
      } catch (counterError) {
        this.logger.error(
          `Failed to increment message counters for tenant ${tenantId} after successful message save`,
          counterError,
        );
        // Don't fail the message creation, just log the error
      }
    }

    return {
      id: result.id,
      role: result.role,
      content: result.content,
      citations: result.citations as any[] | undefined,
      created_at: result.createdAt,
    };
  }

  async getMessages(
    sessionId: string,
    tenantId: string,
  ): Promise<GetMessagesResponseDto> {
    // First verify the session belongs to the tenant
    const session = await this.prisma.chatSession.findFirst({
      where: {
        id: sessionId,
        tenantId,
      },
    });

    if (!session) {
      throw new ForbiddenException('Session does not belong to this tenant');
    }

    const messages = await this.prisma.chatMessage.findMany({
      where: {
        sessionId,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return {
      messages: messages.map((message) => ({
        id: message.id,
        role: message.role,
        content: message.content,
        citations: message.citations as any[] | undefined,
        created_at: message.createdAt,
      })),
    };
  }

  async deleteSession(sessionId: string, tenantId: string): Promise<void> {
    // Verify session exists and belongs to tenant
    const session = await this.prisma.chatSession.findFirst({
      where: {
        id: sessionId,
        tenantId,
      },
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    // Delete session (cascade delete will remove messages automatically)
    await this.prisma.chatSession.delete({
      where: {
        id: sessionId,
      },
    });
  }

  async updateSession(
    sessionId: string,
    tenantId: string,
    dto: UpdateSessionDto,
  ): Promise<ChatSessionResponseDto> {
    // Verify session exists and belongs to tenant
    const session = await this.prisma.chatSession.findFirst({
      where: {
        id: sessionId,
        tenantId,
      },
    });

    if (!session) {
      throw new NotFoundException('Session not found');
    }

    const updatedSession = await this.prisma.chatSession.update({
      where: {
        id: sessionId,
      },
      data: {
        title: dto.title,
      },
    });

    return {
      id: updatedSession.id,
      title: updatedSession.title,
      created_at: updatedSession.createdAt,
      updated_at: updatedSession.updatedAt,
    };
  }

  /**
   * Stream chat response with real-time content generation
   *
   * @param dto Streaming chat request
   * @param tenantId Tenant ID for data isolation
   * @param correlationId Request correlation ID
   * @returns Async iterator of stream events
   */
  async *streamChatResponse(
    dto: StreamChatDto,
    tenantId: string,
    correlationId?: string,
  ): AsyncGenerator<StreamEvent> {
    const effectiveCorrelationId = correlationId || `chat_stream_${Date.now()}`;

    this.logger.log(`Starting streaming chat response`, {
      correlationId: effectiveCorrelationId,
      tenantId,
      sessionId: dto.session_id,
      language: dto.language,
      contentLength: dto.content.length,
      groupIdsCount: dto.group_ids?.length || 0,
    });

    // Step 1: Validate session belongs to tenant
    const session = await this.prisma.chatSession.findFirst({
      where: {
        id: dto.session_id,
        tenantId,
      },
    });

    if (!session) {
      throw new ForbiddenException('Session does not belong to this tenant');
    }

    // Step 1b: Retrieve conversation history for context (Bug #12 fix)
    const chatHistory = await this.getMessages(dto.session_id, tenantId);

    // Convert to format expected by AI Worker
    const historyMessages = chatHistory.messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    this.logger.log(`Retrieved conversation history`, {
      correlationId: effectiveCorrelationId,
      messageCount: historyMessages.length,
    });

    // Step 2: Save user ChatMessage to database immediately
    const userMessageDto: CreateMessageDto = {
      session_id: dto.session_id,
      role: 'user',
      content: dto.content,
      input_type: dto.input_type || 'text',
      audio_file_id: dto.audio_file_id,
      confidence: dto.confidence,
    };
    await this.createMessage(
      dto.session_id,
      tenantId,
      session.userId,
      userMessageDto,
    );

    // Step 3: Call AIWorkerClient.streamGenerate with stream=true
    // Buffer content deltas and citations in memory
    let fullResponse = '';
    const citations: any[] = [];
    const language = dto.language || 'es'; // Default to Spanish if not specified

    try {
      for await (const event of this.aiWorkerClient.streamGenerate(
        {
          query_text: dto.content,
          tenant_id: tenantId,
          language,
          session_id: dto.session_id,
          group_ids: dto.group_ids, // 🆕 Epic 7: Pass selected groups to AI worker
          chat_history: historyMessages, // 🆕 Bug #12: Pass conversation history for context
          stream: true,
        },
        effectiveCorrelationId,
      )) {
        // Step 4: Yield events to controller for SSE streaming to client
        yield event;

        // Buffer content and citations for database save
        if (event.type === 'content' && event.delta) {
          fullResponse += event.delta;
        } else if (event.type === 'citation') {
          citations.push({
            document_id: event.document_id,
            document_name: event.document_name,
            group_id: event.group_id, // 🆕 Epic 7: Include group information
            group_name: event.group_name, // 🆕 Epic 7: Include group name
            group_color: event.group_color, // 🆕 Epic 7: Include group color
            chunk_content: event.chunk_content,
            relevance_score: event.relevance_score,
          });
        } else if (event.type === 'done') {
          // Step 5: Save assistant ChatMessage to database after streaming completes
          const assistantMessageDto: CreateMessageDto = {
            session_id: dto.session_id,
            role: 'assistant',
            content: fullResponse,
            citations: citations.length > 0 ? (citations as any) : undefined,
          };
          await this.createMessage(
            dto.session_id,
            tenantId,
            session.userId,
            assistantMessageDto,
          );

          this.logger.log(
            `Streaming chat response completed and saved to database`,
            {
              correlationId: effectiveCorrelationId,
              tenantId,
              sessionId: dto.session_id,
              responseLength: fullResponse.length,
              citationCount: citations.length,
            },
          );
        } else if (event.type === 'error') {
          this.logger.error(`Error received from AI worker during streaming`, {
            correlationId: effectiveCorrelationId,
            errorCode: event.code,
            errorMessage: event.message,
          });
        }
      }
    } catch (error) {
      this.logger.error(`Streaming chat response failed`, {
        correlationId: effectiveCorrelationId,
        tenantId,
        sessionId: dto.session_id,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
      });

      // Handle errors: Send error event to client
      yield {
        type: 'error',
        code: 'STREAMING_ERROR',
        message:
          error instanceof Error ? error.message : 'Unknown streaming error',
      };

      // Optionally: Rollback user message if streaming fails
      // For now, we keep the user message for transparency
    }
  }
}
