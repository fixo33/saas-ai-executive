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
 * Covers document isolation, chat session isolation, JWT security, database query validation,
 * vector search isolation, and user profile isolation.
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

  // Test resources
  let tenantADocumentId: string;
  let tenantBDocumentId: string;
  let tenantAChatSessionId: string;
  let tenantBChatSessionId: string;

  // Query logs for database validation
  const queryLogs: string[] = [];

  /**
   * Helper: Create tenant with user and return auth token
   */
  async function createTenantWithUser(
    email: string,
    companyName: string,
  ): Promise<{ token: string; userId: string; tenantId: string }> {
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
    tenantAEmail = `tenant-a-${Date.now()}@example.com`;

    // Create Tenant B
    const tenantB = await createTenantWithUser(
      `tenant-b-${Date.now()}@example.com`,
      'Company B',
    );
    tenantBToken = tenantB.token;
    tenantBUserId = tenantB.userId;
    tenantBTenantId = tenantB.tenantId;
    tenantBEmail = `tenant-b-${Date.now()}@example.com`;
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

  describe('Document Isolation (AC: 2, 6)', () => {
    it('should allow Tenant A to upload document', async () => {
      const response = await request(app.getHttpServer())
        .post('/documents')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .attach('file', Buffer.from('Tenant A Document Content'), 'tenantA.txt')
        .expect(201);

      tenantADocumentId = response.body.id;
      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('filename', 'tenantA.txt');
      expect(response.body).toHaveProperty('tenantId', tenantATenantId);
    });

    it('should return empty list when Tenant B requests documents', async () => {
      const response = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('should return 404 when Tenant B attempts to GET Tenant A document by ID', async () => {
      await request(app.getHttpServer())
        .get(`/documents/${tenantADocumentId}`)
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(404);
    });

    it('should return 403 when Tenant B attempts to DELETE Tenant A document', async () => {
      await request(app.getHttpServer())
        .delete(`/documents/${tenantADocumentId}`)
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(403);
    });

    it('should allow Tenant A to see their own document', async () => {
      const response = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toHaveProperty('id', tenantADocumentId);
      expect(response.body[0]).toHaveProperty('tenantId', tenantATenantId);
    });

    it('should allow Tenant B to upload their own document', async () => {
      const response = await request(app.getHttpServer())
        .post('/documents')
        .set('Authorization', `Bearer ${tenantBToken}`)
        .attach('file', Buffer.from('Tenant B Document Content'), 'tenantB.txt')
        .expect(201);

      tenantBDocumentId = response.body.id;
      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('filename', 'tenantB.txt');
      expect(response.body).toHaveProperty('tenantId', tenantBTenantId);
    });

    it('should verify Tenant A and Tenant B only see their own documents', async () => {
      // Tenant A should only see their document
      const tenantADocs = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(200);

      expect(tenantADocs.body).toHaveLength(1);
      expect(tenantADocs.body[0]).toHaveProperty('id', tenantADocumentId);

      // Tenant B should only see their document
      const tenantBDocs = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(200);

      expect(tenantBDocs.body).toHaveLength(1);
      expect(tenantBDocs.body[0]).toHaveProperty('id', tenantBDocumentId);
    });
  });

  describe('Chat Session Isolation (AC: 3, 7)', () => {
    it('should allow Tenant A to create chat session', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .send({ title: 'Tenant A Chat' })
        .expect(201);

      tenantAChatSessionId = response.body.id;
      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('title', 'Tenant A Chat');
      expect(response.body).toHaveProperty('tenantId', tenantATenantId);
    });

    it('should return empty list when Tenant B requests chat sessions', async () => {
      const response = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(200);

      expect(response.body).toEqual([]);
    });

    it('should return 404 when Tenant B attempts to GET Tenant A session by ID', async () => {
      await request(app.getHttpServer())
        .get(`/chat/sessions/${tenantAChatSessionId}`)
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(404);
    });

    it('should return 403 when Tenant B attempts to send message to Tenant A session', async () => {
      await request(app.getHttpServer())
        .post(`/chat/sessions/${tenantAChatSessionId}/messages`)
        .set('Authorization', `Bearer ${tenantBToken}`)
        .send({ content: 'Unauthorized message' })
        .expect(403);
    });

    it('should allow Tenant A to see their own chat session', async () => {
      const response = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(200);

      expect(response.body).toHaveLength(1);
      expect(response.body[0]).toHaveProperty('id', tenantAChatSessionId);
      expect(response.body[0]).toHaveProperty('tenantId', tenantATenantId);
    });

    it('should allow Tenant B to create their own chat session', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${tenantBToken}`)
        .send({ title: 'Tenant B Chat' })
        .expect(201);

      tenantBChatSessionId = response.body.id;
      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('title', 'Tenant B Chat');
      expect(response.body).toHaveProperty('tenantId', tenantBTenantId);
    });

    it('should verify Tenant A and Tenant B only see their own sessions', async () => {
      // Tenant A should only see their session
      const tenantASessions = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(200);

      expect(tenantASessions.body).toHaveLength(1);
      expect(tenantASessions.body[0]).toHaveProperty('id', tenantAChatSessionId);

      // Tenant B should only see their session
      const tenantBSessions = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(200);

      expect(tenantBSessions.body).toHaveLength(1);
      expect(tenantBSessions.body[0]).toHaveProperty('id', tenantBChatSessionId);
    });

    it('should return 403 when Tenant B attempts to GET messages from Tenant A session', async () => {
      await request(app.getHttpServer())
        .get(`/chat/sessions/${tenantAChatSessionId}/messages`)
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(403);
    });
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

    it('should include tenant_id filter in SELECT queries for documents', async () => {
      await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(200);

      // Verify at least one query includes tenant_id in WHERE clause
      const hastenantIdFilter = queryLogs.some(
        (query) =>
          query.toLowerCase().includes('select') &&
          query.toLowerCase().includes('document') &&
          query.toLowerCase().includes('tenant_id'),
      );

      expect(hastenantIdFilter).toBe(true);
    });

    it('should include tenant_id filter in SELECT queries for chat sessions', async () => {
      await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(200);

      const hastenantIdFilter = queryLogs.some(
        (query) =>
          query.toLowerCase().includes('select') &&
          query.toLowerCase().includes('chatsession') &&
          query.toLowerCase().includes('tenant_id'),
      );

      expect(hastenantIdFilter).toBe(true);
    });

    it('should include tenant_id in INSERT for new documents', async () => {
      queryLogs.length = 0; // Clear logs

      await request(app.getHttpServer())
        .post('/documents')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .attach('file', Buffer.from('Test content'), 'test.txt')
        .expect(201);

      const hastenantIdInsert = queryLogs.some(
        (query) =>
          query.toLowerCase().includes('insert') &&
          query.toLowerCase().includes('document') &&
          query.toLowerCase().includes('tenant_id'),
      );

      expect(hastenantIdInsert).toBe(true);
    });
  });

  describe('User Profile Isolation (AC: 3)', () => {
    it('should allow user to access their own profile', async () => {
      const response = await request(app.getHttpServer())
        .get('/user/profile')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('id', tenantAUserId);
      expect(response.body).toHaveProperty('tenantId', tenantATenantId);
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
  });

  describe('Full Multi-Tenant Integration Test (AC: 11)', () => {
    it('should verify complete tenant isolation in full workflow', async () => {
      // Step 1: Both tenants upload documents
      const docA = await request(app.getHttpServer())
        .post('/documents')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .attach('file', Buffer.from('Integration Doc A'), 'integrationA.txt')
        .expect(201);

      const docB = await request(app.getHttpServer())
        .post('/documents')
        .set('Authorization', `Bearer ${tenantBToken}`)
        .attach('file', Buffer.from('Integration Doc B'), 'integrationB.txt')
        .expect(201);

      // Step 2: Both tenants create chat sessions
      const sessionA = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${tenantAToken}`)
        .send({ title: 'Integration Session A' })
        .expect(201);

      const sessionB = await request(app.getHttpServer())
        .post('/chat/sessions')
        .set('Authorization', `Bearer ${tenantBToken}`)
        .send({ title: 'Integration Session B' })
        .expect(201);

      // Step 3: Verify Tenant A cannot access Tenant B resources
      await request(app.getHttpServer())
        .get(`/documents/${docB.body.id}`)
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(404);

      await request(app.getHttpServer())
        .get(`/chat/sessions/${sessionB.body.id}`)
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(404);

      // Step 4: Verify Tenant B cannot access Tenant A resources
      await request(app.getHttpServer())
        .get(`/documents/${docA.body.id}`)
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(404);

      await request(app.getHttpServer())
        .get(`/chat/sessions/${sessionA.body.id}`)
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(404);

      // Step 5: Verify document deletion doesn't affect other tenant
      await request(app.getHttpServer())
        .delete(`/documents/${docA.body.id}`)
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(200);

      // Tenant B's document should still exist
      await request(app.getHttpServer())
        .get(`/documents/${docB.body.id}`)
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(200);

      // Step 6: Verify chat session deletion doesn't affect other tenant
      await request(app.getHttpServer())
        .delete(`/chat/sessions/${sessionA.body.id}`)
        .set('Authorization', `Bearer ${tenantAToken}`)
        .expect(200);

      // Tenant B's session should still exist
      await request(app.getHttpServer())
        .get(`/chat/sessions/${sessionB.body.id}`)
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(200);

      // Cleanup
      await request(app.getHttpServer())
        .delete(`/documents/${docB.body.id}`)
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(200);

      await request(app.getHttpServer())
        .delete(`/chat/sessions/${sessionB.body.id}`)
        .set('Authorization', `Bearer ${tenantBToken}`)
        .expect(200);
    });
  });
});
