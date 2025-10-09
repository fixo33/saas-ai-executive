import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { CreateMessageDto } from './dto/create-message.dto';
import { ChatSessionResponseDto, ChatMessageResponseDto, GetMessagesResponseDto } from './dto/chat-response.dto';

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
      include: {
        _count: {
          select: {
            messages: true,
          },
        },
      },
    });

    return sessions.map(session => ({
      id: session.id,
      title: session.title,
      created_at: session.createdAt,
      updated_at: session.updatedAt,
    }));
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
}