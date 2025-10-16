import { Test, TestingModule } from '@nestjs/testing';
import { ChatService } from './chat.service';
import { UsageService } from '../usage/usage.service';
import { PrismaService } from '../../prisma/prisma.service';
import { AIWorkerClient } from './ai-worker.client';
import { ForbiddenException } from '@nestjs/common';

// Set test environment
process.env.NODE_ENV = 'test';

describe('Chat Integration Tests', () => {
  let chatService: ChatService;
  let usageService: UsageService;
  let prismaService: PrismaService;

  const mockTenantId = 'integration-test-tenant';
  const mockUserId = 'integration-test-user';

  const mockPrismaService = {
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
    getCurrentUsage: jest.fn().mockResolvedValue({
      documents_count: 0,
      messages_this_month: 0,
      messages_total: 0,
      limits: {
        max_documents: 10,
        max_messages_per_month: 50,
      },
      plan_type: 'trial',
      usage_reset_date: new Date(),
      last_message_at: null,
    }),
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
          useValue: mockPrismaService,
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

    chatService = module.get<ChatService>(ChatService);
    usageService = module.get<UsageService>(UsageService);
    prismaService = module.get<PrismaService>(PrismaService);

    // Reset all mocks before each test
    jest.clearAllMocks();
  });

  describe('Chat Message Flow Integration', () => {
    it('should complete full chat workflow with counter increment for trial user', async () => {
      // Step 1: Create a chat session
      const mockSession = {
        id: 'session-123',
        tenantId: mockTenantId,
        userId: mockUserId,
        title: 'Test Session',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.chatSession.create.mockResolvedValue(mockSession);

      const createSessionDto = { title: 'Test Session' };
      const session = await chatService.createSession(
        mockTenantId,
        mockUserId,
        createSessionDto,
      );

      expect(session).toBeDefined();
      expect(session.id).toBe('session-123');
      expect(session.title).toBe('Test Session');

      expect(mockPrismaService.chatSession.create).toHaveBeenCalledWith({
        data: {
          tenantId: mockTenantId,
          userId: mockUserId,
          title: 'Test Session',
        },
      });

      // Step 2: Send a user message
      const mockUserMessage = {
        id: 'message-123',
        sessionId: 'session-123',
        role: 'user',
        content: 'Hello, how are you?',
        createdAt: new Date(),
      };

      const mockUser = {
        id: mockUserId,
        subscription_status: 'trial',
      };

      // Mock session verification
      mockPrismaService.chatSession.findFirst.mockResolvedValue({
        id: 'session-123',
        tenantId: mockTenantId,
        userId: mockUserId,
      });

      // Mock user fetch
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      // Mock transaction
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });
      mockPrismaService.chatMessage.create.mockResolvedValue(mockUserMessage);
      mockPrismaService.chatSession.update.mockResolvedValue({});

      const userMessageDto = {
        session_id: 'session-123',
        role: 'user' as const,
        content: 'Hello, how are you?',
      };

      const userMessage = await chatService.createMessage(
        'session-123',
        mockTenantId,
        mockUserId,
        userMessageDto,
      );

      expect(userMessage).toBeDefined();
      expect(userMessage.id).toBe('message-123');
      expect(userMessage.role).toBe('user');
      expect(userMessage.content).toBe('Hello, how are you?');

      // Verify usage counter was incremented with trial plan type
      expect(mockUsageService.incrementMessageCounters).toHaveBeenCalledWith(
        mockTenantId,
        'trial',
      );

      // Step 3: Send an assistant message (should not increment counter)
      const mockAssistantMessage = {
        id: 'message-124',
        sessionId: 'session-123',
        role: 'assistant',
        content: 'I am doing well, thank you!',
        createdAt: new Date(),
      };

      mockPrismaService.chatMessage.create.mockResolvedValue(
        mockAssistantMessage,
      );

      const assistantMessageDto = {
        session_id: 'session-123',
        role: 'assistant' as const,
        content: 'I am doing well, thank you!',
      };

      const assistantMessage = await chatService.createMessage(
        'session-123',
        mockTenantId,
        mockUserId,
        assistantMessageDto,
      );

      expect(assistantMessage).toBeDefined();
      expect(assistantMessage.id).toBe('message-124');
      expect(assistantMessage.role).toBe('assistant');
      expect(assistantMessage.content).toBe('I am doing well, thank you!');

      // Verify usage counter was NOT called for assistant message
      expect(mockUsageService.incrementMessageCounters).toHaveBeenCalledTimes(
        1,
      ); // Only called once for user message

      // Step 4: Send another user message
      const mockUserMessage2 = {
        id: 'message-125',
        sessionId: 'session-123',
        role: 'user',
        content: 'What can you help me with?',
        createdAt: new Date(),
      };

      mockPrismaService.chatMessage.create.mockResolvedValue(mockUserMessage2);

      const userMessageDto2 = {
        session_id: 'session-123',
        role: 'user' as const,
        content: 'What can you help me with?',
      };

      const userMessage2 = await chatService.createMessage(
        'session-123',
        mockTenantId,
        mockUserId,
        userMessageDto2,
      );

      expect(userMessage2).toBeDefined();
      expect(userMessage2.id).toBe('message-125');
      expect(userMessage2.role).toBe('user');
      expect(userMessage2.content).toBe('What can you help me with?');

      // Verify usage counter was called again for second user message
      expect(mockUsageService.incrementMessageCounters).toHaveBeenCalledTimes(
        2,
      );
    });

    it('should complete full chat workflow with counter increment for premium user', async () => {
      // Step 1: Create a chat session
      const mockSession = {
        id: 'session-123',
        tenantId: mockTenantId,
        userId: mockUserId,
        title: 'Premium Test Session',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.chatSession.create.mockResolvedValue(mockSession);

      const createSessionDto = { title: 'Premium Test Session' };
      const session = await chatService.createSession(
        mockTenantId,
        mockUserId,
        createSessionDto,
      );

      expect(session).toBeDefined();
      expect(session.id).toBe('session-123');
      expect(session.title).toBe('Premium Test Session');

      // Step 2: Send a user message from premium user
      const mockUserMessage = {
        id: 'message-123',
        sessionId: 'session-123',
        role: 'user',
        content: 'Hello, I am a premium user',
        createdAt: new Date(),
      };

      const mockPremiumUser = {
        id: mockUserId,
        subscription_status: 'active', // Premium user
      };

      // Mock session verification
      mockPrismaService.chatSession.findFirst.mockResolvedValue({
        id: 'session-123',
        tenantId: mockTenantId,
        userId: mockUserId,
      });

      // Mock user fetch
      mockPrismaService.user.findUnique.mockResolvedValue(mockPremiumUser);

      // Mock transaction
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });
      mockPrismaService.chatMessage.create.mockResolvedValue(mockUserMessage);
      mockPrismaService.chatSession.update.mockResolvedValue({});

      const userMessageDto = {
        session_id: 'session-123',
        role: 'user' as const,
        content: 'Hello, I am a premium user',
      };

      const userMessage = await chatService.createMessage(
        'session-123',
        mockTenantId,
        mockUserId,
        userMessageDto,
      );

      expect(userMessage).toBeDefined();
      expect(userMessage.id).toBe('message-123');
      expect(userMessage.role).toBe('user');
      expect(userMessage.content).toBe('Hello, I am a premium user');

      // Verify usage counter was incremented with active plan type (premium user)
      expect(mockUsageService.incrementMessageCounters).toHaveBeenCalledWith(
        mockTenantId,
        'active',
      );
    });

    it('should not increment counters when session does not belong to tenant', async () => {
      // Step 1: Try to send a message to a session that doesn't belong to the tenant
      mockPrismaService.chatSession.findFirst.mockResolvedValue(null);

      const userMessageDto = {
        session_id: 'unauthorized-session',
        role: 'user' as const,
        content: 'This should fail',
      };

      await expect(
        chatService.createMessage(
          'unauthorized-session',
          mockTenantId,
          mockUserId,
          userMessageDto,
        ),
      ).rejects.toThrow(ForbiddenException);

      // Verify usage counter was NOT called
      expect(mockUsageService.incrementMessageCounters).not.toHaveBeenCalled();

      // Verify message creation was NOT attempted
      expect(mockPrismaService.chatMessage.create).not.toHaveBeenCalled();
    });

    it('should handle counter increment failure gracefully', async () => {
      // Step 1: Create a chat session
      const mockSession = {
        id: 'session-123',
        tenantId: mockTenantId,
        userId: mockUserId,
        title: 'Test Session',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.chatSession.create.mockResolvedValue(mockSession);

      const createSessionDto = { title: 'Test Session' };
      await chatService.createSession(
        mockTenantId,
        mockUserId,
        createSessionDto,
      );

      // Step 2: Mock session verification
      mockPrismaService.chatSession.findFirst.mockResolvedValue({
        id: 'session-123',
        tenantId: mockTenantId,
        userId: mockUserId,
      });

      // Mock user fetch
      mockPrismaService.user.findUnique.mockResolvedValue({
        id: mockUserId,
        subscription_status: 'trial',
      });

      // Mock transaction
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });

      // Mock UsageService to throw an error
      mockUsageService.incrementMessageCounters.mockRejectedValueOnce(
        new Error('Database connection failed'),
      );

      const mockUserMessage = {
        id: 'message-123',
        sessionId: 'session-123',
        role: 'user',
        content: 'Hello, even if counter fails',
        createdAt: new Date(),
      };

      mockPrismaService.chatMessage.create.mockResolvedValue(mockUserMessage);
      mockPrismaService.chatSession.update.mockResolvedValue({});

      const userMessageDto = {
        session_id: 'session-123',
        role: 'user' as const,
        content: 'Hello, even if counter fails',
      };

      // Message creation should still succeed even though counter increment fails
      const userMessage = await chatService.createMessage(
        'session-123',
        mockTenantId,
        mockUserId,
        userMessageDto,
      );

      expect(userMessage).toBeDefined();
      expect(userMessage.id).toBe('message-123');
      expect(userMessage.role).toBe('user');
      expect(userMessage.content).toBe('Hello, even if counter fails');

      // Verify counter increment was attempted
      expect(mockUsageService.incrementMessageCounters).toHaveBeenCalledWith(
        mockTenantId,
        'trial',
      );
    });

    it('should integrate session retrieval with messages', async () => {
      // Step 1: Create a chat session
      const mockSession = {
        id: 'session-123',
        tenantId: mockTenantId,
        userId: mockUserId,
        title: 'Integration Test Session',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.chatSession.create.mockResolvedValue(mockSession);

      const createSessionDto = { title: 'Integration Test Session' };
      const session = await chatService.createSession(
        mockTenantId,
        mockUserId,
        createSessionDto,
      );

      expect(session).toBeDefined();
      expect(session.id).toBe('session-123');

      // Step 2: Send multiple messages
      const mockMessages = [
        {
          id: 'message-1',
          sessionId: 'session-123',
          role: 'user',
          content: 'First message',
          createdAt: new Date('2023-01-01T10:00:00Z'),
        },
        {
          id: 'message-2',
          sessionId: 'session-123',
          role: 'assistant',
          content: 'First response',
          createdAt: new Date('2023-01-01T10:01:00Z'),
        },
        {
          id: 'message-3',
          sessionId: 'session-123',
          role: 'user',
          content: 'Second message',
          createdAt: new Date('2023-01-01T10:02:00Z'),
        },
      ];

      // Mock session verification for each message
      mockPrismaService.chatSession.findFirst.mockResolvedValue({
        id: 'session-123',
        tenantId: mockTenantId,
        userId: mockUserId,
      });

      // Mock user fetch
      mockPrismaService.user.findUnique.mockResolvedValue({
        id: mockUserId,
        subscription_status: 'trial',
      });

      // Mock transaction and message creation for each message
      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });
      mockPrismaService.chatSession.update.mockResolvedValue({});

      // Send first user message
      mockPrismaService.chatMessage.create.mockResolvedValueOnce(
        mockMessages[0],
      );
      const firstMessage = await chatService.createMessage(
        'session-123',
        mockTenantId,
        mockUserId,
        {
          session_id: 'session-123',
          role: 'user',
          content: 'First message',
        },
      );

      expect(firstMessage.id).toBe('message-1');
      expect(mockUsageService.incrementMessageCounters).toHaveBeenCalledWith(
        mockTenantId,
        'trial',
      );

      // Send assistant message
      mockPrismaService.chatMessage.create.mockResolvedValueOnce(
        mockMessages[1],
      );
      const assistantMessage = await chatService.createMessage(
        'session-123',
        mockTenantId,
        mockUserId,
        {
          session_id: 'session-123',
          role: 'assistant',
          content: 'First response',
        },
      );

      expect(assistantMessage.id).toBe('message-2');

      // Send second user message
      mockPrismaService.chatMessage.create.mockResolvedValueOnce(
        mockMessages[2],
      );
      const secondMessage = await chatService.createMessage(
        'session-123',
        mockTenantId,
        mockUserId,
        {
          session_id: 'session-123',
          role: 'user',
          content: 'Second message',
        },
      );

      expect(secondMessage.id).toBe('message-3');

      // Verify counter was incremented twice (for two user messages)
      expect(mockUsageService.incrementMessageCounters).toHaveBeenCalledTimes(
        2,
      );

      // Step 3: Retrieve all messages
      mockPrismaService.chatSession.findFirst.mockResolvedValue({
        id: 'session-123',
        tenantId: mockTenantId,
      });
      mockPrismaService.chatMessage.findMany.mockResolvedValue(mockMessages);

      const retrievedMessages = await chatService.getMessages(
        'session-123',
        mockTenantId,
      );

      expect(retrievedMessages.messages).toHaveLength(3);
      expect(retrievedMessages.messages[0].id).toBe('message-1');
      expect(retrievedMessages.messages[1].id).toBe('message-2');
      expect(retrievedMessages.messages[2].id).toBe('message-3');
    });
  });
});
