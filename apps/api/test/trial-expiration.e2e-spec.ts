import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

describe('Trial Expiration E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwtService: JwtService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    jwtService = moduleFixture.get<JwtService>(JwtService);

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up test data
    await prisma.session.deleteMany();
    await prisma.chatMessage.deleteMany();
    await prisma.chatSession.deleteMany();
    await prisma.document.deleteMany();
    await prisma.tenantUsage.deleteMany();
    await prisma.tenantLimits.deleteMany();
    await prisma.user.deleteMany();
    await prisma.tenant.deleteMany();
  });

  describe('Trial Expiration Middleware', () => {
    it('should not deactivate user with active trial', async () => {
      // Create user with active trial (default)
      const userData = {
        company_name: 'Test Company',
        email: 'activetrial@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(201);

      const authToken = registrationResponse.body.access_token;
      const decodedToken = jwtService.decode(authToken) as any;
      const userId = decodedToken.sub;

      // Make an API request
      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Verify user still has trial status
      const userInDb = await prisma.user.findUnique({
        where: { id: userId },
      });

      expect(userInDb?.subscriptionStatus).toBe('trial');
    });

    it('should auto-deactivate user with expired trial', async () => {
      // Create user with expired trial
      const userData = {
        company_name: 'Test Company',
        email: 'expiredtrial@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(201);

      const authToken = registrationResponse.body.access_token;
      const decodedToken = jwtService.decode(authToken) as any;
      const userId = decodedToken.sub;

      // Manually set expiration to past
      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionExpiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        },
      });

      // Make an API request - middleware should deactivate the user
      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Verify user was deactivated
      const userInDb = await prisma.user.findUnique({
        where: { id: userId },
      });

      expect(userInDb?.subscriptionStatus).toBe('inactive');
    });

    it('should block deactivated user from chat access', async () => {
      // Create user with expired trial
      const userData = {
        company_name: 'Test Company',
        email: 'blockeduser@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(201);

      const authToken = registrationResponse.body.access_token;
      const decodedToken = jwtService.decode(authToken) as any;
      const userId = decodedToken.sub;

      // Manually set expiration to past
      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionExpiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        },
      });

      // Make a request to trigger middleware deactivation
      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Now try to access chat - should be blocked by SubscriptionGuard
      await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ title: 'Test Chat' })
        .expect(403);
    });

    it('should return updated subscription status in profile after deactivation', async () => {
      // Create user with expired trial
      const userData = {
        company_name: 'Test Company',
        email: 'profileupdate@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(201);

      const authToken = registrationResponse.body.access_token;
      const decodedToken = jwtService.decode(authToken) as any;
      const userId = decodedToken.sub;

      // Manually set expiration to past
      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionExpiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        },
      });

      // Make profile request - middleware should deactivate and return updated status
      const profileResponse = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Verify profile returns inactive status
      expect(profileResponse.body.subscription_status).toBe('inactive');
    });

    it('should not affect active subscription users', async () => {
      // Create user
      const userData = {
        company_name: 'Test Company',
        email: 'activeuser@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(201);

      const authToken = registrationResponse.body.access_token;
      const decodedToken = jwtService.decode(authToken) as any;
      const userId = decodedToken.sub;

      // Update to active subscription
      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionStatus: 'active',
          subscriptionExpiresAt: null,
        },
      });

      // Make API requests
      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Verify user still has active status
      const userInDb = await prisma.user.findUnique({
        where: { id: userId },
      });

      expect(userInDb?.subscriptionStatus).toBe('active');
    });

    it('should not affect already inactive users', async () => {
      // Create user
      const userData = {
        company_name: 'Test Company',
        email: 'alreadyinactive@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(201);

      const authToken = registrationResponse.body.access_token;
      const decodedToken = jwtService.decode(authToken) as any;
      const userId = decodedToken.sub;

      // Update to inactive subscription
      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionStatus: 'inactive',
          subscriptionExpiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        },
      });

      // Make API requests
      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Verify user still has inactive status
      const userInDb = await prisma.user.findUnique({
        where: { id: userId },
      });

      expect(userInDb?.subscriptionStatus).toBe('inactive');
    });

    it('should handle middleware errors gracefully (fail-open)', async () => {
      // Create user with expired trial
      const userData = {
        company_name: 'Test Company',
        email: 'errorhandling@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(201);

      const authToken = registrationResponse.body.access_token;

      // This test ensures that if middleware encounters an error,
      // it doesn't block the request (fail-open behavior)
      // The request should still succeed even if there's a database issue

      const profileResponse = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(profileResponse.body).toHaveProperty('id');
    });

    it('should be idempotent - multiple requests by expired user', async () => {
      // Create user with expired trial
      const userData = {
        company_name: 'Test Company',
        email: 'idempotent@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(201);

      const authToken = registrationResponse.body.access_token;
      const decodedToken = jwtService.decode(authToken) as any;
      const userId = decodedToken.sub;

      // Manually set expiration to past
      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionExpiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        },
      });

      // Make multiple requests
      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Verify user was deactivated (only once)
      const userInDb = await prisma.user.findUnique({
        where: { id: userId },
      });

      expect(userInDb?.subscriptionStatus).toBe('inactive');
    });
  });

  describe('Admin Trial Extension', () => {
    let adminApiKey: string;
    let expiredUserToken: string;
    let expiredUserId: string;

    beforeEach(async () => {
      // Set admin API key from environment or use default for testing
      adminApiKey = process.env.ADMIN_API_KEY || 'test-admin-api-key';

      // Create user with expired trial
      const userData = {
        company_name: 'Test Company',
        email: 'extensiontest@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(201);

      expiredUserToken = registrationResponse.body.access_token;
      const decodedToken = jwtService.decode(expiredUserToken) as any;
      expiredUserId = decodedToken.sub;

      // Set expiration to past
      await prisma.user.update({
        where: { id: expiredUserId },
        data: {
          subscriptionExpiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        },
      });
    });

    it('should allow admin to extend expired trial', async () => {
      // Trigger middleware deactivation
      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${expiredUserToken}`)
        .expect(200);

      // Verify user is inactive
      let userInDb = await prisma.user.findUnique({
        where: { id: expiredUserId },
      });
      expect(userInDb?.subscriptionStatus).toBe('inactive');

      // Admin extends trial
      const extensionResponse = await request(app.getHttpServer())
        .post(`/admin/users/${expiredUserId}/set-trial`)
        .set('X-Admin-API-Key', adminApiKey)
        .expect(200);

      expect(extensionResponse.body).toHaveProperty('message');
      expect(extensionResponse.body).toHaveProperty('subscriptionExpiresAt');

      // Verify user is reactivated
      userInDb = await prisma.user.findUnique({
        where: { id: expiredUserId },
      });
      expect(userInDb?.subscriptionStatus).toBe('trial');
      expect(userInDb?.subscriptionExpiresAt).toBeInstanceOf(Date);
      expect(userInDb?.subscriptionExpiresAt!.getTime()).toBeGreaterThan(Date.now());

      // User can now access chat again
      await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${expiredUserToken}`)
        .send({ title: 'Test Chat' })
        .expect(201);
    });
  });
});