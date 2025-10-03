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

describe('Authentication (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  // Test data
  const testUser = {
    email: `test-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Test User',
    company_name: 'Test Company',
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

  describe('/auth/register (POST)', () => {
    it('should register a new user successfully', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send(testUser)
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('user');
          expect(res.body).toHaveProperty('access_token');
          expect(res.body.user).toHaveProperty('id');
          expect(res.body.user).toHaveProperty('email', testUser.email);
          expect(res.body.user).toHaveProperty('name', testUser.name);
          expect(res.body.user).not.toHaveProperty('passwordHash');
          expect(res.body.user).not.toHaveProperty('password_hash');
          expect(typeof res.body.access_token).toBe('string');
        });
    });

    it('should return 409 when email already exists', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send(testUser)
        .expect(409)
        .expect((res) => {
          expect(res.body).toHaveProperty(
            'message',
            'Email already registered',
          );
        });
    });

    it('should return 400 for invalid email format', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          ...testUser,
          email: 'invalid-email',
        })
        .expect(400);
    });

    it('should return 400 for missing required fields', () => {
      return request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: testUser.email,
          password: testUser.password,
          // Missing name and company_name
        })
        .expect(400);
    });
  });

  describe('/auth/login (POST)', () => {
    it('should login successfully with valid credentials', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password,
        })
        .expect(200)
        .expect((res) => {
          expect(res.body).toHaveProperty('user');
          expect(res.body).toHaveProperty('access_token');
          expect(res.body.user).toHaveProperty('email', testUser.email);
          expect(res.body.user).not.toHaveProperty('passwordHash');
          expect(res.body.user).not.toHaveProperty('password_hash');
          expect(typeof res.body.access_token).toBe('string');
          expect(res.body.access_token).toMatch(/^eyJ/); // JWT token starts with eyJ
        });
    });

    it('should return 401 for non-existent email', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'SomePassword123!',
        })
        .expect(401)
        .expect((res) => {
          expect(res.body).toHaveProperty('message', 'Invalid credentials');
        });
    });

    it('should return 401 for incorrect password', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
          password: 'WrongPassword999!',
        })
        .expect(401)
        .expect((res) => {
          expect(res.body).toHaveProperty('message', 'Invalid credentials');
        });
    });

    it('should return 400 for invalid email format', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'invalid-email',
          password: testUser.password,
        })
        .expect(400);
    });

    it('should return 400 for missing password', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
        })
        .expect(400);
    });

    it('should return 400 for missing email', () => {
      return request(app.getHttpServer())
        .post('/auth/login')
        .send({
          password: testUser.password,
        })
        .expect(400);
    });

    it('should create session record in database on successful login', async () => {
      // Login to create session
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password,
        })
        .expect(200);

      // Get user to check sessions
      const user = await prisma.user.findUnique({
        where: { email: testUser.email },
        include: { sessions: true },
      });

      expect(user).toBeDefined();
      expect(user?.sessions.length).toBeGreaterThan(0);

      const latestSession = user?.sessions[user.sessions.length - 1];
      expect(latestSession?.tokenHash).toBeDefined();
      expect(latestSession?.tokenHash).toMatch(/^\$2b\$/); // bcrypt hash
      expect(latestSession?.expiresAt).toBeInstanceOf(Date);

      // Verify expiration is ~7 days from now
      const now = new Date();
      const expiresAt = new Date(latestSession!.expiresAt);
      const diffDays =
        (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      expect(diffDays).toBeGreaterThan(6.9);
      expect(diffDays).toBeLessThan(7.1);
    });
  });

  describe('Integration: Registration + Login', () => {
    it('should allow user to register and then login immediately', async () => {
      const newUser = {
        email: `integration-${Date.now()}@example.com`,
        password: 'IntegrationTest123!',
        name: 'Integration Test',
        company_name: 'Integration Corp',
      };

      // Register
      const registerResponse = await request(app.getHttpServer())
        .post('/auth/register')
        .send(newUser)
        .expect(201);

      const registrationToken = registerResponse.body.access_token;

      // Login immediately
      const loginResponse = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: newUser.email,
          password: newUser.password,
        })
        .expect(200);

      const loginToken = loginResponse.body.access_token;

      // Verify both tokens are valid JWT strings
      expect(registrationToken).toMatch(/^eyJ/);
      expect(loginToken).toMatch(/^eyJ/);

      // Decode both tokens to verify they have the same user_id and tenant_id
      const [, regPayloadBase64] = registrationToken.split('.');
      const [, loginPayloadBase64] = loginToken.split('.');
      const regPayload = JSON.parse(
        Buffer.from(regPayloadBase64, 'base64').toString(),
      );
      const loginPayload = JSON.parse(
        Buffer.from(loginPayloadBase64, 'base64').toString(),
      );

      // Verify same user identity in both tokens
      expect(regPayload.sub).toBe(loginPayload.sub);
      expect(regPayload.tenant_id).toBe(loginPayload.tenant_id);
      expect(regPayload.email).toBe(loginPayload.email);
      expect(registerResponse.body.user.id).toBe(loginResponse.body.user.id);
      expect(registerResponse.body.user.email).toBe(
        loginResponse.body.user.email,
      );

      // Cleanup
      await prisma.session.deleteMany({
        where: { user: { email: newUser.email } },
      });
      await prisma.user.delete({ where: { email: newUser.email } });
    });
  });

  describe('JWT Token Validation', () => {
    it('should generate JWT token with correct payload structure', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password,
        })
        .expect(200);

      const token = response.body.access_token;

      // Decode JWT token (base64 decode the payload part)
      const [, payloadBase64] = token.split('.');
      const payload = JSON.parse(
        Buffer.from(payloadBase64, 'base64').toString(),
      );

      expect(payload).toHaveProperty('sub'); // User ID
      expect(payload).toHaveProperty('tenant_id');
      expect(payload).toHaveProperty('email', testUser.email);
      expect(payload).toHaveProperty('iat'); // Issued at
      expect(payload).toHaveProperty('exp'); // Expiration

      // Verify expiration is ~7 days from iat
      const expirationSeconds = payload.exp - payload.iat;
      const expirationDays = expirationSeconds / (60 * 60 * 24);
      expect(expirationDays).toBeGreaterThan(6.9);
      expect(expirationDays).toBeLessThan(7.1);
    });
  });
});
