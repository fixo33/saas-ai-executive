/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */

/* eslint-disable @typescript-eslint/no-unsafe-argument */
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

describe('DocumentGroupsController (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;
  let tenantId: string;
  let userId: string;
  let documentId: string;
  let groupId: string;

  // Test data
  const testUser = {
    email: `doc-groups-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Test User',
    company_name: 'Document Groups Test Co',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(APP_GUARD)
      .useValue({ canActivate: () => true }) // Disable throttling guard in tests
      .compile();

    app = moduleFixture.createNestApplication();

    // Apply same global configuration as main.ts
    app.setGlobalPrefix('v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();

    prisma = app.get<PrismaService>(PrismaService);

    // Register test user and get auth token (following documents.e2e-spec.ts pattern)
    const registerResponse = await request(app.getHttpServer())
      .post('/v1/auth/register')
      .send(testUser);

    authToken = registerResponse.body.access_token;
    tenantId = registerResponse.body.user.tenantId;
    userId = registerResponse.body.user.id;

    // Create test document
    const doc = await prisma.document.create({
      data: {
        tenantId,
        filename: 'test.pdf',
        fileType: 'pdf',
        filePath: '/uploads/test.pdf',
        fileSizeBytes: 1024,
        processingStatus: 'completed',
      },
    });
    documentId = doc.id;
  });

  afterAll(async () => {
    // Cleanup in correct order to respect foreign key constraints
    await prisma.documentGroupMembership.deleteMany({
      where: {
        group: { tenantId },
      },
    });

    await prisma.documentGroup.deleteMany({
      where: { tenantId },
    });

    await prisma.document.deleteMany({
      where: { tenantId },
    });

    await prisma.session.deleteMany({
      where: { userId: userId },
    });

    await prisma.user.deleteMany({
      where: { email: testUser.email },
    });

    await app.close();
  });

  describe('POST /document-groups', () => {
    it('should create a document group with valid data', () => {
      const groupData = {
        name: 'Marketing',
        description: 'Marketing materials and campaigns',
        color: '#3B82F6',
        icon: 'megaphone',
      };

      return request(app.getHttpServer())
        .post('/v1/document-groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send(groupData)
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('group');
          expect(res.body.group.name).toBe(groupData.name);
          expect(res.body.group.description).toBe(groupData.description);
          expect(res.body.group.color).toBe(groupData.color);
          expect(res.body.group.icon).toBe(groupData.icon);
          expect(res.body.group.tenant_id).toBe(tenantId);
          expect(res.body.group).toHaveProperty('id');
          expect(res.body.group).toHaveProperty('created_at');
          expect(res.body.group).toHaveProperty('updated_at');

          // Store group ID for other tests
          groupId = res.body.group.id;
        });
    });

    it('should create a document group with only required fields', () => {
      const groupData = {
        name: 'Finance',
      };

      return request(app.getHttpServer())
        .post('/v1/document-groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send(groupData)
        .expect(201)
        .expect((res) => {
          expect(res.body.group.name).toBe(groupData.name);
          expect(res.body.group.description).toBeNull();
          expect(res.body.group.color).toBeNull();
          expect(res.body.group.icon).toBeNull();
        });
    });

    it('should reject without auth token', () => {
      return request(app.getHttpServer())
        .post('/v1/document-groups')
        .send({ name: 'Test' })
        .expect(401);
    });

    it('should reject invalid color format', () => {
      return request(app.getHttpServer())
        .post('/v1/document-groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test',
          color: 'invalid-color',
        })
        .expect(400);
    });

    it('should reject missing name', () => {
      return request(app.getHttpServer())
        .post('/v1/document-groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          description: 'Test description',
        })
        .expect(400);
    });

    it('should reject name too long', () => {
      return request(app.getHttpServer())
        .post('/v1/document-groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'a'.repeat(101), // 101 characters
        })
        .expect(400);
    });
  });

  describe('GET /document-groups', () => {
    it('should return groups with document count', () => {
      return request(app.getHttpServer())
        .get('/v1/document-groups')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('groups');
          expect(Array.isArray(res.body.groups)).toBe(true);
          expect(res.body.groups.length).toBeGreaterThan(0);

          const group = res.body.groups[0];
          expect(group).toHaveProperty('id');
          expect(group).toHaveProperty('name');
          expect(group).toHaveProperty('tenant_id');
          expect(group).toHaveProperty('document_count');
          expect(typeof group.document_count).toBe('number');
          expect(group).toHaveProperty('created_at');
          expect(group).toHaveProperty('updated_at');
        });
    });

    it('should return empty array if no groups', async () => {
      // Delete all groups for this tenant
      await prisma.documentGroup.deleteMany({
        where: { tenantId },
      });

      return request(app.getHttpServer())
        .get('/v1/document-groups')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.groups).toEqual([]);
        });
    });

    it('should reject without auth token', () => {
      return request(app.getHttpServer())
        .get('/v1/document-groups')
        .expect(401);
    });
  });

  describe('PUT /document-groups/:groupId', () => {
    beforeEach(async () => {
      // Create a group for update tests
      const group = await prisma.documentGroup.create({
        data: {
          tenantId,
          name: 'Original Name',
          description: 'Original Description',
          color: '#FF0000',
          icon: 'original-icon',
        },
      });
      groupId = group.id;
    });

    it('should update group', () => {
      const updateData = {
        name: 'Updated Name',
        description: 'Updated Description',
        color: '#00FF00',
        icon: 'updated-icon',
      };

      return request(app.getHttpServer())
        .put(`/v1/document-groups/${groupId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200)
        .expect((res) => {
          expect(res.body.group.name).toBe(updateData.name);
          expect(res.body.group.description).toBe(updateData.description);
          expect(res.body.group.color).toBe(updateData.color);
          expect(res.body.group.icon).toBe(updateData.icon);
        });
    });

    it('should update group with partial data', () => {
      const updateData = {
        name: 'Partial Update',
      };

      return request(app.getHttpServer())
        .put(`/v1/document-groups/${groupId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(updateData)
        .expect(200)
        .expect((res) => {
          expect(res.body.group.name).toBe(updateData.name);
          expect(res.body.group.description).toBe('Original Description'); // Should remain unchanged
        });
    });

    it('should return 404 if group not found', () => {
      return request(app.getHttpServer())
        .put('/v1/document-groups/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Updated' })
        .expect(404);
    });
  });

  describe('DELETE /document-groups/:groupId', () => {
    beforeEach(async () => {
      // Create a group for delete tests
      const group = await prisma.documentGroup.create({
        data: {
          tenantId,
          name: 'To Delete',
        },
      });
      groupId = group.id;
    });

    it('should delete group', () => {
      return request(app.getHttpServer())
        .delete(`/v1/document-groups/${groupId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);
    });

    it('should return 404 if group not found', () => {
      return request(app.getHttpServer())
        .delete('/v1/document-groups/non-existent-id')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should cascade delete memberships', async () => {
      // Create group and membership
      const group = await prisma.documentGroup.create({
        data: { tenantId, name: 'With Memberships' },
      });

      await prisma.documentGroupMembership.create({
        data: {
          documentId,
          groupId: group.id,
        },
      });

      // Delete group
      await request(app.getHttpServer())
        .delete(`/v1/document-groups/${group.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);

      // Verify membership is deleted
      const membership = await prisma.documentGroupMembership.findFirst({
        where: {
          documentId,
          groupId: group.id,
        },
      });

      expect(membership).toBeNull();
    });
  });

  describe('POST /documents/:documentId/groups', () => {
    beforeEach(async () => {
      // Create groups for assignment tests
      const group1 = await prisma.documentGroup.create({
        data: { tenantId, name: 'Group 1' },
      });
      const group2 = await prisma.documentGroup.create({
        data: { tenantId, name: 'Group 2' },
      });

      groupId = group1.id;
    });

    it('should assign document to groups', () => {
      return request(app.getHttpServer())
        .post(`/v1/document-groups/documents/${documentId}/groups`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ group_ids: [groupId] })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('document_id', documentId);
          expect(res.body).toHaveProperty('groups_assigned', 1);
          expect(res.body).toHaveProperty('groups');
          expect(Array.isArray(res.body.groups)).toBe(true);
        });
    });

    it('should be idempotent (assign same group twice)', async () => {
      // First assignment
      await request(app.getHttpServer())
        .post(`/v1/document-groups/documents/${documentId}/groups`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ group_ids: [groupId] })
        .expect(200);

      // Second assignment should succeed
      return request(app.getHttpServer())
        .post(`/v1/document-groups/documents/${documentId}/groups`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ group_ids: [groupId] })
        .expect(200);
    });

    it('should return 404 if document not found', () => {
      return request(app.getHttpServer())
        .post('/v1/document-groups/documents/non-existent-doc-id/groups')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ group_ids: [groupId] })
        .expect(404);
    });

    it('should return 404 if groups not found', () => {
      return request(app.getHttpServer())
        .post(`/v1/document-groups/documents/${documentId}/groups`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ group_ids: ['non-existent-group-id'] })
        .expect(404);
    });

    it('should reject invalid group_ids format', () => {
      return request(app.getHttpServer())
        .post(`/v1/document-groups/documents/${documentId}/groups`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ group_ids: 'not-an-array' })
        .expect(400);
    });

    it('should reject empty group_ids array', () => {
      return request(app.getHttpServer())
        .post(`/v1/document-groups/documents/${documentId}/groups`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ group_ids: [] })
        .expect(400);
    });
  });

  describe('DELETE /documents/:documentId/groups/:groupId', () => {
    beforeEach(async () => {
      // Create group and membership for removal tests
      const group = await prisma.documentGroup.create({
        data: { tenantId, name: 'To Remove From' },
      });

      await prisma.documentGroupMembership.create({
        data: {
          documentId,
          groupId: group.id,
        },
      });

      groupId = group.id;
    });

    it('should remove document from group', () => {
      return request(app.getHttpServer())
        .delete(`/v1/document-groups/documents/${documentId}/groups/${groupId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);
    });

    it('should return 404 if membership does not exist', async () => {
      // Remove membership first
      await prisma.documentGroupMembership.deleteMany({
        where: { documentId, groupId },
      });

      return request(app.getHttpServer())
        .delete(`/v1/document-groups/documents/${documentId}/groups/${groupId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should return 404 if document not found', () => {
      return request(app.getHttpServer())
        .delete(
          `/v1/document-groups/documents/non-existent-doc-id/groups/${groupId}`,
        )
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });

    it('should return 404 if group not found', () => {
      return request(app.getHttpServer())
        .delete(
          `/v1/document-groups/documents/${documentId}/groups/non-existent-group-id`,
        )
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);
    });
  });
});
