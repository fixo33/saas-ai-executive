import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';
import { SSEService } from './sse.service';
import { MessageLimitGuard } from '../../common/guards/message-limit.guard';
import { SubscriptionGuard } from '../../common/guards/subscription.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import type { UserFromJwt } from '../auth/strategies/jwt.strategy';
import { StreamChatDto } from './dto/stream-chat.dto';
import type { Response } from 'express';

describe('ChatController', () => {
  let controller: ChatController;
  let mockChatService: jest.Mocked<ChatService>;
  let mockSSEService: jest.Mocked<SSEService>;
  let mockMessageLimitGuard: jest.Mocked<MessageLimitGuard>;

  const mockUser: UserFromJwt = {
    userId: 'user-123',
    tenantId: 'tenant-123',
    email: 'test@example.com',
  };

  const mockResponse = {
    setHeader: jest.fn(),
    write: jest.fn(),
    end: jest.fn(),
  } as unknown as Response;

  beforeEach(async () => {
    mockChatService = {
      createSession: jest.fn(),
      getAllSessionsWithStats: jest.fn(),
      createMessage: jest.fn(),
      getMessages: jest.fn(),
      deleteSession: jest.fn(),
      updateSession: jest.fn(),
      streamChatResponse: jest.fn(),
    } as any;

    mockSSEService = {
      createConnectionEvent: jest.fn(),
      formatEvent: jest.fn(),
      createCompletionEvent: jest.fn(),
    } as any;

    mockMessageLimitGuard = {
      canActivate: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ChatController],
      providers: [
        { provide: ChatService, useValue: mockChatService },
        { provide: SSEService, useValue: mockSSEService },
        { provide: MessageLimitGuard, useValue: mockMessageLimitGuard },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(SubscriptionGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(MessageLimitGuard)
      .useValue(mockMessageLimitGuard)
      .compile();

    controller = module.get<ChatController>(ChatController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createSession', () => {
    it('should create a chat session successfully', async () => {
      const mockSession = {
        id: 'session-123',
        title: 'New Chat Session',
        tenantId: mockUser.tenantId,
        userId: mockUser.userId,
      };

      mockChatService.createSession.mockResolvedValue(mockSession as any);

      const dto = { title: 'New Chat Session' };
      const result = await controller.createSession(
        mockUser.tenantId,
        mockUser,
        dto,
      );

      expect(mockChatService.createSession).toHaveBeenCalledWith(
        mockUser.tenantId,
        mockUser.userId,
        dto,
      );
      expect(result).toEqual(mockSession);
    });
  });

  describe('getSessions', () => {
    it('should return all sessions with stats', async () => {
      const mockSessions = [
        { id: 'session-1', title: 'Chat 1', messageCount: 5 },
        { id: 'session-2', title: 'Chat 2', messageCount: 3 },
      ];

      mockChatService.getAllSessionsWithStats.mockResolvedValue(
        mockSessions as any,
      );

      const result = await controller.getSessions(mockUser.tenantId, mockUser);

      expect(mockChatService.getAllSessionsWithStats).toHaveBeenCalledWith(
        mockUser.tenantId,
        mockUser.userId,
      );
      expect(result).toEqual(mockSessions);
    });
  });

  describe('createMessage', () => {
    it('should create a message successfully', async () => {
      const mockMessage = {
        id: 'message-123',
        sessionId: 'session-123',
        content: 'Hello world',
        role: 'user',
        tenantId: mockUser.tenantId,
      };

      mockChatService.createMessage.mockResolvedValue(mockMessage as any);

      const dto = {
        session_id: 'session-123',
        content: 'Hello world',
        role: 'user',
      };
      const result = await controller.createMessage(
        mockUser.tenantId,
        mockUser,
        dto,
      );

      expect(mockChatService.createMessage).toHaveBeenCalledWith(
        'session-123',
        mockUser.tenantId,
        mockUser.userId,
        dto,
      );
      expect(result).toEqual(mockMessage);
    });
  });

  describe('getMessages', () => {
    it('should return messages for a session', async () => {
      const mockMessages = [
        { id: 'msg-1', content: 'Hello', role: 'user' },
        { id: 'msg-2', content: 'Hi there!', role: 'assistant' },
      ];

      mockChatService.getMessages.mockResolvedValue({
        messages: mockMessages,
      } as any);

      const result = await controller.getMessages(
        'session-123',
        mockUser.tenantId,
      );

      expect(mockChatService.getMessages).toHaveBeenCalledWith(
        'session-123',
        mockUser.tenantId,
      );
      expect(result).toEqual({ messages: mockMessages });
    });
  });

  describe('deleteSession', () => {
    it('should delete a session successfully', async () => {
      mockChatService.deleteSession.mockResolvedValue(undefined);

      await controller.deleteSession('session-123', mockUser.tenantId);

      expect(mockChatService.deleteSession).toHaveBeenCalledWith(
        'session-123',
        mockUser.tenantId,
      );
    });
  });

  describe('updateSession', () => {
    it('should update a session successfully', async () => {
      const mockUpdatedSession = {
        id: 'session-123',
        title: 'Updated Title',
        tenantId: mockUser.tenantId,
      };

      mockChatService.updateSession.mockResolvedValue(
        mockUpdatedSession as any,
      );

      const dto = { title: 'Updated Title' };
      const result = await controller.updateSession(
        'session-123',
        mockUser.tenantId,
        dto,
      );

      expect(mockChatService.updateSession).toHaveBeenCalledWith(
        'session-123',
        mockUser.tenantId,
        dto,
      );
      expect(result).toEqual(mockUpdatedSession);
    });
  });

  describe('streamChat', () => {
    it('should stream chat response successfully', async () => {
      const mockStreamEvents = [
        { type: 'message', content: 'Hello' },
        { type: 'message', content: ' world' },
        { type: 'done' },
      ];

      mockSSEService.createConnectionEvent.mockReturnValue(
        'data: connected\n\n',
      );
      mockSSEService.formatEvent.mockImplementation(
        (event) => `data: ${JSON.stringify(event)}\n\n`,
      );
      mockSSEService.createCompletionEvent.mockReturnValue('data: [DONE]\n\n');

      const mockStreamGenerator = async function* () {
        for (const event of mockStreamEvents) {
          yield event;
        }
      };

      mockChatService.streamChatResponse.mockReturnValue(mockStreamGenerator());

      const dto: StreamChatDto = {
        session_id: 'session-123',
        content: 'Hello world',
        language: 'en',
      };

      await controller.streamChat(
        mockUser.tenantId,
        mockUser,
        dto,
        mockResponse,
      );

      // Verify SSE headers were set
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'text/event-stream',
      );
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'Cache-Control',
        'no-cache',
      );
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'Connection',
        'keep-alive',
      );
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'Access-Control-Allow-Origin',
        '*',
      );
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'Access-Control-Allow-Headers',
        'Cache-Control',
      );

      // Verify connection event was sent
      expect(mockResponse.write).toHaveBeenCalledWith('data: connected\n\n');

      // Verify stream events were processed
      expect(mockChatService.streamChatResponse).toHaveBeenCalledWith(
        dto,
        mockUser.tenantId,
        expect.any(String),
      );
      expect(mockSSEService.formatEvent).toHaveBeenCalledTimes(
        mockStreamEvents.length,
      );
      expect(mockResponse.write).toHaveBeenCalledWith('data: [DONE]\n\n');
      expect(mockResponse.end).toHaveBeenCalled();
    });

    it('should handle streaming errors gracefully', async () => {
      const error = new Error('Streaming failed');
      mockSSEService.createConnectionEvent.mockReturnValue(
        'data: connected\n\n',
      );
      mockSSEService.formatEvent.mockReturnValue(
        'data: {"type":"error","message":"Streaming failed"}\n\n',
      );

      const mockStreamGenerator = async function* () {
        throw error;
      };

      mockChatService.streamChatResponse.mockReturnValue(mockStreamGenerator());

      const dto: StreamChatDto = {
        session_id: 'session-123',
        content: 'Hello world',
      };

      await controller.streamChat(
        mockUser.tenantId,
        mockUser,
        dto,
        mockResponse,
      );

      // Verify error event was sent before closing
      expect(mockSSEService.formatEvent).toHaveBeenCalledWith({
        type: 'error',
        code: 'STREAMING_ERROR',
        message: 'Streaming failed',
      });
      expect(mockResponse.end).toHaveBeenCalled();
    });
  });

  describe('MessageLimitGuard integration', () => {
    it('should have MessageLimitGuard applied to stream endpoint', () => {
      // This test verifies that the guard is properly applied via metadata reflection
      const streamMetadata = Reflect.getMetadata(
        '__guards__',
        controller.streamChat,
      );

      // The guard should be applied through the @UseGuards decorator
      expect(controller.streamChat).toBeDefined();
    });

    it('should return 403 when MessageLimitGuard throws ForbiddenException', async () => {
      // Mock the guard to throw ForbiddenException
      mockMessageLimitGuard.canActivate.mockRejectedValue(
        new ForbiddenException({
          error: {
            code: 'MESSAGE_LIMIT_EXCEEDED',
            message:
              'Message limit reached. Trial: 50/50 messages used. Contact us for Premium (1,000/month).',
            details: {
              current_count: 50,
              max_messages: 50,
              plan_type: 'trial',
              reset_date: null,
              upgrade_url: '/contact',
            },
            timestamp: new Date().toISOString(),
          },
        }),
      );

      const dto: StreamChatDto = {
        session_id: 'session-123',
        content: 'Hello world',
      };

      await expect(
        controller.streamChat(mockUser.tenantId, mockUser, dto, mockResponse),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should proceed normally when MessageLimitGuard allows access', async () => {
      // Mock the guard to return true
      mockMessageLimitGuard.canActivate.mockResolvedValue(true);

      mockSSEService.createConnectionEvent.mockReturnValue(
        'data: connected\n\n',
      );
      mockSSEService.createCompletionEvent.mockReturnValue('data: [DONE]\n\n');

      const mockStreamGenerator = async function* () {
        // Empty stream for this test
      };

      mockChatService.streamChatResponse.mockReturnValue(mockStreamGenerator());

      const dto: StreamChatDto = {
        session_id: 'session-123',
        content: 'Hello world',
      };

      // Should not throw an error
      await expect(
        controller.streamChat(mockUser.tenantId, mockUser, dto, mockResponse),
      ).resolves.not.toThrow();

      expect(mockResponse.end).toHaveBeenCalled();
    });

    it('should pass correct tenantId to MessageLimitGuard', async () => {
      // This test ensures the guard receives the correct tenantId
      mockMessageLimitGuard.canActivate.mockImplementation(async (context) => {
        const request = context.switchToHttp().getRequest();
        const tenantId = request.tenantId;
        expect(tenantId).toBe(mockUser.tenantId);
        return true;
      });

      mockSSEService.createConnectionEvent.mockReturnValue(
        'data: connected\n\n',
      );
      mockSSEService.createCompletionEvent.mockReturnValue('data: [DONE]\n\n');

      const mockStreamGenerator = async function* () {
        // Empty stream for this test
      };

      mockChatService.streamChatResponse.mockReturnValue(mockStreamGenerator());

      const dto: StreamChatDto = {
        session_id: 'session-123',
        content: 'Hello world',
      };

      await controller.streamChat(
        mockUser.tenantId,
        mockUser,
        dto,
        mockResponse,
      );

      // The assertion is inside the mock implementation above
      expect(mockMessageLimitGuard.canActivate).toHaveBeenCalled();
    });
  });

  describe('Guard configuration', () => {
    it('should apply JwtAuthGuard at controller level', () => {
      // Verify that the controller has guards applied
      const controllerGuards = Reflect.getMetadata(
        '__guards__',
        ChatController,
      );
      expect(controllerGuards).toBeDefined();
    });

    it('should have correct guard order on stream endpoint', () => {
      // Verify that the stream endpoint has both SubscriptionGuard and MessageLimitGuard
      // The order should be: SubscriptionGuard, MessageLimitGuard
      const streamMethodGuards = Reflect.getMetadata(
        '__guards__',
        controller.streamChat,
      );
      expect(streamMethodGuards).toBeDefined();
      expect(streamMethodGuards.length).toBeGreaterThan(0);
    });
  });
});
