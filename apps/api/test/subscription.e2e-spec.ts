import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

describe('Subscription E2E', () => {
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

  describe('POST /auth/register', () => {
    it('should create user with trial subscription', async () => {
      const userData = {
        company_name: 'Test Company',
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body).toHaveProperty('user');
      expect(response.body).toHaveProperty('access_token');
      expect(response.body.user).not.toHaveProperty('password_hash');
      expect(response.body.user).toHaveProperty('subscription_status', 'trial');
      expect(response.body.user).toHaveProperty('subscription_expires_at');

      // Verify trial expiration is approximately 7 days from now
      const expiresAt = new Date(response.body.user.subscription_expires_at);
      const now = new Date();
      const daysDifference = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      expect(daysDifference).toBeGreaterThanOrEqual(6);
      expect(daysDifference).toBeLessThanOrEqual(7);

      // Verify database record
      const userInDb = await prisma.user.findUnique({
        where: { email: userData.email },
      });

      expect(userInDb).toBeTruthy();
      expect(userInDb?.subscriptionStatus).toBe('trial');
      expect(userInDb?.subscriptionExpiresAt).toBeTruthy();
    });

    it('should create tenant limits with trial plan defaults', async () => {
      const userData = {
        company_name: 'Test Company',
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData)
        .expect(201);

      // Verify tenant limits were created
      const userInDb = await prisma.user.findUnique({
        where: { email: userData.email },
        include: { tenant: { include: { tenantLimits: true } } },
      });

      expect(userInDb?.tenant?.tenantLimits).toBeTruthy();
      expect(userInDb?.tenant?.tenantLimits?.planType).toBe('trial');
      expect(userInDb?.tenant?.tenantLimits?.maxDocuments).toBe(15);
      expect(userInDb?.tenant?.tenantLimits?.maxMessagesPerMonth).toBe(50);
      expect(userInDb?.tenant?.tenantLimits?.trialDurationDays).toBe(7);
    });
  });

  describe('GET /user/profile', () => {
    let authToken: string;
    let userId: string;
    let tenantId: string;

    beforeEach(async () => {
      // Create a test user
      const userData = {
        company_name: 'Test Company',
        email: 'profiletest@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData);

      authToken = response.body.access_token;

      // Extract user info from token
      const decodedToken = jwtService.decode(authToken) as any;
      userId = decodedToken.sub;
      tenantId = decodedToken.tenant_id;
    });

    it('should return user profile with subscription data', async () => {
      const response = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', userId);
      expect(response.body).toHaveProperty('email', 'profiletest@example.com');
      expect(response.body).toHaveProperty('name', 'Test User');
      expect(response.body).toHaveProperty('tenant_id', tenantId);
      expect(response.body).toHaveProperty('company_name', 'Test Company');
      expect(response.body).toHaveProperty('subscription_status', 'trial');
      expect(response.body).toHaveProperty('subscription_expires_at');
      expect(response.body).toHaveProperty('language_preference', 'es');
      expect(response.body).toHaveProperty('created_at');

      // Ensure password_hash is not exposed
      expect(response.body).not.toHaveProperty('password_hash');
    });

    it('should return 401 for unauthenticated request', async () => {
      await request(app.getHttpServer())
        .get('/user/profile')
        .expect(401);
    });

    it('should return 401 for invalid token', async () => {
      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });

  describe('Subscription Status Scenarios', () => {
    it('should handle expired trial subscription', async () => {
      // Create user with expired trial
      const userData = {
        company_name: 'Test Company',
        email: 'expired@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData);

      const authToken = registrationResponse.body.access_token;
      const decodedToken = jwtService.decode(authToken) as any;
      const userId = decodedToken.sub;
      const tenantId = decodedToken.tenant_id;

      // Manually expire the subscription
      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionExpiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        },
      });

      // Profile should still return the expired subscription info
      const profileResponse = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(profileResponse.body.subscription_status).toBe('trial');
      expect(new Date(profileResponse.body.subscription_expires_at)).toBeInstanceOf(Date);
    });

    it('should handle active subscription', async () => {
      // Create user
      const userData = {
        company_name: 'Test Company',
        email: 'active@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData);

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

      // Profile should return active subscription
      const profileResponse = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(profileResponse.body.subscription_status).toBe('active');
      expect(profileResponse.body.subscription_expires_at).toBeNull();
    });

    it('should handle inactive subscription', async () => {
      // Create user
      const userData = {
        company_name: 'Test Company',
        email: 'inactive@example.com',
        password: 'password123',
        name: 'Test User',
        language_preference: 'es',
      };

      const registrationResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(userData);

      const authToken = registrationResponse.body.access_token;
      const decodedToken = jwtService.decode(authToken) as any;
      const userId = decodedToken.sub;

      // Update to inactive subscription
      await prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionStatus: 'inactive',
          subscriptionExpiresAt: new Date(),
        },
      });

      // Profile should return inactive subscription
      const profileResponse = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(profileResponse.body.subscription_status).toBe('inactive');
      expect(profileResponse.body.subscription_expires_at).toBeInstanceOf(Date);
    });
  });
});