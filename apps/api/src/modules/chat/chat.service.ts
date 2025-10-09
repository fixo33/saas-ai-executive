import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { CreateMessageDto } from './dto/create-message.dto';
import { UpdateSessionDto } from './dto/update-session.dto';
import { ChatSessionResponseDto, ChatSessionWithStatsResponseDto, ChatMessageResponseDto, GetMessagesResponseDto, GetSessionsResponseDto } from './dto/chat-response.dto';

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async createSession(tenantId: string, userId: string, dto: CreateSessionDto): Promise<ChatSessionResponseDto> {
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

  async getSessions(tenantId: string, userId: string): Promise<ChatSessionResponseDto[]> {
    const sessions = await this.prisma.chatSession.findMany({
      where: {
        tenantId,
        userId,
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    return sessions.map(session => ({
      id: session.id,
      title: session.title,
      created_at: session.createdAt,
      updated_at: session.updatedAt,
    }));
  }

  async getAllSessionsWithStats(tenantId: string, userId: string): Promise<GetSessionsResponseDto> {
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

    const sessionsWithStats = sessions.map(session => ({
      id: session.id,
      title: session.title,
      message_count: session._count.messages,
      last_message_preview: session.messages[0]?.content.substring(0, 50) || null,
      created_at: session.createdAt,
      updated_at: session.updatedAt,
    }));

    return {
      sessions: sessionsWithStats,
    };
  }

  async createMessage(sessionId: string, tenantId: string, dto: CreateMessageDto): Promise<ChatMessageResponseDto> {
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

    // Create message and update session timestamp in a transaction
    const result = await this.prisma.$transaction(async (tx) => {
      const message = await tx.chatMessage.create({
        data: {
          sessionId,
          role: dto.role,
          content: dto.content,
          citations: dto.citations || undefined,
        },
      });

      // Update session's updated_at timestamp
      await tx.chatSession.update({
        where: { id: sessionId },
        data: { updatedAt: new Date() },
      });

      return message;
    });

    return {
      id: result.id,
      role: result.role,
      content: result.content,
      citations: result.citations as any[] | undefined,
      created_at: result.createdAt,
    };
  }

  async getMessages(sessionId: string, tenantId: string): Promise<GetMessagesResponseDto> {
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
      messages: messages.map(message => ({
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

  async updateSession(sessionId: string, tenantId: string, dto: UpdateSessionDto): Promise<ChatSessionResponseDto> {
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
}