import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { v4 as uuidv4 } from 'uuid';

describe('Admin Endpoints (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let configService: ConfigService;
  let adminApiKey: string;
  let testUserId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    configService = moduleFixture.get<ConfigService>(ConfigService);

    // Set up test admin API key
    adminApiKey = 'test-admin-api-key-1234567890abcdef1234567890';
    jest.spyOn(configService, 'get').mockImplementation((key: string) => {
      if (key === 'ADMIN_API_KEY') return adminApiKey;
      return process.env[key];
    });

    await app.init();
  });

  afterAll(async () => {
    // Clean up test data
    if (testUserId) {
      await prisma.user.deleteMany({
        where: { id: testUserId },
      });
    }

    await app.close();
  });

  beforeEach(async () => {
    // Create test user for each test
    testUserId = uuidv4();
    const tenantId = uuidv4();

    await prisma.user.create({
      data: {
        id: testUserId,
        email: `test-${testUserId}@example.com`,
        name: 'Test User',
        passwordHash: 'hashedpassword',
        tenantId: tenantId,
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        languagePreference: 'es',
      },
    });
  });

  afterEach(async () => {
    // Clean up test user after each test
    if (testUserId) {
      await prisma.user.deleteMany({
        where: { id: testUserId },
      });
    }
  });

  describe('POST /admin/users/:userId/activate', () => {
    it('should activate user subscription with valid API key', async () => {
      const response = await request(app.getHttpServer())
        .post(`/admin/users/${testUserId}/activate`)
        .set('X-Admin-API-Key', adminApiKey)
        .expect(200);

      expect(response.body.user.subscription_status).toBe('active');
      expect(response.body.user.subscription_expires_at).toBeNull();
      expect(response.body.message).toBe(
        'User subscription activated successfully',
      );

      // Verify database state
      const dbUser = await prisma.user.findUnique({
        where: { id: testUserId },
      });
      expect(dbUser?.subscriptionStatus).toBe('active');
      expect(dbUser?.subscriptionExpiresAt).toBeNull();
    });

    it('should return 403 without API key', async () => {
      await request(app.getHttpServer())
        .post(`/admin/users/${testUserId}/activate`)
        .expect(403);
    });

    it('should return 403 with invalid API key', async () => {
      await request(app.getHttpServer())
        .post(`/admin/users/${testUserId}/activate`)
        .set('X-Admin-API-Key', 'invalid-key')
        .expect(403);
    });
  });

  describe('POST /admin/users/:userId/deactivate', () => {
    it('should deactivate user subscription with valid API key', async () => {
      const response = await request(app.getHttpServer())
        .post(`/admin/users/${testUserId}/deactivate`)
        .set('X-Admin-API-Key', adminApiKey)
        .expect(200);

      expect(response.body.user.subscription_status).toBe('inactive');
      expect(response.body.message).toBe(
        'User subscription deactivated successfully',
      );

      // Verify database state
      const dbUser = await prisma.user.findUnique({
        where: { id: testUserId },
      });
      expect(dbUser?.subscriptionStatus).toBe('inactive');
    });
  });

  describe('POST /admin/users/:userId/set-trial', () => {
    it('should set user trial with valid API key', async () => {
      const response = await request(app.getHttpServer())
        .post(`/admin/users/${testUserId}/set-trial`)
        .set('X-Admin-API-Key', adminApiKey)
        .expect(200);

      expect(response.body.user.subscription_status).toBe('trial');
      expect(response.body.user.subscription_expires_at).toBeTruthy();
      expect(response.body.message).toBe('User trial period set successfully');

      // Verify database state
      const dbUser = await prisma.user.findUnique({
        where: { id: testUserId },
      });
      expect(dbUser?.subscriptionStatus).toBe('trial');
      expect(dbUser?.subscriptionExpiresAt).toBeTruthy();

      // Check that expiration is approximately 7 days from now
      const now = new Date();
      const expectedExpiration = new Date(
        now.getTime() + 7 * 24 * 60 * 60 * 1000,
      );
      const actualExpiration = new Date(dbUser?.subscriptionExpiresAt!);
      const timeDiff = Math.abs(
        actualExpiration.getTime() - expectedExpiration.getTime(),
      );
      expect(timeDiff).toBeLessThan(60000); // Allow 1 minute difference
    });
  });

  describe('Error handling', () => {
    it('should return 404 for invalid user ID', async () => {
      const invalidUserId = uuidv4();
      await request(app.getHttpServer())
        .post(`/admin/users/${invalidUserId}/activate`)
        .set('X-Admin-API-Key', adminApiKey)
        .expect(404);
    });

    it('should return 403 for non-admin request', async () => {
      // Test with regular JWT (non-admin role)
      const regularUserToken = 'regular.jwt.token'; // This would be a valid JWT for non-admin user

      await request(app.getHttpServer())
        .post(`/admin/users/${testUserId}/activate`)
        .set('Authorization', `Bearer ${regularUserToken}`)
        .expect(403);
    });
  });

  describe('Sequential operations', () => {
    it('should support activate -> deactivate -> set-trial sequence', async () => {
      // Step 1: Activate user
      await request(app.getHttpServer())
        .post(`/admin/users/${testUserId}/activate`)
        .set('X-Admin-API-Key', adminApiKey)
        .expect(200);

      let dbUser = await prisma.user.findUnique({
        where: { id: testUserId },
      });
      expect(dbUser?.subscriptionStatus).toBe('active');

      // Step 2: Deactivate user
      await request(app.getHttpServer())
        .post(`/admin/users/${testUserId}/deactivate`)
        .set('X-Admin-API-Key', adminApiKey)
        .expect(200);

      dbUser = await prisma.user.findUnique({
        where: { id: testUserId },
      });
      expect(dbUser?.subscriptionStatus).toBe('inactive');

      // Step 3: Set trial
      await request(app.getHttpServer())
        .post(`/admin/users/${testUserId}/set-trial`)
        .set('X-Admin-API-Key', adminApiKey)
        .expect(200);

      dbUser = await prisma.user.findUnique({
        where: { id: testUserId },
      });
      expect(dbUser?.subscriptionStatus).toBe('trial');
      expect(dbUser?.subscriptionExpiresAt).toBeTruthy();
    });
  });
});
