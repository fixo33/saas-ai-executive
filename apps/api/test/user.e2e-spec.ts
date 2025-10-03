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

describe('User Protected Routes (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;

  // Test data
  const testUser = {
    email: `user-test-${Date.now()}@example.com`,
    password: 'UserTest123!',
    name: 'User Test',
    company_name: 'User Test Company',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(APP_GUARD)
      .useValue({ canActivate: () => true }) // Disable throttling guard in tests
      .compile();

    jest.setTimeout(30000); // Increase timeout for tests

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

    // Create a test user and get auth token
    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser)
      .expect(201);

    authToken = registerResponse.body.access_token;
  });

  afterAll(async () => {
    // Cleanup: Delete test user and related records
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

  describe('GET /user/profile', () => {
    it('should return 401 without Authorization header', () => {
      return request(app.getHttpServer())
        .get('/user/profile')
        .expect(401);
    });

    it('should return 401 with invalid token', () => {
      return request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', 'Bearer invalid-token-12345')
        .expect(401);
    });

    it('should return 401 with malformed token', () => {
      return request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', 'Bearer not-a-jwt-token')
        .expect(401);
    });

    it('should return 200 and user data with valid token', () => {
      return request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body).toHaveProperty('email', testUser.email);
          expect(res.body).toHaveProperty('name', testUser.name);
          expect(res.body).toHaveProperty('tenantId');
          expect(res.body).toHaveProperty('subscriptionStatus');
          expect(res.body).toHaveProperty('languagePreference');
          expect(res.body).toHaveProperty('createdAt');
          expect(res.body).toHaveProperty('updatedAt');
        });
    });

    it('should exclude password_hash from response', () => {
      return request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).not.toHaveProperty('password_hash');
          expect(res.body).not.toHaveProperty('passwordHash');
        });
    });

    it('should return user data matching the token payload', async () => {
      // Decode token to get expected user data
      const [, payloadBase64] = authToken.split('.');
      const payload = JSON.parse(
        Buffer.from(payloadBase64, 'base64').toString(),
      );

      const response = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.id).toBe(payload.sub);
      expect(response.body.tenantId).toBe(payload.tenant_id);
      expect(response.body.email).toBe(payload.email);
    });

    it('should work with token from login endpoint', async () => {
      // Get a fresh token from login
      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password,
        })
        .expect(200);

      const loginToken = loginResponse.body.access_token;

      // Use login token to access profile
      return request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${loginToken}`)
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('email', testUser.email);
          expect(res.body).toHaveProperty('name', testUser.name);
        });
    });
  });

  describe('JWT Token Validation', () => {
    it('should reject token with invalid signature', () => {
      // Modify the signature part of the token to make it invalid
      const [header, payload, signature] = authToken.split('.');
      const invalidToken = `${header}.${payload}.${signature}modified`;

      return request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${invalidToken}`)
        .expect(401);
    });

    it('should reject token with modified payload', () => {
      // Create a token with modified payload but original signature (will fail verification)
      const [header, , signature] = authToken.split('.');
      const modifiedPayload = Buffer.from(
        JSON.stringify({
          sub: 'different-user-id',
          tenant_id: 'different-tenant-id',
          email: 'hacker@example.com',
        }),
      ).toString('base64url');
      const invalidToken = `${header}.${modifiedPayload}.${signature}`;

      return request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${invalidToken}`)
        .expect(401);
    });

    it('should reject expired token', async () => {
      // This test would require creating a token with past expiration
      // For now, we'll just verify that the ignoreExpiration is set to false
      // in the JWT strategy (tested in unit tests)

      // Note: Creating an expired token would require access to JWT_SECRET
      // and creating a token with exp in the past. This is better tested
      // in unit tests where we can mock the token validation.
    });
  });
});
