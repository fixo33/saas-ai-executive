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

/**
 * Tenant Isolation Security Test Suite
 *
 * Tests comprehensive tenant data isolation to ensure no data leaks between tenants.
 * Covers JWT security, database query validation, and user profile isolation.
 *
 * NOTE: Document and chat endpoints are not yet implemented in the API.
 * This test suite focuses on validating tenant isolation patterns for
 * currently implemented features (auth, user profile).
 */
describe('Tenant Isolation Security (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let jwtService: JwtService;

  // Tenant A data
  let tenantAToken: string;
  let tenantAUserId: string;
  let tenantATenantId: string;
  let tenantAEmail: string;

  // Tenant B data
  let tenantBToken: string;
  let tenantBUserId: string;
  let tenantBTenantId: string;
  let tenantBEmail: string;

  // Query logs for database validation
  const queryLogs: string[] = [];

  /**
   * Helper: Create tenant with user and return auth token
   */
  async function createTenantWithUser(
    email: string,
    companyName: string,
  ): Promise<{ token: string; userId: string; tenantId: string; email: string }> {
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        email,
        password: 'SecurePassword123!',
        name: `User ${companyName}`,
        company_name: companyName,
      })
      .expect(201);

    const token = response.body.access_token;

    // Decode JWT to extract user_id and tenant_id
    const [, payloadBase64] = token.split('.');
    const payload = JSON.parse(
      Buffer.from(payloadBase64, 'base64').toString(),
    );

    return {
      token,
      userId: payload.sub,
      tenantId: payload.tenant_id,
      email,
    };
  }

  /**
   * Helper: Decode JWT payload
   */
  function decodeJwt(token: string): any {
    const [, payloadBase64] = token.split('.');
    return JSON.parse(Buffer.from(payloadBase64, 'base64').toString());
  }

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
    jwtService = app.get<JwtService>(JwtService);

    // Enable Prisma query logging for database validation tests
    prisma.$on('query' as never, (e: any) => {
      queryLogs.push(e.query);
    });

    // Create Tenant A
    const tenantA = await createTenantWithUser(
      `tenant-a-${Date.now()}@example.com`,
      'Company A',
    );
    tenantAToken = tenantA.token;
    tenantAUserId = tenantA.userId;
    tenantATenantId = tenantA.tenantId;
    tenantAEmail = tenantA.email;

    // Create Tenant B
    const tenantB = await createTenantWithUser(
      `tenant-b-${Date.now()}@example.com`,
      'Company B',
    );
    tenantBToken = tenantB.token;
    tenantBUserId = tenantB.userId;
    tenantBTenantId = tenantB.tenantId;
    tenantBEmail = tenantB.email;
  });

  afterAll(async () => {
    // Cleanup Tenant A
    await prisma.session.deleteMany({
      where: { userId: tenantAUserId },
    });
    await prisma.user.deleteMany({
      where: { id: tenantAUserId },
    });
    await prisma.tenant.deleteMany({
      where: { id: tenantATenantId },
    });

    // Cleanup Tenant B
    await prisma.session.deleteMany({
      where: { userId: tenantBUserId },
    });
    await prisma.user.deleteMany({
      where: { id: tenantBUserId },
    });
    await prisma.tenant.deleteMany({
      where: { id: tenantBTenantId },
    });

    await app.close();
  });

  describe('JWT Token Manipulation Security (AC: 4)', () => {
    it('should reject JWT with modified tenant_id (invalid signature)', async () => {
      // Decode original token
      const [header, payload, signature] = tenantAToken.split('.');
      const decodedPayload = JSON.parse(
        Buffer.from(payload, 'base64').toString(),
      );

      // Modify tenant_id
      decodedPayload.tenant_id = tenantBTenantId;

      // Re-encode with modified payload (invalid signature)
      const modifiedPayload = Buffer.from(
        JSON.stringify(decodedPayload),
      ).toString('base64url');
      const modifiedToken = `${header}.${modifiedPayload}.${signature}`;

      // Attempt to use modified token
      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${modifiedToken}`)
        .expect(401);
    });

    it('should reject expired JWT token', async () => {
      // Create token with immediate expiration
      const expiredToken = jwtService.sign(
        {
          sub: tenantAUserId,
          tenant_id: tenantATenantId,
          email: tenantAEmail,
        },
        { expiresIn: '-1s' }, // Already expired
      );

      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${expiredToken}`)
        .expect(401);
    });

    it('should reject JWT without tenant_id claim', async () => {
      // Create token without tenant_id
      const invalidToken = jwtService.sign({
        sub: tenantAUserId,
        email: tenantAEmail,
        // Missing tenant_id
      });

      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${invalidToken}`)
        .expect(401);
    });

    it('should reject completely invalid JWT', async () => {
      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', 'Bearer invalid.jwt.token')
        .expect(401);
    });

    it('should reject request without Authorization header', async () => {
      await request(app.getHttpServer())
        .get('/user/profile')
        .expect(401);
    });
  });

  describe('Database Query Validation (AC: 5)', () => {
    beforeEach(() => {
      // Clear query logs before each test
      queryLogs.length = 0;
    });

    it('should include tenant_id filter in SELECT queries for user profile', async () => {
      await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(200);

      // Verify at least one query includes tenant_id in WHERE clause
      const hastenantIdFilter = queryLogs.some(
        (query) =>
          query.toLowerCase().includes('select') &&
          query.toLowerCase().includes('user') &&
          query.toLowerCase().includes('tenant_id'),
      );

      expect(hastenantIdFilter).toBe(true);
    });

    it('should include tenant_id in UPDATE queries for user profile', async () => {
      queryLogs.length = 0; // Clear logs

      await request(app.getHttpServer())
        .put('/user/profile')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .send({ name: 'Updated Name' })
        .expect(200);

      const hastenantIdUpdate = queryLogs.some(
        (query) =>
          query.toLowerCase().includes('update') &&
          query.toLowerCase().includes('user') &&
          query.toLowerCase().includes('tenant_id'),
      );

      expect(hastenantIdUpdate).toBe(true);
    });
  });

  describe('User Profile Isolation (AC: 3)', () => {
    it('should allow user to access their own profile', async () => {
      const response = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', tenantAUserId);
      expect(response.body).toHaveProperty('tenant_id', tenantATenantId);
    });

    it('should allow user to update their own profile', async () => {
      const response = await request(app.getHttpServer())
        .put('/user/profile')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .send({ name: 'Updated Name A' })
        .expect(200);

      expect(response.body).toHaveProperty('name', 'Updated Name A');
      expect(response.body).toHaveProperty('id', tenantAUserId);
    });

    it('should verify JWT contains correct tenant_id after login', async () => {
      const payload = decodeJwt(tenantAToken);

      expect(payload).toHaveProperty('sub', tenantAUserId);
      expect(payload).toHaveProperty('tenant_id', tenantATenantId);
      expect(payload).toHaveProperty('email');
    });

    it('should verify Tenant A and Tenant B have different tenant_ids', () => {
      expect(tenantATenantId).not.toBe(tenantBTenantId);
      expect(tenantAUserId).not.toBe(tenantBUserId);
    });
  });

  describe('Tenant Isolation via JWT (AC: 2, 3)', () => {
    it('should create separate tenants for each registration', async () => {
      // Verify tenants exist in database
      const tenantA = await prisma.tenant.findUnique({
        where: { id: tenantATenantId },
      });

      const tenantB = await prisma.tenant.findUnique({
        where: { id: tenantBTenantId },
      });

      expect(tenantA).toBeDefined();
      expect(tenantB).toBeDefined();
      expect(tenantA?.companyName).toBe('Company A');
      expect(tenantB?.companyName).toBe('Company B');
    });

    it('should assign users to correct tenants', async () => {
      const userA = await prisma.user.findUnique({
        where: { id: tenantAUserId },
      });

      const userB = await prisma.user.findUnique({
        where: { id: tenantBUserId },
      });

      expect(userA?.tenantId).toBe(tenantATenantId);
      expect(userB?.tenantId).toBe(tenantBTenantId);
    });

    it('should maintain tenant isolation across multiple logins', async () => {
      // Login as Tenant A
      const loginA = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: tenantAEmail,
          password: 'SecurePassword123!',
        })
        .expect(200);

      const payloadA = decodeJwt(loginA.body.access_token);

      // Login as Tenant B
      const loginB = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: tenantBEmail,
          password: 'SecurePassword123!',
        })
        .expect(200);

      const payloadB = decodeJwt(loginB.body.access_token);

      // Verify different tenant_ids
      expect(payloadA.tenant_id).toBe(tenantATenantId);
      expect(payloadB.tenant_id).toBe(tenantBTenantId);
      expect(payloadA.tenant_id).not.toBe(payloadB.tenant_id);
    });
  });

  describe('Full Multi-Tenant Registration Flow (AC: 11)', () => {
    it('should verify complete tenant isolation in registration flow', async () => {
      // Step 1: Register two new tenants
      const companyC = await createTenantWithUser(
        `company-c-${Date.now()}@example.com`,
        'Company C',
      );

      const companyD = await createTenantWithUser(
        `company-d-${Date.now()}@example.com`,
        'Company D',
      );

      // Step 2: Verify different tenant_ids
      expect(companyC.tenantId).not.toBe(companyD.tenantId);

      // Step 3: Each tenant can access their own profile
      const profileC = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${companyC.token}`)
        .expect(200);

      const profileD = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${companyD.token}`)
        .expect(200);

      expect(profileC.body.tenant_id).toBe(companyC.tenantId);
      expect(profileD.body.tenant_id).toBe(companyD.tenantId);

      // Step 4: Update profiles independently
      await request(app.getHttpServer())
        .put('/user/profile')
        .set('Authorization', `Bearer ${companyC.token}`)
        .send({ name: 'Updated C' })
        .expect(200);

      await request(app.getHttpServer())
        .put('/user/profile')
        .set('Authorization', `Bearer ${companyD.token}`)
        .send({ name: 'Updated D' })
        .expect(200);

      // Step 5: Verify isolation - each tenant has their own name
      const finalC = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${companyC.token}`)
        .expect(200);

      const finalD = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${companyD.token}`)
        .expect(200);

      expect(finalC.body.name).toBe('Updated C');
      expect(finalD.body.name).toBe('Updated D');

      // Cleanup
      await prisma.session.deleteMany({
        where: { userId: companyC.userId },
      });
      await prisma.user.delete({ where: { id: companyC.userId } });
      await prisma.tenant.delete({ where: { id: companyC.tenantId } });

      await prisma.session.deleteMany({
        where: { userId: companyD.userId },
      });
      await prisma.user.delete({ where: { id: companyD.userId } });
      await prisma.tenant.delete({ where: { id: companyD.tenantId } });
    });
  });
});
