/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */

/* eslint-disable @typescript-eslint/no-unsafe-argument */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('User Profile Management (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;

  // Test data
  const testUser = {
    email: `profile-test-${Date.now()}@example.com`,
    password: 'ProfileTest123!',
    name: 'Profile Test User',
    company_name: 'Profile Test Company',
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
    it('should return user profile with company_name from joined Tenant', async () => {
      const response = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('email', testUser.email);
      expect(response.body).toHaveProperty('name', testUser.name);
      expect(response.body).toHaveProperty('tenant_id');
      expect(response.body).toHaveProperty(
        'company_name',
        testUser.company_name,
      );
      expect(response.body).toHaveProperty('subscription_status');
      expect(response.body).toHaveProperty('subscription_expires_at');
      expect(response.body).toHaveProperty('language_preference');
      expect(response.body).toHaveProperty('created_at');

      // Ensure password_hash is excluded
      expect(response.body).not.toHaveProperty('password_hash');
      expect(response.body).not.toHaveProperty('passwordHash');
    });

    it('should return 401 without JWT', () => {
      return request(app.getHttpServer()).get('/user/profile').expect(401);
    });
  });

  describe('PUT /user/profile', () => {
    it('should update user name with valid data', async () => {
      const updatedName = 'Updated Profile Name';

      const response = await request(app.getHttpServer())
        .put('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: updatedName })
        .expect(200);

      expect(response.body).toHaveProperty('name', updatedName);
      expect(response.body).toHaveProperty('email', testUser.email);
      expect(response.body).toHaveProperty(
        'company_name',
        testUser.company_name,
      );
      expect(response.body).not.toHaveProperty('password_hash');
      expect(response.body).not.toHaveProperty('passwordHash');

      // Verify the change persisted by fetching profile again
      const profileResponse = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(profileResponse.body.name).toBe(updatedName);
    });

    it('should return 400 with empty name', () => {
      return request(app.getHttpServer())
        .put('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '' })
        .expect(400);
    });

    it('should return 400 with name less than 2 characters', () => {
      return request(app.getHttpServer())
        .put('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'A' })
        .expect(400);
    });

    it('should return 400 with name exceeding 255 characters', () => {
      const longName = 'A'.repeat(256);

      return request(app.getHttpServer())
        .put('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: longName })
        .expect(400);
    });

    it('should return 400 when name is missing', () => {
      return request(app.getHttpServer())
        .put('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({})
        .expect(400);
    });

    it('should return 401 without JWT', () => {
      return request(app.getHttpServer())
        .put('/user/profile')
        .send({ name: 'New Name' })
        .expect(401);
    });

    it('should reject request with extra fields (email, tenant_id)', async () => {
      // Try to send immutable fields (should be rejected by forbidNonWhitelisted validation)
      await request(app.getHttpServer())
        .put('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Valid Name Change',
          email: 'hacker@example.com', // Not allowed in UpdateUserDto
          tenant_id: 'different-tenant', // Not allowed in UpdateUserDto
        })
        .expect(400);

      // Verify that sending only whitelisted field (name) works
      const response = await request(app.getHttpServer())
        .put('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Valid Name Only',
        })
        .expect(200);

      expect(response.body.name).toBe('Valid Name Only');
    });

    it('should maintain tenant isolation when updating', async () => {
      // Update the profile
      await request(app.getHttpServer())
        .put('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'Tenant Isolated Name' })
        .expect(200);

      // Verify the user still belongs to the same tenant
      const profileResponse = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(profileResponse.body).toHaveProperty('tenant_id');
      expect(profileResponse.body).toHaveProperty(
        'company_name',
        testUser.company_name,
      );
    });
  });
});
