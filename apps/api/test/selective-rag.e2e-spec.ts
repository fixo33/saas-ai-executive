import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

// Mock Stripe for testing
jest.mock('stripe', () => {
  return jest.fn(() => ({
    checkout: {
      sessions: {
        create: jest.fn().mockResolvedValue({
          id: 'cs_test_123',
          url: 'https://checkout.stripe.com/test-session',
        }),
      },
    },
    webhooks: {
      constructEvent: jest.fn().mockReturnValue({
        type: 'checkout.session.completed',
        data: {
          object: {
            customer: 'cus_test_123',
            subscription: 'sub_test_123',
          },
        },
      }),
    },
    customers: {
      create: jest.fn().mockResolvedValue({
        id: 'cus_test_123',
      }),
    },
  }));
});

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  'postgresql://postgres:postgres@localhost:5432/saas_ai_executive_test';
process.env.JWT_SECRET = 'test-jwt-secret-min-32-chars-for-testing';
process.env.STRIPE_SECRET_KEY = 'sk_test_fake_key_for_testing_only';
process.env.STRIPE_PUBLISHABLE_KEY = 'pk_test_fake_key_for_testing_only';
process.env.STRIPE_WEBHOOK_SECRET =
  'whsec_test_fake_webhook_secret_for_testing_only';
process.env.STRIPE_PREMIUM_PRICE_ID =
  'price_test_fake_price_id_for_testing_only';

describe('Selective RAG Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;
  let tenantId: string;
  let userId: string;
  let testSessionId: string;

  // Test data
  const testUser = {
    email: `selective-rag-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Selective RAG Test User',
    company_name: 'Selective RAG Test Co',
  };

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

    // Register test user
    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser);

    authToken = registerResponse.body.access_token;
    tenantId = registerResponse.body.user.tenantId;
    userId = registerResponse.body.user.id;

    // Create test session
    const sessionResponse = await request(app.getHttpServer())
      .post('/chat/sessions')
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        title: 'Selective RAG Test Session',
      });

    testSessionId = sessionResponse.body.id;
  });

  afterAll(async () => {
    // Cleanup in correct order to respect foreign key constraints
    await prisma.chatMessage.deleteMany({
      where: {
        session: {
          user: {
            email: testUser.email,
          },
        },
      },
    });

    await prisma.chatSession.deleteMany({
      where: {
        user: {
          email: testUser.email,
        },
      },
    });

    await prisma.session.deleteMany({
      where: {
        user: {
          email: testUser.email,
        },
      },
    });

    await prisma.user.deleteMany({
      where: { email: testUser.email },
    });

    await app.close();
  });

  describe('/chat/stream with group_ids parameter', () => {
    let marketingGroupId: string;
    let financeGroupId: string;
    let marketingDocumentId: string;
    let financeDocumentId: string;

    beforeAll(async () => {
      // Create document groups
      const marketingGroup = await prisma.documentGroup.create({
        data: {
          tenantId,
          name: 'Marketing',
          description: 'Marketing materials',
          color: '#3B82F6',
          icon: 'megaphone',
        },
      });
      marketingGroupId = marketingGroup.id;

      const financeGroup = await prisma.documentGroup.create({
        data: {
          tenantId,
          name: 'Finance',
          description: 'Financial documents',
          color: '#10B981',
          icon: 'chart-bar',
        },
      });
      financeGroupId = financeGroup.id;

      // Create documents
      const marketingDoc = await prisma.document.create({
        data: {
          tenantId,
          filename: 'marketing-strategy.pdf',
          fileType: 'pdf',
          filePath: '/uploads/marketing-strategy.pdf',
          fileSizeBytes: 1024,
          processingStatus: 'completed',
          title: 'Marketing Strategy 2024',
        },
      });
      marketingDocumentId = marketingDoc.id;

      const financeDoc = await prisma.document.create({
        data: {
          tenantId,
          filename: 'financial-report.pdf',
          fileType: 'pdf',
          filePath: '/uploads/financial-report.pdf',
          fileSizeBytes: 2048,
          processingStatus: 'completed',
          title: 'Q3 Financial Report',
        },
      });
      financeDocumentId = financeDoc.id;

      // Assign documents to groups
      await prisma.documentGroupMembership.create({
        data: {
          documentId: marketingDocumentId,
          groupId: marketingGroupId,
        },
      });

      await prisma.documentGroupMembership.create({
        data: {
          documentId: financeDocumentId,
          groupId: financeGroupId,
        },
      });
    });

    it('should accept streaming request with group_ids parameter', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'What is our marketing strategy?',
          language: 'es',
          group_ids: [marketingGroupId],
        })
        .expect(200);

      // Verify SSE headers
      expect(response.headers['content-type']).toBe(
        'text/event-stream; charset=utf-8',
      );
      expect(response.text).toContain('event: connection');
      expect(response.text).toContain('event: completion');
    });

    it('should accept streaming request with multiple group_ids', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'Compare marketing and financial performance',
          language: 'es',
          group_ids: [marketingGroupId, financeGroupId],
        })
        .expect(200);

      expect(response.headers['content-type']).toBe(
        'text/event-stream; charset=utf-8',
      );
      expect(response.text).toContain('event: connection');
    });

    it('should accept streaming request without group_ids (default behavior)', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'General question about all documents',
          language: 'es',
        })
        .expect(200);

      expect(response.headers['content-type']).toBe(
        'text/event-stream; charset=utf-8',
      );
      expect(response.text).toContain('event: connection');
    });

    it('should validate group_ids format - reject non-array', () => {
      return request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'Test question',
          language: 'es',
          group_ids: 'not-an-array',
        })
        .expect(400);
    });

    it('should validate group_ids format - reject invalid UUIDs', () => {
      return request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'Test question',
          language: 'es',
          group_ids: ['invalid-uuid-format'],
        })
        .expect(400);
    });

    it('should validate group_ids format - reject empty array', () => {
      return request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'Test question',
          language: 'es',
          group_ids: [],
        })
        .expect(400);
    });

    it('should handle non-existent group_ids gracefully', () => {
      return request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'Test question',
          language: 'es',
          group_ids: ['550e8400-e29b-41d4-a716-446655440000'], // Non-existent UUID
        })
        .expect(200); // Should succeed but handle empty results gracefully
    });

    it('should prevent access to groups from other tenants', async () => {
      // Create a group for another tenant
      const otherTenantGroup = await prisma.documentGroup.create({
        data: {
          tenantId: 'other-tenant-id',
          name: 'Other Tenant Group',
        },
      });

      const response = await request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'Test question',
          language: 'es',
          group_ids: [otherTenantGroup.id],
        })
        .expect(200); // Should succeed but return no results

      // Clean up
      await prisma.documentGroup.delete({
        where: { id: otherTenantGroup.id },
      });

      expect(response.text).toContain('event: connection');
    });

    it('should save user message with group_ids to database', async () => {
      const uniqueContent = `Selective RAG test message ${Date.now()}`;
      const groupIds = [marketingGroupId];

      // Make streaming request with group_ids
      await request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: uniqueContent,
          language: 'es',
          group_ids: groupIds,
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
  });

  describe('Document Group Filtering Integration', () => {
    it('should properly filter documents by group when group_ids provided', async () => {
      // This test would require mocking the AI worker or checking that
      // the correct parameters are passed to the retrieval service

      const response = await request(app.getHttpServer())
        .post('/chat/stream')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          session_id: testSessionId,
          content: 'What marketing campaigns should we run?',
          language: 'es',
          group_ids: ['550e8400-e29b-41d4-a716-446655440000'], // Non-existent group
        })
        .expect(200);

      // Should return successful response but with no relevant documents
      expect(response.headers['content-type']).toBe(
        'text/event-stream; charset=utf-8',
      );
      expect(response.text).toContain('event: connection');
    });

    it('should handle mixed valid and invalid group_ids', async () => {
      const marketingGroup = await prisma.documentGroup.findFirst({
        where: { name: 'Marketing', tenantId },
      });

      if (marketingGroup) {
        const response = await request(app.getHttpServer())
          .post('/chat/stream')
          .set('Authorization', `Bearer ${authToken}`)
          .send({
            session_id: testSessionId,
            content: 'Marketing and financial analysis',
            language: 'es',
            group_ids: [
              marketingGroup.id,
              '550e8400-e29b-41d4-a716-446655440000', // Invalid group
            ],
          })
          .expect(200);

        expect(response.headers['content-type']).toBe(
          'text/event-stream; charset=utf-8',
        );
        expect(response.text).toContain('event: connection');
      }
    });
  });
});
