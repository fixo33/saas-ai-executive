/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Chat (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;
  let tenantId: string;
  let userId: string;

  // Test data
  const testUser = {
    email: `chat-test-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Chat Test User',
    company_name: 'Chat Test Company',
  };

  const anotherUser = {
    email: `chat-test-other-${Date.now()}@example.com`,
    password: 'OtherPassword123!',
    name: 'Other Test User',
    company_name: 'Other Test Company',
  };

  let anotherUserToken: string;
  let anotherUserTenantId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(APP_GUARD)
      .useValue({ canActivate: () => true }) // Disable throttling guard in tests
      .compile();

    app = moduleFixture.createNestApplication();

    // Apply same global pipes as main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    prisma = app.get<PrismaService>(PrismaService);

    // Register and login main test user
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser)
      .expect(201);

    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password,
      })
      .expect(200);

    authToken = loginResponse.body.access_token;
    userId = loginResponse.body.user.id;

    // Decode JWT to get tenant_id
    const [, payloadBase64] = authToken.split('.');
    const payload = JSON.parse(Buffer.from(payloadBase64, 'base64').toString());
    tenantId = payload.tenant_id;

    // Register and login another user for tenant isolation tests
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(anotherUser)
      .expect(201);

    const otherLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: anotherUser.email,
        password: anotherUser.password,
      })
      .expect(200);

    anotherUserToken = otherLoginResponse.body.access_token;

    const [, otherPayloadBase64] = anotherUserToken.split('.');
    const otherPayload = JSON.parse(
      Buffer.from(otherPayloadBase64, 'base64').toString(),
    );
    anotherUserTenantId = otherPayload.tenant_id;
  });

  afterAll(async () => {
    // Cleanup: Delete test data
    await prisma.chatMessage.deleteMany({
      where: {
        session: {
          user: {
            email: {
              in: [testUser.email, anotherUser.email],
            },
          },
        },
      },
    });

    await prisma.chatSession.deleteMany({
      where: {
        user: {
          email: {
            in: [testUser.email, anotherUser.email],
          },
        },
      },
    });

    await prisma.session.deleteMany({
      where: {
        user: {
          email: {
            in: [testUser.email, anotherUser.email],
          },
        },
      },
    });

    await prisma.user.deleteMany({
      where: {
        email: {
          in: [testUser.email, anotherUser.email],
        },
      },
    });

    await prisma.tenant.deleteMany({
      where: {
        users: {
          none: {},
        },
      },
    });

    await app.close();
  });

  describe('/chat/sessions (POST)', () => {
    it('should create a new chat session successfully', () => {
      return request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Test Chat Session',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body).toHaveProperty('title', 'Test Chat Session');
          expect(res.body).toHaveProperty('created_at');
          expect(res.body).toHaveProperty('updated_at');
        });
    });

    it('should create a session with default title when none provided', () => {
      return request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('title', 'New Conversation');
        });
    });

    it('should return 401 for unauthenticated request', () => {
      return request(app.getHttpServer())
        .post('/chat/sessions')
        .send({
          title: 'Test Session',
        })
        .expect(401);
    });
  });

  describe('/chat/sessions (GET)', () => {
    let testSessionId: string;
    let testSessionWithMessages: string;

    beforeAll(async () => {
      // Create a test session for GET tests
      const response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session for GET Test',
        });

      testSessionId = response.body.id;

      // Create another session with messages for stats testing
      const sessionWithMessagesResponse = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session with Messages',
        });

      testSessionWithMessages = sessionWithMessagesResponse.body.id;

      // Add messages to the session
      await request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionWithMessages,
          role: 'user',
          content:
            'This is the last message in the session with a very long content that should be truncated to exactly 50 characters',
        });
    });

    it('should get all sessions with stats for authenticated user', () => {
      return request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('sessions');
          expect(Array.isArray(res.body.sessions)).toBe(true);
          expect(res.body.sessions.length).toBeGreaterThan(0);

          // Check response structure
          const session = res.body.sessions[0];
          expect(session).toHaveProperty('id');
          expect(session).toHaveProperty('title');
          expect(session).toHaveProperty('message_count');
          expect(session).toHaveProperty('last_message_preview');
          expect(session).toHaveProperty('created_at');
          expect(session).toHaveProperty('updated_at');

          // Sessions should be ordered by updated_at DESC
          for (let i = 0; i < res.body.sessions.length - 1; i++) {
            const current = new Date(res.body.sessions[i].updated_at);
            const next = new Date(res.body.sessions[i + 1].updated_at);
            expect(current.getTime()).toBeGreaterThanOrEqual(next.getTime());
          }
        });
    });

    it('should include message count and last message preview', () => {
      return request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          const sessionWithMessages = res.body.sessions.find(
            (s: any) => s.id === testSessionWithMessages,
          );
          expect(sessionWithMessages).toBeDefined();
          expect(sessionWithMessages.message_count).toBe(1);
          expect(sessionWithMessages.last_message_preview).toBe(
            'This is the last message in the session with a ver',
          ); // 50 chars
        });
    });

    it('should return null last_message_preview for sessions with no messages', () => {
      return request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          const sessionWithoutMessages = res.body.sessions.find(
            (s: any) => s.id === testSessionId,
          );
          expect(sessionWithoutMessages).toBeDefined();
          expect(sessionWithoutMessages.message_count).toBe(0);
          expect(sessionWithoutMessages.last_message_preview).toBeNull();
        });
    });

    it('should return 401 for unauthenticated request', () => {
      return request(app.getHttpServer()).get('/chat/sessions').expect(401);
    });
  });

  describe('/chat/messages (POST)', () => {
    let testSessionId: string;

    beforeAll(async () => {
      // Create a test session for message tests
      const response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session for Messages',
        });

      testSessionId = response.body.id;
    });

    it('should create a user message successfully', () => {
      return request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          role: 'user',
          content: 'Hello, this is a test message',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body).toHaveProperty('role', 'user');
          expect(res.body).toHaveProperty(
            'content',
            'Hello, this is a test message',
          );
          expect(res.body).toHaveProperty('created_at');
        });
    });

    it('should create an assistant message with citations', () => {
      const citations = [
        {
          document_id: 'doc-123',
          document_name: 'Test Document.pdf',
          chunk_content: 'This is a relevant chunk of text',
          relevance_score: 0.95,
        },
      ];

      return request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          role: 'assistant',
          content: 'Here is the information you requested',
          citations,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('role', 'assistant');
          expect(res.body).toHaveProperty(
            'content',
            'Here is the information you requested',
          );
          expect(res.body).toHaveProperty('citations');
          expect(res.body.citations).toEqual(citations);
        });
    });

    it('should return 400 for missing required fields', () => {
      return request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          // Missing role and content
        })
        .expect(400);
    });

    it('should return 400 for invalid role', () => {
      return request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          role: 'invalid_role',
          content: 'Test message',
        })
        .expect(400);
    });

    it('should return 403 for non-existent session', () => {
      return request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: 'non-existent-session-id',
          role: 'user',
          content: 'Test message',
        })
        .expect(403);
    });
  });

  describe('/chat/sessions/:id/messages (GET)', () => {
    let testSessionId: string;
    let expectedMessages: any[] = [];

    beforeAll(async () => {
      // Create a test session and add messages
      const sessionResponse = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session for Message Retrieval',
        });

      testSessionId = sessionResponse.body.id;

      // Add multiple messages
      const message1 = await request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          role: 'user',
          content: 'First message',
        });

      await new Promise((resolve) => setTimeout(resolve, 100)); // Small delay

      const message2 = await request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          role: 'assistant',
          content: 'Second message',
          citations: [
            {
              document_id: 'doc-1',
              document_name: 'Document 1',
              chunk_content: 'Chunk content',
              relevance_score: 0.9,
            },
          ],
        });

      expectedMessages = [message1.body, message2.body];
    });

    it('should retrieve all messages for a session in chronological order', () => {
      return request(app.getHttpServer())
        .get(`/chat/sessions/${testSessionId}/messages`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('messages');
          expect(Array.isArray(res.body.messages)).toBe(true);
          expect(res.body.messages.length).toBe(2);

          // Messages should be ordered by created_at ASC (oldest first)
          for (let i = 0; i < res.body.messages.length - 1; i++) {
            const current = new Date(res.body.messages[i].created_at);
            const next = new Date(res.body.messages[i + 1].created_at);
            expect(current.getTime()).toBeLessThanOrEqual(next.getTime());
          }

          // Verify message content
          expect(res.body.messages[0].role).toBe('user');
          expect(res.body.messages[0].content).toBe('First message');
          expect(res.body.messages[1].role).toBe('assistant');
          expect(res.body.messages[1].content).toBe('Second message');
          expect(res.body.messages[1].citations).toBeDefined();
          expect(res.body.messages[1].citations.length).toBe(1);
        });
    });

    it('should return 401 for unauthenticated request', () => {
      return request(app.getHttpServer())
        .get(`/chat/sessions/${testSessionId}/messages`)
        .expect(401);
    });
  });

  describe('Tenant Isolation', () => {
    let tenant1SessionId: string;
    let tenant2SessionId: string;

    beforeAll(async () => {
      // Create session for tenant 1
      const tenant1Response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Tenant 1 Session',
        });
      tenant1SessionId = tenant1Response.body.id;

      // Create session for tenant 2
      const tenant2Response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({
          title: 'Tenant 2 Session',
        });
      tenant2SessionId = tenant2Response.body.id;

      // Add message to tenant 1 session
      await request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: tenant1SessionId,
          role: 'user',
          content: 'Tenant 1 message',
        });
    });

    it("should prevent user from accessing another tenant's session", () => {
      return request(app.getHttpServer())
        .get(`/chat/sessions/${tenant1SessionId}/messages`)
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .expect(403);
    });

    it("should prevent user from creating messages in another tenant's session", () => {
      return request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({
          session_id: tenant1SessionId,
          role: 'user',
          content: 'Should not be allowed',
        })
        .expect(403);
    });

    it("should only return sessions for the authenticated user's tenant", async () => {
      const tenant1Sessions = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const tenant2Sessions = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .expect(200);

      // Verify sessions are isolated (response now has { sessions: [...] } structure)
      const tenant1SessionIds = tenant1Sessions.body.sessions.map(
        (s: any) => s.id,
      );
      const tenant2SessionIds = tenant2Sessions.body.sessions.map(
        (s: any) => s.id,
      );

      expect(tenant1SessionIds).toContain(tenant1SessionId);
      expect(tenant1SessionIds).not.toContain(tenant2SessionId);
      expect(tenant2SessionIds).toContain(tenant2SessionId);
      expect(tenant2SessionIds).not.toContain(tenant1SessionId);
    });
  });

  describe('/chat/sessions/:id (DELETE)', () => {
    let testSessionId: string;
    let testSessionWithMessages: string;

    beforeAll(async () => {
      // Create a test session for deletion
      const response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session for Deletion Test',
        });

      testSessionId = response.body.id;

      // Create another session with messages for cascade delete test
      const sessionWithMessagesResponse = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session with Messages for Deletion',
        });

      testSessionWithMessages = sessionWithMessagesResponse.body.id;

      // Add messages to the session
      await request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionWithMessages,
          role: 'user',
          content: 'This message should be deleted when session is deleted',
        });

      await request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionWithMessages,
          role: 'assistant',
          content: 'This assistant message should also be deleted',
        });
    });

    it('should delete session successfully', () => {
      return request(app.getHttpServer())
        .delete(`/chat/sessions/${testSessionId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);
    });

    it('should cascade delete messages when session is deleted', async () => {
      // Verify messages exist before deletion
      const messagesBefore = await request(app.getHttpServer())
        .get(`/chat/sessions/${testSessionWithMessages}/messages`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(messagesBefore.body.messages).toHaveLength(2);

      // Delete the session
      await request(app.getHttpServer())
        .delete(`/chat/sessions/${testSessionWithMessages}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);

      // Verify messages are deleted
      return request(app.getHttpServer())
        .get(`/chat/sessions/${testSessionWithMessages}/messages`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403); // Should return 403 because session no longer exists
    });

    it("should return 403 when trying to delete another tenant's session", async () => {
      // Create session for tenant 1
      const tenant1Response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Tenant 1 Session',
        });

      const tenant1SessionId = tenant1Response.body.id;

      // Try to delete with tenant 2 token
      return request(app.getHttpServer())
        .delete(`/chat/sessions/${tenant1SessionId}`)
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .expect(403);
    });

    it('should return 404 when trying to delete non-existent session', () => {
      return request(app.getHttpServer())
        .delete('/chat/sessions/non-existent-session-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should return 401 for unauthenticated request', () => {
      return request(app.getHttpServer())
        .delete(`/chat/sessions/${testSessionId}`)
        .expect(401);
    });
  });

  describe('/chat/sessions/:id (PATCH)', () => {
    let testSessionId: string;

    beforeAll(async () => {
      // Create a test session for patch tests
      const response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Original Title',
        });

      testSessionId = response.body.id;
    });

    it('should update session title successfully', () => {
      return request(app.getHttpServer())
        .patch(`/chat/sessions/${testSessionId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Updated Title',
        })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('id', testSessionId);
          expect(res.body).toHaveProperty('title', 'Updated Title');
          expect(res.body).toHaveProperty('created_at');
          expect(res.body).toHaveProperty('updated_at');
        });
    });

    it("should return 403 when trying to update another tenant's session", async () => {
      // Create session for tenant 1
      const tenant1Response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Tenant 1 Session',
        });

      const tenant1SessionId = tenant1Response.body.id;

      // Try to update with tenant 2 token
      return request(app.getHttpServer())
        .patch(`/chat/sessions/${tenant1SessionId}`)
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({
          title: 'Should not work',
        })
        .expect(403);
    });

    it('should return 404 when trying to update non-existent session', () => {
      return request(app.getHttpServer())
        .patch('/chat/sessions/non-existent-session-id')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'New Title',
        })
        .expect(404);
    });

    it('should return 400 for missing title', () => {
      return request(app.getHttpServer())
        .patch(`/chat/sessions/${testSessionId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);
    });

    it('should return 400 for empty title', () => {
      return request(app.getHttpServer())
        .patch(`/chat/sessions/${testSessionId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: '',
        })
        .expect(400);
    });

    it('should return 401 for unauthenticated request', () => {
      return request(app.getHttpServer())
        .patch(`/chat/sessions/${testSessionId}`)
        .send({
          title: 'New Title',
        })
        .expect(401);
    });
  });

  describe('Integration: Full Chat Flow', () => {
    it('should support complete chat conversation flow', async () => {
      // 1. Create a new session
      const sessionResponse = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Integration Test Session',
        })
        .expect(201);

      const sessionId = sessionResponse.body.id;

      // 2. Add a user message
      const userMessageResponse = await request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: sessionId,
          role: 'user',
          content: 'What are the Q3 financial results?',
        })
        .expect(201);

      // 3. Add an assistant message with citations
      const assistantMessageResponse = await request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: sessionId,
          role: 'assistant',
          content:
            'Based on the financial documents, Q3 revenue was $2.5M, representing a 15% increase year-over-year.',
          citations: [
            {
              document_id: 'financial-report-q3.pdf',
              document_name: 'Q3 Financial Report.pdf',
              chunk_content:
                'Total revenue for Q3 2023: $2.5M (YoY growth: 15%)',
              relevance_score: 0.98,
            },
          ],
        })
        .expect(201);

      // 4. Retrieve all messages and verify the conversation
      const messagesResponse = await request(app.getHttpServer())
        .get(`/chat/sessions/${sessionId}/messages`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(messagesResponse.body.messages).toHaveLength(2);

      const [userMessage, assistantMessage] = messagesResponse.body.messages;

      // Verify user message
      expect(userMessage.role).toBe('user');
      expect(userMessage.content).toBe('What are the Q3 financial results?');
      expect(userMessage.id).toBe(userMessageResponse.body.id);

      // Verify assistant message
      expect(assistantMessage.role).toBe('assistant');
      expect(assistantMessage.content).toContain('$2.5M');
      expect(assistantMessage.citations).toBeDefined();
      expect(assistantMessage.citations.length).toBe(1);
      expect(assistantMessage.citations[0].document_id).toBe(
        'financial-report-q3.pdf',
      );
      expect(assistantMessage.id).toBe(assistantMessageResponse.body.id);

      // 5. Verify session was updated
      const updatedSession = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const session = updatedSession.body.sessions.find(
        (s: any) => s.id === sessionId,
      );
      expect(session).toBeDefined();
      expect(new Date(session.updated_at).getTime()).toBeGreaterThan(
        new Date(sessionResponse.body.updated_at).getTime(),
      );
    });
  });

  describe('Integration: Full Session Management Flow', () => {
    it('should support complete session management flow: create, rename, delete, and verify remaining sessions', async () => {
      // 1. Create 3 sessions
      const session1Response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session 1 - Financial Analysis',
        })
        .expect(201);

      const session2Response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session 2 - Marketing Strategy',
        })
        .expect(201);

      const session3Response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session 3 - Product Roadmap',
        })
        .expect(201);

      const sessionIds = [
        session1Response.body.id,
        session2Response.body.id,
        session3Response.body.id,
      ];

      // 2. Add messages to sessions to test stats
      await request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: session1Response.body.id,
          role: 'user',
          content: 'What are our Q3 financial results?',
        });

      await request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: session1Response.body.id,
          role: 'assistant',
          content: 'Q3 revenue was $2.5M, representing 15% growth YoY.',
        });

      await request(app.getHttpServer())
        .post('/chat/messages')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: session2Response.body.id,
          role: 'user',
          content: 'How should we approach our marketing strategy?',
        });

      // 3. Verify all 3 sessions appear in list with correct stats
      const sessionsList = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(sessionsList.body.sessions).toHaveLength(3);

      const session1InList = sessionsList.body.sessions.find(
        (s: any) => s.id === session1Response.body.id,
      );
      expect(session1InList).toBeDefined();
      expect(session1InList.message_count).toBe(2);
      expect(session1InList.last_message_preview).toBe(
        'Q3 revenue was $2.5M, representing 15% growth YoY.',
      ); // 50 chars

      const session2InList = sessionsList.body.sessions.find(
        (s: any) => s.id === session2Response.body.id,
      );
      expect(session2InList).toBeDefined();
      expect(session2InList.message_count).toBe(1);
      expect(session2InList.last_message_preview).toBe(
        'How should we approach our marketing strategy?',
      );

      // 4. Rename one session
      await request(app.getHttpServer())
        .patch(`/chat/sessions/${session2Response.body.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session 2 - Updated Marketing Strategy',
        })
        .expect(200);

      // 5. Verify the rename worked
      const renamedSession = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const updatedSession = renamedSession.body.sessions.find(
        (s: any) => s.id === session2Response.body.id,
      );
      expect(updatedSession.title).toBe(
        'Session 2 - Updated Marketing Strategy',
      );

      // 6. Delete one session
      await request(app.getHttpServer())
        .delete(`/chat/sessions/${session3Response.body.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);

      // 7. Verify only 2 sessions remain and they are ordered correctly
      const finalSessionsList = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(finalSessionsList.body.sessions).toHaveLength(2);

      const remainingSessionIds = finalSessionsList.body.sessions.map(
        (s: any) => s.id,
      );
      expect(remainingSessionIds).toContain(session1Response.body.id);
      expect(remainingSessionIds).toContain(session2Response.body.id);
      expect(remainingSessionIds).not.toContain(session3Response.body.id);

      // Verify the deleted session's messages are also gone
      await request(app.getHttpServer())
        .get(`/chat/sessions/${session3Response.body.id}/messages`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(403); // Should be 403 because session no longer exists

      // 8. Verify remaining sessions still work (can still retrieve messages)
      await request(app.getHttpServer())
        .get(`/chat/sessions/${session1Response.body.id}/messages`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.messages).toHaveLength(2);
          expect(res.body.messages[0].role).toBe('user');
          expect(res.body.messages[1].role).toBe('assistant');
        });
    });
  });

  describe('/chat/stream (POST) - Streaming Endpoint', () => {
    let testSessionId: string;

    beforeAll(async () => {
      // Create a test session for streaming tests
      const response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session for Streaming Tests',
        });

      testSessionId = response.body.id;
    });

    beforeEach(async () => {
      // Add delay before each streaming test to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 100));
    });

    it('should accept streaming request and return SSE stream', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'What are the business growth strategies?',
          language: 'es',
        })
        .expect(200);

      // Verify SSE headers
      expect(response.headers['content-type']).toBe(
        'text/event-stream; charset=utf-8',
      );
      expect(response.headers['cache-control']).toBe('no-cache');
      expect(response.headers['connection']).toBe('keep-alive');

      // Verify response is a string containing SSE events
      expect(response.text).toBeDefined();
      expect(typeof response.text).toBe('string');

      // Should contain connection established event
      expect(response.text).toContain('event: connection');
      expect(response.text).toContain('type');
      expect(response.text).toContain('correlationId');

      // Should contain completion event
      expect(response.text).toContain('event: completion');
      expect(response.text).toContain('type');
      expect(response.text).toContain('done');
    });

    it('should return 401 for unauthenticated streaming request', () => {
      return request(app.getHttpServer())
        .post('/chat/stream')
        .send({
          session_id: testSessionId,
          content: 'Test message',
          language: 'es',
        })
        .expect(401);
    });

    it('should return 400 for invalid session_id', () => {
      return request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: 'invalid-uuid',
          content: 'Test message',
          language: 'es',
        })
        .expect(400);
    });

    it('should return 400 for missing required fields', () => {
      return request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          // Missing session_id, content, language
        })
        .expect(400);
    });

    it('should return 400 for invalid language', () => {
      return request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'Test message',
          language: 'invalid-lang',
        })
        .expect(400);
    });

    it('should return 403 for non-existent session', () => {
      return request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: '550e8400-e29b-41d4-a716-446655440000', // Valid UUID format but non-existent
          content: 'Test message',
          language: 'es',
        })
        .expect(403);
    });

    it("should prevent streaming access to another tenant's session", async () => {
      // Create session for another tenant
      const otherTenantResponse = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .send({
          title: 'Other Tenant Session',
        });

      const otherTenantSessionId = otherTenantResponse.body.id;

      // Try to stream with main user token
      return request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: otherTenantSessionId,
          content: 'Should not work',
          language: 'es',
        })
        .expect(404); // Session not found for this tenant
    });

    it('should handle content length validation', async () => {
      // Add delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 100));

      return request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'a'.repeat(2001), // Exceeds 2000 character limit
          language: 'es',
        })
        .expect(400);
    });

    it('should save user message to database after streaming request', async () => {
      const uniqueContent = `Test streaming message ${Date.now()}`;

      // Add delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 200));

      // Make streaming request
      await request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: uniqueContent,
          language: 'es',
        })
        .expect(200);

      // Verify user message was saved
      const messagesResponse = await request(app.getHttpServer())
        .get(`/chat/sessions/${testSessionId}/messages`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const userMessages = messagesResponse.body.messages.filter(
        (m: any) => m.role === 'user' && m.content === uniqueContent,
      );

      expect(userMessages).toHaveLength(1);
      expect(userMessages[0].role).toBe('user');
      expect(userMessages[0].content).toBe(uniqueContent);
    });

    it('should include proper error handling in stream format', async () => {
      // Add delay to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 200));

      // Mock a scenario that would cause an error (invalid AI worker URL would be handled internally)
      const response = await request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'This will cause an internal error',
          language: 'es',
        });

      // Check response - it might be error (JSON) or stream (SSE) depending on where error occurs
      expect(response.text).toBeDefined();

      // Should either be SSE format or JSON error format
      if (response.headers['content-type']?.includes('text/event-stream')) {
        // If it's SSE, check for connection event
        expect(response.text).toContain('event: connection');
      } else {
        // If it's JSON, it's still a valid error response
        expect(
          response.headers['content-type']?.includes('application/json'),
        ).toBe(true);
      }

      // The important thing is that it returns a proper response format
      expect([200, 500, 400]).toContain(response.status);
    });
  });

  describe('Message Limit Enforcement', () => {
    let testSessionId: string;
    let adminToken: string;

    beforeAll(async () => {
      // Create a test session for message limit tests
      const response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session for Message Limit Tests',
        });

      testSessionId = response.body.id;

      // Create admin user and get admin token for plan changes
      const adminUser = {
        email: `admin-${Date.now()}@example.com`,
        password: 'AdminPassword123!',
        name: 'Admin User',
        company_name: 'Admin Company',
        admin_key: 'test-admin-key', // Assuming admin key is configured in test env
      };

      await request(app.getHttpServer())
        .post('/auth/register')
        .send(adminUser)
        .expect(201);

      const adminLoginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: adminUser.email,
          password: adminUser.password,
        })
        .expect(200);

      adminToken = adminLoginResponse.body.access_token;
    });

    beforeEach(async () => {
      // Add delay before each test to avoid rate limiting
      await new Promise((resolve) => setTimeout(resolve, 100));
    });

    describe('Trial User Message Limits', () => {
      it('should allow streaming when trial user is under 50 total messages', async () => {
        // Ensure user is in trial mode (this would typically be the default)
        // Send a streaming request
        const response = await request(app.getHttpServer())
          .post('/chat/stream')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            session_id: testSessionId,
            content: 'Test message for trial user under limit',
            language: 'es',
          })
          .expect(200);

        // Verify the streaming response is successful
        expect(response.headers['content-type']).toBe(
          'text/event-stream; charset=utf-8',
        );
        expect(response.text).toContain('event: connection');
      });

      it('should return 403 when trial user exceeds 50 total messages', async () => {
        // First, let's manually set up a scenario where user has 50 messages
        // In a real test environment, we would need to either:
        // 1. Send 50 actual messages (time consuming)
        // 2. Mock the UsageService to return specific values
        // 3. Manually update the database

        // For this test, we'll simulate by directly updating the usage counters
        // Note: This assumes we have access to the database in the test environment
        await prisma.tenantUsage.updateMany({
          where: { tenantId },
          data: {
            messagesTotal: 50, // Set to exactly the trial limit
          },
        });

        // Also ensure the limits are set correctly for trial
        await prisma.tenantLimits.updateMany({
          where: { tenantId },
          data: {
            planType: 'trial',
            maxMessagesPerMonth: 50,
          },
        });

        // Now attempt to send another message - should be blocked
        const response = await request(app.getHttpServer())
          .post('/chat/stream')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            session_id: testSessionId,
            content: 'This message should be blocked due to trial limit',
            language: 'es',
          })
          .expect(403);

        // Verify the error response structure
        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty(
          'code',
          'MESSAGE_LIMIT_EXCEEDED',
        );
        expect(response.body.error.message).toContain(
          'Message limit reached. Trial: 50/50 messages used',
        );
        expect(response.body.error.message).toContain(
          'Contact us for Premium (1,000/month)',
        );
        expect(response.body.error.details).toHaveProperty('current_count', 50);
        expect(response.body.error.details).toHaveProperty('max_messages', 50);
        expect(response.body.error.details).toHaveProperty(
          'plan_type',
          'trial',
        );
        expect(response.body.error.details).toHaveProperty(
          'upgrade_url',
          '/contact',
        );
        expect(response.body.error.details).toHaveProperty('reset_date', null);
      });
    });

    describe('Premium User Message Limits', () => {
      let premiumUserToken: string;
      let premiumUserTenantId: string;
      let premiumSessionId: string;

      beforeAll(async () => {
        // Register a new user for premium tests
        const premiumUser = {
          email: `premium-${Date.now()}@example.com`,
          password: 'PremiumPassword123!',
          name: 'Premium Test User',
          company_name: 'Premium Test Company',
        };

        await request(app.getHttpServer())
          .post('/auth/register')
          .send(premiumUser)
          .expect(201);

        const loginResponse = await request(app.getHttpServer())
          .post('/auth/login')
          .send({
            email: premiumUser.email,
            password: premiumUser.password,
          })
          .expect(200);

        premiumUserToken = loginResponse.body.access_token;
        const premiumUserId = loginResponse.body.user.id;

        // Decode JWT to get tenant_id
        const [, payloadBase64] = premiumUserToken.split('.');
        const payload = JSON.parse(
          Buffer.from(payloadBase64, 'base64').toString(),
        );
        premiumUserTenantId = payload.tenant_id;

        // Create session for premium user
        const sessionResponse = await request(app.getHttpServer())
          .post('/chat/sessions')
          .set('Authorization', `Bearer ${premiumUserToken}`)
          .send({
            title: 'Premium User Session',
          });

        premiumSessionId = sessionResponse.body.id;

        // Activate user to premium (assuming there's an admin endpoint)
        await request(app.getHttpServer())
          .post(`/admin/users/${premiumUserId}/activate`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            plan_type: 'premium',
          })
          .expect(200);

        // Set up usage limits for premium user
        await prisma.tenantLimits.updateMany({
          where: { tenantId: premiumUserTenantId },
          data: {
            planType: 'premium',
            maxMessagesPerMonth: 1000,
          },
        });

        await prisma.tenantUsage.updateMany({
          where: { tenantId: premiumUserTenantId },
          data: {
            messagesThisMonth: 999, // Just under the limit
            usageResetDate: new Date(
              new Date().getFullYear(),
              new Date().getMonth() + 1,
              1,
            ), // Next month
          },
        });
      });

      it('should allow streaming when premium user is under 1000 monthly messages', async () => {
        const response = await request(app.getHttpServer())
          .post('/chat/stream')
          .set('Authorization', `Bearer ${premiumUserToken}`)
          .send({
            session_id: premiumSessionId,
            content: 'Premium user message under monthly limit',
            language: 'es',
          })
          .expect(200);

        expect(response.headers['content-type']).toBe(
          'text/event-stream; charset=utf-8',
        );
        expect(response.text).toContain('event: connection');
      });

      it('should return 403 when premium user exceeds 1000 monthly messages', async () => {
        // Update usage to exceed premium limit
        await prisma.tenantUsage.updateMany({
          where: { tenantId: premiumUserTenantId },
          data: {
            messagesThisMonth: 1000, // At the limit
          },
        });

        const response = await request(app.getHttpServer())
          .post('/chat/stream')
          .set('Authorization', `Bearer ${premiumUserToken}`)
          .send({
            session_id: premiumSessionId,
            content: 'This premium message should be blocked',
            language: 'es',
          })
          .expect(403);

        // Verify the error response structure for premium users
        expect(response.body).toHaveProperty('error');
        expect(response.body.error).toHaveProperty(
          'code',
          'MESSAGE_LIMIT_EXCEEDED',
        );
        expect(response.body.error.message).toContain(
          'Monthly limit reached: 1000/1,000 messages',
        );
        expect(response.body.error.message).toContain('Resets on');
        expect(response.body.error.details).toHaveProperty(
          'current_count',
          1000,
        );
        expect(response.body.error.details).toHaveProperty(
          'max_messages',
          1000,
        );
        expect(response.body.error.details).toHaveProperty(
          'plan_type',
          'premium',
        );
        expect(response.body.error.details).toHaveProperty(
          'upgrade_url',
          '/upgrade',
        );
        expect(response.body.error.details).toHaveProperty('reset_date');
      });
    });

    describe('Enterprise User Unlimited Messages', () => {
      let enterpriseUserToken: string;
      let enterpriseUserTenantId: string;
      let enterpriseSessionId: string;

      beforeAll(async () => {
        // Register a new user for enterprise tests
        const enterpriseUser = {
          email: `enterprise-${Date.now()}@example.com`,
          password: 'EnterprisePassword123!',
          name: 'Enterprise Test User',
          company_name: 'Enterprise Test Company',
        };

        await request(app.getHttpServer())
          .post('/auth/register')
          .send(enterpriseUser)
          .expect(201);

        const loginResponse = await request(app.getHttpServer())
          .post('/auth/login')
          .send({
            email: enterpriseUser.email,
            password: enterpriseUser.password,
          })
          .expect(200);

        enterpriseUserToken = loginResponse.body.access_token;
        const enterpriseUserId = loginResponse.body.user.id;

        // Decode JWT to get tenant_id
        const [, payloadBase64] = enterpriseUserToken.split('.');
        const payload = JSON.parse(
          Buffer.from(payloadBase64, 'base64').toString(),
        );
        enterpriseUserTenantId = payload.tenant_id;

        // Create session for enterprise user
        const sessionResponse = await request(app.getHttpServer())
          .post('/chat/sessions')
          .set('Authorization', `Bearer ${enterpriseUserToken}`)
          .send({
            title: 'Enterprise User Session',
          });

        enterpriseSessionId = sessionResponse.body.id;

        // Activate user to enterprise (assuming there's an admin endpoint)
        await request(app.getHttpServer())
          .post(`/admin/users/${enterpriseUserId}/activate`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            plan_type: 'enterprise',
          })
          .expect(200);

        // Set up usage limits for enterprise user (unlimited)
        await prisma.tenantLimits.updateMany({
          where: { tenantId: enterpriseUserTenantId },
          data: {
            planType: 'enterprise',
            maxMessagesPerMonth: -1, // Unlimited
          },
        });

        // Set high usage counts
        await prisma.tenantUsage.updateMany({
          where: { tenantId: enterpriseUserTenantId },
          data: {
            messagesThisMonth: 5000, // Would exceed normal limits
            messagesTotal: 10000, // Would exceed trial limits
          },
        });
      });

      it('should allow unlimited streaming for enterprise users', async () => {
        const response = await request(app.getHttpServer())
          .post('/chat/stream')
          .set('Authorization', `Bearer ${enterpriseUserToken}`)
          .send({
            session_id: enterpriseSessionId,
            content: 'Enterprise user with unlimited messages',
            language: 'es',
          })
          .expect(200);

        expect(response.headers['content-type']).toBe(
          'text/event-stream; charset=utf-8',
        );
        expect(response.text).toContain('event: connection');
      });
    });

    describe('Message Limit Error Response Format', () => {
      it('should include all required fields in error response for trial users', async () => {
        // Set user to trial limit
        await prisma.tenantUsage.updateMany({
          where: { tenantId },
          data: {
            messagesTotal: 50,
          },
        });

        await prisma.tenantLimits.updateMany({
          where: { tenantId },
          data: {
            planType: 'trial',
            maxMessagesPerMonth: 50,
          },
        });

        const response = await request(app.getHttpServer())
          .post('/chat/stream')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            session_id: testSessionId,
            content: 'Test message to trigger limit error',
            language: 'es',
          })
          .expect(403);

        const error = response.body.error;

        // Verify error structure matches API specification
        expect(error).toHaveProperty('code', 'MESSAGE_LIMIT_EXCEEDED');
        expect(error).toHaveProperty('message');
        expect(error).toHaveProperty('details');
        expect(error).toHaveProperty('timestamp');

        // Verify details structure
        expect(error.details).toHaveProperty('current_count', 50);
        expect(error.details).toHaveProperty('max_messages', 50);
        expect(error.details).toHaveProperty('plan_type', 'trial');
        expect(error.details).toHaveProperty('reset_date', null);
        expect(error.details).toHaveProperty('upgrade_url', '/contact');

        // Verify timestamp is valid ISO date
        expect(new Date(error.timestamp)).toBeInstanceOf(Date);
      });

      it('should include reset date for premium users', async () => {
        // Create premium user with limit exceeded
        const premiumUser = {
          email: `premium-reset-${Date.now()}@example.com`,
          password: 'PremiumPassword123!',
          name: 'Premium Reset Test User',
          company_name: 'Premium Reset Test Company',
        };

        const registerResponse = await request(app.getHttpServer())
          .post('/auth/register')
          .send(premiumUser)
          .expect(201);

        const loginResponse = await request(app.getHttpServer())
          .post('/auth/login')
          .send({
            email: premiumUser.email,
            password: premiumUser.password,
          })
          .expect(200);

        const premiumToken = loginResponse.body.access_token;
        const premiumUserId = loginResponse.body.user.id;

        // Get tenant_id
        const [, payloadBase64] = premiumToken.split('.');
        const payload = JSON.parse(
          Buffer.from(payloadBase64, 'base64').toString(),
        );
        const premiumTenantId = payload.tenant_id;

        // Create session
        const sessionResponse = await request(app.getHttpServer())
          .post('/chat/sessions')
          .set('Authorization', `Bearer ${premiumToken}`)
          .send({
            title: 'Premium Reset Test Session',
          });

        // Activate to premium
        await request(app.getHttpServer())
          .post(`/admin/users/${premiumUserId}/activate`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            plan_type: 'premium',
          })
          .expect(200);

        // Set up limits with usage exceeded
        const nextMonth = new Date(
          new Date().getFullYear(),
          new Date().getMonth() + 1,
          1,
        );

        await prisma.tenantLimits.updateMany({
          where: { tenantId: premiumTenantId },
          data: {
            planType: 'premium',
            maxMessagesPerMonth: 1000,
          },
        });

        await prisma.tenantUsage.updateMany({
          where: { tenantId: premiumTenantId },
          data: {
            messagesThisMonth: 1000,
            usageResetDate: nextMonth,
          },
        });

        const response = await request(app.getHttpServer())
          .post('/chat/stream')
          .set('Authorization', `Bearer ${premiumToken}`)
          .send({
            session_id: sessionResponse.body.id,
            content: 'Premium user at limit test',
            language: 'es',
          })
          .expect(403);

        const error = response.body.error;

        // Verify reset date is included and valid
        expect(error.details).toHaveProperty('reset_date');
        expect(new Date(error.details.reset_date)).toBeInstanceOf(Date);

        // Verify message mentions reset date
        expect(error.message).toContain('Resets on');
      });
    });

    describe('Chat History Access When Limit Reached', () => {
      it('should allow viewing chat history when message limit is reached', async () => {
        // Set user to trial limit
        await prisma.tenantUsage.updateMany({
          where: { tenantId },
          data: {
            messagesTotal: 50,
          },
        });

        await prisma.tenantLimits.updateMany({
          where: { tenantId },
          data: {
            planType: 'trial',
            maxMessagesPerMonth: 50,
          },
        });

        // Verify streaming is blocked
        await request(app.getHttpServer())
          .post('/chat/stream')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            session_id: testSessionId,
            content: 'This should be blocked',
            language: 'es',
          })
          .expect(403);

        // But chat history should still be accessible
        await request(app.getHttpServer())
          .get(`/chat/sessions/${testSessionId}/messages`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);

        // And session list should still be accessible
        await request(app.getHttpServer())
          .get('/chat/sessions')
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);
      });
    });
  });
});
