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
    const payload = JSON.parse(
      Buffer.from(payloadBase64, 'base64').toString(),
    );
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

    beforeAll(async () => {
      // Create a test session for GET tests
      const response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Session for GET Test',
        });

      testSessionId = response.body.id;
    });

    it('should get all sessions for authenticated user', () => {
      return request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(Array.isArray(res.body)).toBe(true);
          expect(res.body.length).toBeGreaterThan(0);

          // Sessions should be ordered by updated_at DESC
          for (let i = 0; i < res.body.length - 1; i++) {
            const current = new Date(res.body[i].updated_at);
            const next = new Date(res.body[i + 1].updated_at);
            expect(current.getTime()).toBeGreaterThanOrEqual(next.getTime());
          }
        });
    });

    it('should return 401 for unauthenticated request', () => {
      return request(app.getHttpServer())
        .get('/chat/sessions')
        .expect(401);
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
          expect(res.body).toHaveProperty('content', 'Hello, this is a test message');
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
          expect(res.body).toHaveProperty('content', 'Here is the information you requested');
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

      await new Promise(resolve => setTimeout(resolve, 100)); // Small delay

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

    it('should prevent user from accessing another tenant\'s session', () => {
      return request(app.getHttpServer())
        .get(`/chat/sessions/${tenant1SessionId}/messages`)
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .expect(403);
    });

    it('should prevent user from creating messages in another tenant\'s session', () => {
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

    it('should only return sessions for the authenticated user\'s tenant', async () => {
      const tenant1Sessions = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const tenant2Sessions = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${anotherUserToken}`)
        .expect(200);

      // Verify sessions are isolated
      const tenant1SessionIds = tenant1Sessions.body.map((s: any) => s.id);
      const tenant2SessionIds = tenant2Sessions.body.map((s: any) => s.id);

      expect(tenant1SessionIds).toContain(tenant1SessionId);
      expect(tenant1SessionIds).not.toContain(tenant2SessionId);
      expect(tenant2SessionIds).toContain(tenant2SessionId);
      expect(tenant2SessionIds).not.toContain(tenant1SessionId);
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
          content: 'Based on the financial documents, Q3 revenue was $2.5M, representing a 15% increase year-over-year.',
          citations: [
            {
              document_id: 'financial-report-q3.pdf',
              document_name: 'Q3 Financial Report.pdf',
              chunk_content: 'Total revenue for Q3 2023: $2.5M (YoY growth: 15%)',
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
      expect(assistantMessage.citations[0].document_id).toBe('financial-report-q3.pdf');
      expect(assistantMessage.id).toBe(assistantMessageResponse.body.id);

      // 5. Verify session was updated
      const updatedSession = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const session = updatedSession.body.find((s: any) => s.id === sessionId);
      expect(session).toBeDefined();
      expect(new Date(session.updated_at).getTime()).toBeGreaterThan(
        new Date(sessionResponse.body.updated_at).getTime()
      );
    });
  });
});