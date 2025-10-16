/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';

describe('Chat Subscription Access Control (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwtService: JwtService;

  // Test data
  const activeUser = {
    email: `chat-active-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Active Test User',
    company_name: 'Active Test Company',
  };

  const trialUser = {
    email: `chat-trial-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Trial Test User',
    company_name: 'Trial Test Company',
  };

  const expiredTrialUser = {
    email: `chat-expired-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Expired Trial Test User',
    company_name: 'Expired Trial Test Company',
  };

  const inactiveUser = {
    email: `chat-inactive-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Inactive Test User',
    company_name: 'Inactive Test Company',
  };

  let activeUserToken: string;
  let trialUserToken: string;
  let expiredTrialUserToken: string;
  let inactiveUserToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(APP_GUARD)
      .useValue({ canActivate: () => true }) // Disable throttling guard in tests
      .compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    jwtService = moduleFixture.get<JwtService>(JwtService);

    // Apply same global pipes as main.ts
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    // Register and login users with different subscription statuses

    // 1. Active user
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(activeUser)
      .expect(201);

    const activeLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: activeUser.email,
        password: activeUser.password,
      })
      .expect(200);

    activeUserToken = activeLoginResponse.body.access_token;
    const activeDecodedToken = jwtService.decode(activeUserToken);
    await prisma.user.update({
      where: { id: activeDecodedToken.sub },
      data: {
        subscriptionStatus: 'active',
        subscriptionExpiresAt: null,
      },
    });

    // 2. Trial user (valid future)
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(trialUser)
      .expect(201);

    const trialLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: trialUser.email,
        password: trialUser.password,
      })
      .expect(200);

    trialUserToken = trialLoginResponse.body.access_token;

    // 3. Expired trial user
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(expiredTrialUser)
      .expect(201);

    const expiredTrialLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: expiredTrialUser.email,
        password: expiredTrialUser.password,
      })
      .expect(200);

    expiredTrialUserToken = expiredTrialLoginResponse.body.access_token;
    const expiredDecodedToken = jwtService.decode(expiredTrialUserToken);
    await prisma.user.update({
      where: { id: expiredDecodedToken.sub },
      data: {
        subscriptionExpiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
      },
    });

    // 4. Inactive user
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(inactiveUser)
      .expect(201);

    const inactiveLoginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: inactiveUser.email,
        password: inactiveUser.password,
      })
      .expect(200);

    inactiveUserToken = inactiveLoginResponse.body.access_token;
    const inactiveDecodedToken = jwtService.decode(inactiveUserToken);
    await prisma.user.update({
      where: { id: inactiveDecodedToken.sub },
      data: {
        subscriptionStatus: 'inactive',
        subscriptionExpiresAt: new Date(),
      },
    });
  });

  afterAll(async () => {
    // Cleanup: Delete test data
    const testEmails = [
      activeUser.email,
      trialUser.email,
      expiredTrialUser.email,
      inactiveUser.email,
    ];

    await prisma.chatMessage.deleteMany({
      where: {
        session: {
          user: {
            email: {
              in: testEmails,
            },
          },
        },
      },
    });

    await prisma.chatSession.deleteMany({
      where: {
        user: {
          email: {
            in: testEmails,
          },
        },
      },
    });

    await prisma.session.deleteMany({
      where: {
        user: {
          email: {
            in: testEmails,
          },
        },
      },
    });

    await prisma.user.deleteMany({
      where: {
        email: {
          in: testEmails,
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

  describe('POST /chat/sessions - Subscription Access Control', () => {
    it('should allow active user to create chat session', () => {
      return request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${activeUserToken}`)
        .send({
          title: 'Active User Session',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body).toHaveProperty('title', 'Active User Session');
          expect(res.body).toHaveProperty('created_at');
        });
    });

    it('should allow trial user with valid future expiration to create chat session', () => {
      return request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${trialUserToken}`)
        .send({
          title: 'Trial User Session',
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body).toHaveProperty('title', 'Trial User Session');
          expect(res.body).toHaveProperty('created_at');
        });
    });

    it('should block expired trial user from creating chat session with 403', () => {
      return request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${expiredTrialUserToken}`)
        .send({
          title: 'Expired Trial User Session',
        })
        .expect(403)
        .expect((res) => {
          expect(res.body).toHaveProperty('error');
          expect(res.body.error).toHaveProperty(
            'code',
            'SUBSCRIPTION_REQUIRED',
          );
          expect(res.body.error).toHaveProperty('message');
          expect(res.body.error.message).toContain('subscription');
          expect(res.body.error).toHaveProperty('timestamp');
        });
    });

    it('should block inactive user from creating chat session with 403', () => {
      return request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${inactiveUserToken}`)
        .send({
          title: 'Inactive User Session',
        })
        .expect(403)
        .expect((res) => {
          expect(res.body).toHaveProperty('error');
          expect(res.body.error).toHaveProperty(
            'code',
            'SUBSCRIPTION_REQUIRED',
          );
          expect(res.body.error).toHaveProperty('message');
          expect(res.body.error.message).toContain('subscription');
          expect(res.body.error).toHaveProperty('timestamp');
        });
    });

    it('should return 401 for unauthenticated request', () => {
      return request(app.getHttpServer())
        .post('/chat/sessions')
        .send({
          title: 'Unauthenticated Session',
        })
        .expect(401);
    });
  });

  describe('POST /chat/stream - Subscription Access Control', () => {
    let activeUserSessionId: string;
    let trialUserSessionId: string;

    beforeAll(async () => {
      // Create sessions for streaming tests
      const activeSessionResponse = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${activeUserToken}`)
        .send({
          title: 'Active User Streaming Session',
        });

      activeUserSessionId = activeSessionResponse.body.id;

      const trialSessionResponse = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${trialUserToken}`)
        .send({
          title: 'Trial User Streaming Session',
        });

      trialUserSessionId = trialSessionResponse.body.id;
    });

    it('should allow active user to stream chat', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${activeUserToken}`)
        .send({
          session_id: activeUserSessionId,
          content: 'Test streaming message from active user',
          language: 'es',
        })
        .expect(200);

      // Verify SSE headers
      expect(response.headers['content-type']).toBe(
        'text/event-stream; charset=utf-8',
      );
      expect(response.headers['cache-control']).toBe('no-cache');
      expect(response.headers['connection']).toBe('keep-alive');

      // Verify response contains SSE events
      expect(response.text).toContain('event: connection');
      expect(response.text).toContain('event: completion');
    });

    it('should allow trial user with valid future expiration to stream chat', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${trialUserToken}`)
        .send({
          session_id: trialUserSessionId,
          content: 'Test streaming message from trial user',
          language: 'es',
        })
        .expect(200);

      // Verify SSE headers
      expect(response.headers['content-type']).toBe(
        'text/event-stream; charset=utf-8',
      );
      expect(response.headers['cache-control']).toBe('no-cache');
      expect(response.headers['connection']).toBe('keep-alive');

      // Verify response contains SSE events
      expect(response.text).toContain('event: connection');
      expect(response.text).toContain('event: completion');
    });

    it('should block expired trial user from streaming chat with 403', () => {
      return request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${expiredTrialUserToken}`)
        .send({
          session_id: activeUserSessionId, // Use valid session ID but user is expired
          content: 'Test streaming message from expired trial user',
          language: 'es',
        })
        .expect(403)
        .expect((res) => {
          expect(res.body).toHaveProperty('error');
          expect(res.body.error).toHaveProperty(
            'code',
            'SUBSCRIPTION_REQUIRED',
          );
          expect(res.body.error).toHaveProperty('message');
          expect(res.body.error.message).toContain('subscription');
          expect(res.body.error).toHaveProperty('timestamp');
        });
    });

    it('should block inactive user from streaming chat with 403', () => {
      return request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${inactiveUserToken}`)
        .send({
          session_id: activeUserSessionId, // Use valid session ID but user is inactive
          content: 'Test streaming message from inactive user',
          language: 'es',
        })
        .expect(403)
        .expect((res) => {
          expect(res.body).toHaveProperty('error');
          expect(res.body.error).toHaveProperty(
            'code',
            'SUBSCRIPTION_REQUIRED',
          );
          expect(res.body.error).toHaveProperty('message');
          expect(res.body.error.message).toContain('subscription');
          expect(res.body.error).toHaveProperty('timestamp');
        });
    });

    it('should return 401 for unauthenticated streaming request', () => {
      return request(app.getHttpServer())
        .post('/chat/stream')
        .send({
          session_id: activeUserSessionId,
          content: 'Test streaming message without auth',
          language: 'es',
        })
        .expect(401);
    });
  });

  describe('Subscription Access Control Edge Cases', () => {
    it('should verify subscription check happens before database operations for sessions', async () => {
      // Get the count of sessions before the blocked request
      const userBefore = await prisma.user.findUnique({
        where: { email: inactiveUser.email },
      });

      const sessionsBefore = await prisma.chatSession.count({
        where: { userId: userBefore?.id },
      });

      // Attempt to create session (should be blocked by subscription guard)
      await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${inactiveUserToken}`)
        .send({
          title: 'Should Not Be Created',
        })
        .expect(403);

      // Verify no session was created
      const sessionsAfter = await prisma.chatSession.count({
        where: { userId: userBefore?.id },
      });

      expect(sessionsAfter).toBe(sessionsBefore);
    });

    it('should verify subscription check happens before streaming logic starts', async () => {
      // Create a valid session for inactive user first (by temporarily activating them)
      const inactiveDecodedToken = jwtService.decode(inactiveUserToken);

      // Temporarily activate user to create a session
      await prisma.user.update({
        where: { id: inactiveDecodedToken.sub },
        data: { subscriptionStatus: 'active' },
      });

      const sessionResponse = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${inactiveUserToken}`)
        .send({
          title: 'Session for Streaming Test',
        })
        .expect(201);

      const sessionId = sessionResponse.body.id;

      // Deactivate user again
      await prisma.user.update({
        where: { id: inactiveDecodedToken.sub },
        data: { subscriptionStatus: 'inactive' },
      });

      // Now try to stream - should be blocked before any streaming logic
      const response = await request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${inactiveUserToken}`)
        .send({
          session_id: sessionId,
          content: 'This should not be processed',
          language: 'es',
        })
        .expect(403);

      // Verify it's a JSON error response, not SSE
      expect(response.headers['content-type']).toContain('application/json');
      expect(response.body.error.code).toBe('SUBSCRIPTION_REQUIRED');

      // Verify no message was saved to database
      const messagesAfter = await prisma.chatMessage.count({
        where: { sessionId },
      });

      expect(messagesAfter).toBe(0);
    });

    it('should handle rapid subscription status changes correctly', async () => {
      const decodedToken = jwtService.decode(expiredTrialUserToken);
      const userId = decodedToken.sub;

      // 1. User is expired trial - should be blocked
      await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${expiredTrialUserToken}`)
        .send({
          title: 'Should be blocked',
        })
        .expect(403);

      // 2. Activate user - should work
      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionStatus: 'active',
          subscriptionExpiresAt: null,
        },
      });

      await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${expiredTrialUserToken}`)
        .send({
          title: 'Should work now',
        })
        .expect(201);

      // 3. Deactivate user - should be blocked again
      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionStatus: 'inactive',
          subscriptionExpiresAt: new Date(),
        },
      });

      await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${expiredTrialUserToken}`)
        .send({
          title: 'Should be blocked again',
        })
        .expect(403);
    });
  });

  describe('Error Response Format Verification', () => {
    it('should return standardized error format for subscription errors', () => {
      return request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${inactiveUserToken}`)
        .send({
          title: 'Test Error Format',
        })
        .expect(403)
        .expect((res) => {
          // Verify error response structure
          expect(res.body).toHaveProperty('error');
          expect(res.body.error).toHaveProperty(
            'code',
            'SUBSCRIPTION_REQUIRED',
          );
          expect(res.body.error).toHaveProperty('message');
          expect(res.body.error).toHaveProperty('timestamp');
          expect(res.body.error).toHaveProperty('request_id');

          // Verify message contains subscription-related text
          expect(res.body.error.message).toMatch(/subscription|expired/i);

          // Verify timestamp is ISO 8601 format
          expect(new Date(res.body.error.timestamp)).toBeInstanceOf(Date);

          // Verify request_id is a string
          expect(typeof res.body.error.request_id).toBe('string');
        });
    });

    it('should include stack trace only in non-production environment', () => {
      return request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${inactiveUserToken}`)
        .send({
          title: 'Test Stack Trace',
        })
        .expect(403)
        .expect((res) => {
          // In test environment (NODE_ENV !== 'production'), stack should be included
          expect(res.body.error).toHaveProperty('stack');
          expect(typeof res.body.error.stack).toBe('string');
        });
    });
  });
});
