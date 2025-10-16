import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { PrismaService } from '../../prisma/prisma.service';
import { UsageService } from '../usage/usage.service';
import { AIWorkerClient } from './ai-worker.client';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

describe('ChatService', () => {
  let service: ChatService;
  let prisma: PrismaService;

  const mockPrisma = {
    chatSession: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    chatMessage: {
      create: jest.fn(),
      findMany: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockUsageService = {
    incrementMessageCounters: jest.fn().mockResolvedValue(undefined),
  };

  const mockAIWorkerClient = {
    streamGenerate: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
        {
          provide: UsageService,
          useValue: mockUsageService,
        },
        {
          provide: AIWorkerClient,
          useValue: mockAIWorkerClient,
        },
      ],
    }).compile();

    service = module.get<ChatService>(ChatService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createSession', () => {
    it('should create a session with provided title', async () => {
      const tenantId = 'tenant-123';
      const userId = 'user-123';
      const dto = { title: 'Test Session' };

      const mockSession = {
        id: 'session-123',
        title: 'Test Session',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.chatSession.create.mockResolvedValue(mockSession as any);

      const result = await service.createSession(tenantId, userId, dto);

      expect(mockPrisma.chatSession.create).toHaveBeenCalledWith({
        data: {
          tenantId,
          userId,
          title: 'Test Session',
        },
      });

      expect(result).toEqual({
        id: 'session-123',
        title: 'Test Session',
        created_at: mockSession.createdAt,
        updated_at: mockSession.updatedAt,
      });
    });

    it('should create a session with default title when not provided', async () => {
      const tenantId = 'tenant-123';
      const userId = 'user-123';
      const dto = {};

      const mockSession = {
        id: 'session-123',
        title: 'New Conversation',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.chatSession.create.mockResolvedValue(mockSession as any);

      const result = await service.createSession(tenantId, userId, dto);

      expect(mockPrisma.chatSession.create).toHaveBeenCalledWith({
        data: {
          tenantId,
          userId,
          title: 'New Conversation',
        },
      });

      expect(result.title).toBe('New Conversation');
    });
  });

  describe('getSessions', () => {
    it('should return sessions ordered by updated_at DESC', async () => {
      const tenantId = 'tenant-123';
      const userId = 'user-123';

      const mockSessions = [
        {
          id: 'session-2',
          title: 'Session 2',
          createdAt: new Date('2023-01-01'),
          updatedAt: new Date('2023-01-02'),
        },
        {
          id: 'session-1',
          title: 'Session 1',
          createdAt: new Date('2023-01-01'),
          updatedAt: new Date('2023-01-01'),
        },
      ];

      mockPrisma.chatSession.findMany.mockResolvedValue(mockSessions as any);

      const result = await service.getSessions(tenantId, userId);

      expect(mockPrisma.chatSession.findMany).toHaveBeenCalledWith({
        where: {
          tenantId,
          userId,
        },
        orderBy: {
          updatedAt: 'desc',
        },
      });

      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('session-2'); // Most recent first
    });
  });

  describe('createMessage', () => {
    it('should create message and update session timestamp', async () => {
      const sessionId = 'session-123';
      const tenantId = 'tenant-123';
      const userId = 'user-123';
      const dto = {
        session_id: sessionId,
        role: 'user' as const,
        content: 'Hello world',
        citations: [
          {
            document_id: 'doc-1',
            document_name: 'Document 1',
            chunk_content: 'Chunk content',
            relevance_score: 0.9,
          },
        ],
      };

      const mockSession = {
        id: sessionId,
        userId,
        tenantId,
      };

      const mockMessage = {
        id: 'message-123',
        sessionId,
        role: 'user',
        content: 'Hello world',
        citations: dto.citations,
        createdAt: new Date(),
      };

      const mockUser = {
        id: userId,
        subscription_status: 'trial',
      };

      // Mock session verification
      mockPrisma.chatSession.findFirst.mockResolvedValue(mockSession as any);

      // Mock user fetch
      mockPrisma.user.findUnique.mockResolvedValue(mockUser as any);

      // Mock transaction
      mockPrisma.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrisma);
      });
      mockPrisma.chatMessage.create.mockResolvedValue(mockMessage as any);
      mockPrisma.chatSession.update.mockResolvedValue({} as any);

      const result = await service.createMessage(
        sessionId,
        tenantId,
        userId,
        dto,
      );

      expect(mockPrisma.chatSession.findFirst).toHaveBeenCalledWith({
        where: {
          id: sessionId,
          tenantId,
        },
      });

      expect(mockPrisma.chatMessage.create).toHaveBeenCalledWith({
        data: {
          sessionId,
          role: 'user',
          content: 'Hello world',
          citations: dto.citations,
        },
      });

      expect(result).toEqual({
        id: 'message-123',
        role: 'user',
        content: 'Hello world',
        citations: dto.citations,
        created_at: mockMessage.createdAt,
      });
    });

    it('should throw ForbiddenException when session does not belong to tenant', async () => {
      const sessionId = 'session-123';
      const tenantId = 'tenant-123';
      const userId = 'user-123';
      const dto = {
        session_id: sessionId,
        role: 'user' as const,
        content: 'Hello world',
      };

      mockPrisma.chatSession.findFirst.mockResolvedValue(null);

      await expect(
        service.createMessage(sessionId, tenantId, userId, dto),
      ).rejects.toThrow(ForbiddenException);

      expect(mockPrisma.chatSession.findFirst).toHaveBeenCalledWith({
        where: {
          id: sessionId,
          tenantId,
        },
      });
    });

    describe('UsageService Integration', () => {
      it('should call incrementMessageCounters for user messages with trial plan', async () => {
        const sessionId = 'session-123';
        const tenantId = 'tenant-123';
        const userId = 'user-123';
        const dto = {
          session_id: sessionId,
          role: 'user' as const,
          content: 'Hello world',
        };

        const mockSession = {
          id: sessionId,
          userId,
          tenantId,
        };

        const mockMessage = {
          id: 'message-123',
          sessionId,
          role: 'user',
          content: 'Hello world',
          createdAt: new Date(),
        };

        const mockUser = {
          id: userId,
          subscription_status: 'trial',
        };

        // Mock session verification
        mockPrisma.chatSession.findFirst.mockResolvedValue(mockSession as any);

        // Mock user fetch
        mockPrisma.user.findUnique.mockResolvedValue(mockUser as any);

        // Mock transaction
        mockPrisma.$transaction.mockImplementation(async (callback) => {
          return await callback(mockPrisma);
        });
        mockPrisma.chatMessage.create.mockResolvedValue(mockMessage as any);
        mockPrisma.chatSession.update.mockResolvedValue({} as any);

        const result = await service.createMessage(
          sessionId,
          tenantId,
          userId,
          dto,
        );

        // Verify counter increment was called with trial plan type
        expect(mockUsageService.incrementMessageCounters).toHaveBeenCalledWith(
          tenantId,
          'trial',
        );

        // Verify successful message creation
        expect(result).toEqual({
          id: 'message-123',
          role: 'user',
          content: 'Hello world',
          citations: undefined,
          created_at: mockMessage.createdAt,
        });
      });

      it('should call incrementMessageCounters for user messages with active plan', async () => {
        const sessionId = 'session-123';
        const tenantId = 'tenant-123';
        const userId = 'user-123';
        const dto = {
          session_id: sessionId,
          role: 'user' as const,
          content: 'Hello world',
        };

        const mockSession = {
          id: sessionId,
          userId,
          tenantId,
        };

        const mockMessage = {
          id: 'message-123',
          sessionId,
          role: 'user',
          content: 'Hello world',
          createdAt: new Date(),
        };

        const mockUser = {
          id: userId,
          subscription_status: 'active',
        };

        // Mock session verification
        mockPrisma.chatSession.findFirst.mockResolvedValue(mockSession as any);

        // Mock user fetch
        mockPrisma.user.findUnique.mockResolvedValue(mockUser as any);

        // Mock transaction
        mockPrisma.$transaction.mockImplementation(async (callback) => {
          return await callback(mockPrisma);
        });
        mockPrisma.chatMessage.create.mockResolvedValue(mockMessage as any);
        mockPrisma.chatSession.update.mockResolvedValue({} as any);

        const result = await service.createMessage(
          sessionId,
          tenantId,
          userId,
          dto,
        );

        // Verify counter increment was called with active plan type
        expect(mockUsageService.incrementMessageCounters).toHaveBeenCalledWith(
          tenantId,
          'active',
        );

        // Verify successful message creation
        expect(result).toEqual({
          id: 'message-123',
          role: 'user',
          content: 'Hello world',
          citations: undefined,
          created_at: mockMessage.createdAt,
        });
      });

      it('should NOT call incrementMessageCounters for assistant messages', async () => {
        const sessionId = 'session-123';
        const tenantId = 'tenant-123';
        const userId = 'user-123';
        const dto = {
          session_id: sessionId,
          role: 'assistant' as const,
          content: 'Hello! How can I help you?',
        };

        const mockSession = {
          id: sessionId,
          userId,
          tenantId,
        };

        const mockMessage = {
          id: 'message-123',
          sessionId,
          role: 'assistant',
          content: 'Hello! How can I help you?',
          createdAt: new Date(),
        };

        // Mock session verification
        mockPrisma.chatSession.findFirst.mockResolvedValue(mockSession as any);

        // Mock transaction (no user fetch needed for assistant messages)
        mockPrisma.$transaction.mockImplementation(async (callback) => {
          return await callback(mockPrisma);
        });
        mockPrisma.chatMessage.create.mockResolvedValue(mockMessage as any);
        mockPrisma.chatSession.update.mockResolvedValue({} as any);

        const result = await service.createMessage(
          sessionId,
          tenantId,
          userId,
          dto,
        );

        // Verify counter increment was NOT called for assistant messages
        expect(
          mockUsageService.incrementMessageCounters,
        ).not.toHaveBeenCalled();

        // Verify successful message creation
        expect(result).toEqual({
          id: 'message-123',
          role: 'assistant',
          content: 'Hello! How can I help you?',
          citations: undefined,
          created_at: mockMessage.createdAt,
        });
      });

      it('should handle counter increment errors gracefully', async () => {
        const sessionId = 'session-123';
        const tenantId = 'tenant-123';
        const userId = 'user-123';
        const dto = {
          session_id: sessionId,
          role: 'user' as const,
          content: 'Hello world',
        };

        const mockSession = {
          id: sessionId,
          userId,
          tenantId,
        };

        const mockMessage = {
          id: 'message-123',
          sessionId,
          role: 'user',
          content: 'Hello world',
          createdAt: new Date(),
        };

        const mockUser = {
          id: userId,
          subscription_status: 'trial',
        };

        // Mock session verification
        mockPrisma.chatSession.findFirst.mockResolvedValue(mockSession as any);

        // Mock user fetch
        mockPrisma.user.findUnique.mockResolvedValue(mockUser as any);

        // Mock transaction
        mockPrisma.$transaction.mockImplementation(async (callback) => {
          return await callback(mockPrisma);
        });
        mockPrisma.chatMessage.create.mockResolvedValue(mockMessage as any);
        mockPrisma.chatSession.update.mockResolvedValue({} as any);

        // Mock UsageService to throw error
        mockUsageService.incrementMessageCounters.mockRejectedValue(
          new Error('Database error'),
        );

        // Message creation should still succeed even though counter increment fails
        const result = await service.createMessage(
          sessionId,
          tenantId,
          userId,
          dto,
        );

        // Verify successful message creation despite counter increment failure
        expect(result).toEqual({
          id: 'message-123',
          role: 'user',
          content: 'Hello world',
          citations: undefined,
          created_at: mockMessage.createdAt,
        });

        // Verify counter increment was attempted
        expect(mockUsageService.incrementMessageCounters).toHaveBeenCalledWith(
          tenantId,
          'trial',
        );
      });

      it('should NOT increment counters if message creation fails', async () => {
        const sessionId = 'session-123';
        const tenantId = 'tenant-123';
        const userId = 'user-123';
        const dto = {
          session_id: sessionId,
          role: 'user' as const,
          content: 'Hello world',
        };

        const mockSession = {
          id: sessionId,
          userId,
          tenantId,
        };

        const mockUser = {
          id: userId,
          subscription_status: 'trial',
        };

        // Mock session verification
        mockPrisma.chatSession.findFirst.mockResolvedValue(mockSession as any);

        // Mock user fetch
        mockPrisma.user.findUnique.mockResolvedValue(mockUser as any);

        // Mock transaction to fail during message creation
        mockPrisma.$transaction.mockRejectedValue(new Error('Database error'));

        // Should reject and not increment counter
        await expect(
          service.createMessage(sessionId, tenantId, userId, dto),
        ).rejects.toThrow('Database error');

        // Ensure counter increment was NOT called
        expect(
          mockUsageService.incrementMessageCounters,
        ).not.toHaveBeenCalled();
      });
    });
  });

  describe('getMessages', () => {
    it('should return messages ordered by created_at ASC', async () => {
      const sessionId = 'session-123';
      const tenantId = 'tenant-123';

      const mockSession = {
        id: sessionId,
        tenantId,
      };

      const mockMessages = [
        {
          id: 'message-1',
          sessionId,
          role: 'user',
          content: 'Hello',
          citations: null,
          createdAt: new Date('2023-01-01T10:00:00Z'),
        },
        {
          id: 'message-2',
          sessionId,
          role: 'assistant',
          content: 'Hi there!',
          citations: [{ document_id: 'doc-1' }],
          createdAt: new Date('2023-01-01T10:01:00Z'),
        },
      ];

      mockPrisma.chatSession.findFirst.mockResolvedValue(mockSession as any);
      mockPrisma.chatMessage.findMany.mockResolvedValue(mockMessages as any);

      const result = await service.getMessages(sessionId, tenantId);

      expect(mockPrisma.chatSession.findFirst).toHaveBeenCalledWith({
        where: {
          id: sessionId,
          tenantId,
        },
      });

      expect(mockPrisma.chatMessage.findMany).toHaveBeenCalledWith({
        where: {
          sessionId,
        },
        orderBy: {
          createdAt: 'asc',
        },
      });

      expect(result.messages).toHaveLength(2);
      expect(result.messages[0].id).toBe('message-1'); // Oldest first
      expect(result.messages[1].id).toBe('message-2');
    });

    it('should throw ForbiddenException when session does not belong to tenant', async () => {
      const sessionId = 'session-123';
      const tenantId = 'tenant-123';

      mockPrisma.chatSession.findFirst.mockResolvedValue(null);

      await expect(service.getMessages(sessionId, tenantId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('getAllSessionsWithStats', () => {
    it('should return sessions with message count and last message preview', async () => {
      const tenantId = 'tenant-123';
      const userId = 'user-123';

      const mockSessions = [
        {
          id: 'session-1',
          title: 'Session 1',
          createdAt: new Date('2023-01-01'),
          updatedAt: new Date('2023-01-02'),
          _count: { messages: 5 },
          messages: [{ content: 'This is the last message in session 1' }],
        },
        {
          id: 'session-2',
          title: 'Session 2',
          createdAt: new Date('2023-01-01'),
          updatedAt: new Date('2023-01-01'),
          _count: { messages: 2 },
          messages: [
            {
              content:
                'This is the last message in session 2 with a very long content that should be truncated',
            },
          ],
        },
      ];

      mockPrisma.chatSession.findMany.mockResolvedValue(mockSessions as any);

      const result = await service.getAllSessionsWithStats(tenantId, userId);

      expect(mockPrisma.chatSession.findMany).toHaveBeenCalledWith({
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

      expect(result.sessions).toHaveLength(2);
      expect(result.sessions[0]).toEqual({
        id: 'session-1',
        title: 'Session 1',
        message_count: 5,
        last_message_preview: 'This is the last message in session 1',
        created_at: mockSessions[0].createdAt,
        updated_at: mockSessions[0].updatedAt,
      });
      expect(result.sessions[1].last_message_preview).toBe(
        'This is the last message in session 2 with a very ',
      ); // 50 chars
    });

    it('should return null last_message_preview for sessions with no messages', async () => {
      const tenantId = 'tenant-123';
      const userId = 'user-123';

      const mockSession = {
        id: 'session-1',
        title: 'Empty Session',
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-01'),
        _count: { messages: 0 },
        messages: [], // No messages
      };

      mockPrisma.chatSession.findMany.mockResolvedValue([mockSession] as any);

      const result = await service.getAllSessionsWithStats(tenantId, userId);

      expect(result.sessions[0].last_message_preview).toBeNull();
      expect(result.sessions[0].message_count).toBe(0);
    });
  });

  describe('deleteSession', () => {
    it('should delete session successfully', async () => {
      const sessionId = 'session-123';
      const tenantId = 'tenant-123';

      const mockSession = {
        id: sessionId,
        tenantId,
        title: 'Test Session',
      };

      mockPrisma.chatSession.findFirst.mockResolvedValue(mockSession as any);
      mockPrisma.chatSession.delete.mockResolvedValue({} as any);

      await service.deleteSession(sessionId, tenantId);

      expect(mockPrisma.chatSession.findFirst).toHaveBeenCalledWith({
        where: {
          id: sessionId,
          tenantId,
        },
      });

      expect(mockPrisma.chatSession.delete).toHaveBeenCalledWith({
        where: {
          id: sessionId,
        },
      });
    });

    it('should throw NotFoundException when session not found', async () => {
      const sessionId = 'session-123';
      const tenantId = 'tenant-123';

      mockPrisma.chatSession.findFirst.mockResolvedValue(null);

      await expect(service.deleteSession(sessionId, tenantId)).rejects.toThrow(
        NotFoundException,
      );

      expect(mockPrisma.chatSession.delete).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when session belongs to different tenant', async () => {
      const sessionId = 'session-123';
      const tenantId = 'tenant-123';

      mockPrisma.chatSession.findFirst.mockResolvedValue(null);

      await expect(service.deleteSession(sessionId, tenantId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateSession', () => {
    it('should update session title successfully', async () => {
      const sessionId = 'session-123';
      const tenantId = 'tenant-123';
      const dto = { title: 'Updated Title' };

      const mockSession = {
        id: sessionId,
        tenantId,
        title: 'Old Title',
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-02'),
      };

      const mockUpdatedSession = {
        ...mockSession,
        title: 'Updated Title',
        updatedAt: new Date('2023-01-03'),
      };

      mockPrisma.chatSession.findFirst.mockResolvedValue(mockSession as any);
      mockPrisma.chatSession.update.mockResolvedValue(
        mockUpdatedSession as any,
      );

      const result = await service.updateSession(sessionId, tenantId, dto);

      expect(mockPrisma.chatSession.findFirst).toHaveBeenCalledWith({
        where: {
          id: sessionId,
          tenantId,
        },
      });

      expect(mockPrisma.chatSession.update).toHaveBeenCalledWith({
        where: {
          id: sessionId,
        },
        data: {
          title: 'Updated Title',
        },
      });

      expect(result).toEqual({
        id: sessionId,
        title: 'Updated Title',
        created_at: mockSession.createdAt,
        updated_at: mockUpdatedSession.updatedAt,
      });
    });

    it('should throw NotFoundException when session not found', async () => {
      const sessionId = 'session-123';
      const tenantId = 'tenant-123';
      const dto = { title: 'Updated Title' };

      mockPrisma.chatSession.findFirst.mockResolvedValue(null);

      await expect(
        service.updateSession(sessionId, tenantId, dto),
      ).rejects.toThrow(NotFoundException);

      expect(mockPrisma.chatSession.update).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException when session belongs to different tenant', async () => {
      const sessionId = 'session-123';
      const tenantId = 'tenant-123';
      const dto = { title: 'Updated Title' };

      mockPrisma.chatSession.findFirst.mockResolvedValue(null);

      await expect(
        service.updateSession(sessionId, tenantId, dto),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
