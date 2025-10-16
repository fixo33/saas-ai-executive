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
import { promises as fs } from 'fs';
import { join } from 'path';

describe('Documents Upload (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;
  let tenantId: string;
  let userId: string;

  // Test data
  const testUser = {
    email: `doc-test-${Date.now()}@example.com`,
    password: 'TestPassword123!',
    name: 'Document Test User',
    company_name: 'Document Test Company',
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

    // Create test fixtures (mock files)
    await createTestFixtures();

    // Register test user and get auth token
    const registerResponse = await request(app.getHttpServer())
      .post('/auth/register')
      .send(testUser);

    authToken = registerResponse.body.access_token;
    tenantId = registerResponse.body.user.tenant_id;
    userId = registerResponse.body.user.id;
  });

  afterAll(async () => {
    // Cleanup: Delete uploaded files
    try {
      const uploadDir = join(process.cwd(), 'uploads', tenantId);
      await fs.rm(uploadDir, { recursive: true, force: true });
    } catch (error) {
      // Ignore errors if directory doesn't exist
    }

    // Cleanup: Delete test documents
    await prisma.document.deleteMany({
      where: { tenantId: tenantId },
    });

    // Cleanup: Delete test user and related records
    await prisma.session.deleteMany({
      where: { userId: userId },
    });

    await prisma.user.deleteMany({
      where: { email: testUser.email },
    });

    // Delete test fixtures
    await deleteTestFixtures();

    await app.close();
  });

  describe('POST /documents/upload', () => {
    it('should upload PDF document successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('filename', 'test.pdf');
      expect(response.body).toHaveProperty('upload_status', 'pending');
      expect(response.body).toHaveProperty('upload_date');

      // Verify database record
      const document = await prisma.document.findUnique({
        where: { id: response.body.id },
      });

      expect(document).toBeDefined();
      expect(document?.tenantId).toBe(tenantId);
      expect(document?.filename).toBe('test.pdf');
      expect(document?.fileType).toBe('pdf');
      expect(document?.processingStatus).toBe('pending');

      // Verify file exists on disk
      const filePath = join(process.cwd(), document!.filePath);
      const fileExists = await fs
        .access(filePath)
        .then(() => true)
        .catch(() => false);
      expect(fileExists).toBe(true);
    });

    it('should upload DOCX document successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.docx')
        .expect(201);

      expect(response.body).toHaveProperty('filename', 'test.docx');
      expect(response.body).toHaveProperty('upload_status', 'pending');

      // Verify database record has correct file type
      const document = await prisma.document.findUnique({
        where: { id: response.body.id },
      });
      expect(document?.fileType).toBe('docx');
    });

    it('should upload XLSX document successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.xlsx')
        .expect(201);

      expect(response.body).toHaveProperty('filename', 'test.xlsx');
      expect(response.body).toHaveProperty('upload_status', 'pending');

      // Verify database record has correct file type
      const document = await prisma.document.findUnique({
        where: { id: response.body.id },
      });
      expect(document?.fileType).toBe('xlsx');
    });

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer())
        .post('/documents/upload')
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(401);
    });

    it('should return 400 when no file is uploaded', async () => {
      const response = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body).toHaveProperty('message', 'No file uploaded');
    });

    it('should return 400 for unsupported file type (TXT)', async () => {
      const response = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.txt')
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Invalid file type');
      expect(response.body.message).toContain('test.txt');
    });

    it('should return 400 for file over 10MB', async () => {
      // Create a temporary large file (11MB)
      const largeFilePath = 'apps/api/test/fixtures/large.pdf';
      const largeFileSize = 11 * 1024 * 1024; // 11MB
      await fs.writeFile(largeFilePath, Buffer.alloc(largeFileSize));

      const response = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', largeFilePath)
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('File too large');

      // Cleanup large file
      await fs.unlink(largeFilePath);
    });

    it('should store file in correct tenant directory', async () => {
      const response = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      const document = await prisma.document.findUnique({
        where: { id: response.body.id },
      });

      // File path should contain tenant ID
      expect(document?.filePath).toContain(tenantId);
      expect(document?.filePath).toMatch(
        /^\/uploads\/[^/]+\/[a-f0-9-]+-test\.pdf$/,
      );
    });

    it('should generate unique filename with UUID prefix', async () => {
      // Upload same file twice
      const response1 = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      const response2 = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      const doc1 = await prisma.document.findUnique({
        where: { id: response1.body.id },
      });

      const doc2 = await prisma.document.findUnique({
        where: { id: response2.body.id },
      });

      // File paths should be different
      expect(doc1?.filePath).not.toBe(doc2?.filePath);

      // Both should have UUID prefix
      expect(doc1?.filePath).toMatch(/[a-f0-9-]{36}/);
      expect(doc2?.filePath).toMatch(/[a-f0-9-]{36}/);
    });

    it('should enforce tenant isolation - document has correct tenant_id from JWT', async () => {
      const response = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      const document = await prisma.document.findUnique({
        where: { id: response.body.id },
      });

      // Document must have tenant_id from JWT
      expect(document?.tenantId).toBe(tenantId);
    });
  });

  describe('GET /documents', () => {
    beforeEach(async () => {
      // Clean up existing documents before each test
      await prisma.document.deleteMany({
        where: { tenantId: tenantId },
      });
    });

    it('should return empty array when no documents exist', async () => {
      const response = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('documents');
      expect(response.body.documents).toEqual([]);
    });

    it('should return list of documents for authenticated tenant', async () => {
      // Upload two documents first
      await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf');

      await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.docx');

      // Fetch document list
      const response = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.documents).toBeInstanceOf(Array);
      expect(response.body.documents).toHaveLength(2);

      // Verify document structure
      const doc = response.body.documents[0];
      expect(doc).toHaveProperty('id');
      expect(doc).toHaveProperty('filename');
      expect(doc).toHaveProperty('file_type');
      expect(doc).toHaveProperty('file_path');
      expect(doc).toHaveProperty('file_size_bytes');
      expect(doc).toHaveProperty('processing_status');
      expect(doc).toHaveProperty('error_message');
      expect(doc).toHaveProperty('upload_date');
      expect(doc).toHaveProperty('updated_at');
    });

    it('should return documents ordered by upload date (most recent first)', async () => {
      // Upload three documents with small delays
      const doc1 = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf');

      await new Promise((resolve) => setTimeout(resolve, 100));

      const doc2 = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.docx');

      await new Promise((resolve) => setTimeout(resolve, 100));

      const doc3 = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.xlsx');

      // Fetch document list
      const response = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.documents).toHaveLength(3);

      // Most recent should be first
      expect(response.body.documents[0].id).toBe(doc3.body.id);
      expect(response.body.documents[1].id).toBe(doc2.body.id);
      expect(response.body.documents[2].id).toBe(doc1.body.id);
    });

    it('should enforce tenant isolation - only return documents for current tenant', async () => {
      // Upload document for current tenant
      await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf');

      // Create a second tenant and user
      const tenant2User = {
        email: `doc-test-tenant2-${Date.now()}@example.com`,
        password: 'TestPassword123!',
        name: 'Tenant 2 User',
        company_name: 'Tenant 2 Company',
      };

      const registerResponse2 = await request(app.getHttpServer())
        .post('/auth/register')
        .send(tenant2User);

      const authToken2 = registerResponse2.body.access_token;
      const tenantId2 = registerResponse2.body.user.tenant_id;
      const userId2 = registerResponse2.body.user.id;

      // Upload document for second tenant
      await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken2}`)
        .attach('file', 'apps/api/test/fixtures/test.docx');

      // Fetch documents for first tenant
      const response1 = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Should only see 1 document (own tenant's document)
      expect(response1.body.documents).toHaveLength(1);
      expect(response1.body.documents[0].filename).toBe('test.pdf');

      // Fetch documents for second tenant
      const response2 = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken2}`)
        .expect(200);

      // Should only see 1 document (own tenant's document)
      expect(response2.body.documents).toHaveLength(1);
      expect(response2.body.documents[0].filename).toBe('test.docx');

      // Cleanup second tenant
      await prisma.document.deleteMany({ where: { tenantId: tenantId2 } });
      await prisma.session.deleteMany({ where: { userId: userId2 } });
      await prisma.user.deleteMany({ where: { email: tenant2User.email } });
      await prisma.tenant.deleteMany({ where: { id: tenantId2 } });
    });

    it('should return 401 when not authenticated', async () => {
      await request(app.getHttpServer()).get('/documents').expect(401);
    });

    it('should include processing_status field with correct values', async () => {
      // Upload a document
      await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf');

      // Fetch documents
      const response = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.documents[0].processing_status).toBe('pending');
    });

    it('should include file_type field with correct values', async () => {
      // Upload different file types
      await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf');

      await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.docx');

      await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.xlsx');

      // Fetch documents
      const response = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const fileTypes = response.body.documents.map(
        (doc: any) => doc.file_type,
      );
      expect(fileTypes).toContain('pdf');
      expect(fileTypes).toContain('docx');
      expect(fileTypes).toContain('xlsx');
    });

    it('should include pagination metadata', async () => {
      // Upload a document
      await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf');

      // Fetch documents
      const response = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('pagination');
      expect(response.body.pagination).toHaveProperty('total', 1);
      expect(response.body.pagination).toHaveProperty('limit', 50);
      expect(response.body.pagination).toHaveProperty('offset', 0);
    });

    it('should support pagination with limit and offset', async () => {
      // Upload multiple documents
      const docIds: string[] = [];
      for (let i = 0; i < 5; i++) {
        const response = await request(app.getHttpServer())
          .post('/documents/upload')
          .set('Authorization', `Bearer ${authToken}`)
          .attach('file', 'apps/api/test/fixtures/test.pdf');
        docIds.push(response.body.id);
      }

      // Fetch with limit=2, offset=0
      const response1 = await request(app.getHttpServer())
        .get('/documents?limit=2&offset=0')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response1.body.documents).toHaveLength(2);
      expect(response1.body.pagination.limit).toBe(2);
      expect(response1.body.pagination.offset).toBe(0);
      expect(response1.body.pagination.total).toBe(5);

      // Fetch with limit=2, offset=2
      const response2 = await request(app.getHttpServer())
        .get('/documents?limit=2&offset=2')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response2.body.documents).toHaveLength(2);
      expect(response2.body.pagination.limit).toBe(2);
      expect(response2.body.pagination.offset).toBe(2);
      expect(response2.body.pagination.total).toBe(5);

      // Fetch with limit=2, offset=4 (should return 1 document)
      const response3 = await request(app.getHttpServer())
        .get('/documents?limit=2&offset=4')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response3.body.documents).toHaveLength(1);
      expect(response3.body.pagination.limit).toBe(2);
      expect(response3.body.pagination.offset).toBe(4);
      expect(response3.body.pagination.total).toBe(5);
    });

    it('should support status filtering', async () => {
      // Upload documents
      await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf');

      await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.docx');

      // Give time for processing status changes
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Fetch all documents
      const allResponse = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(allResponse.body.documents.length).toBeGreaterThan(0);

      // Filter by pending status
      const pendingResponse = await request(app.getHttpServer())
        .get('/documents?status=pending')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Filter by failed status
      const failedResponse = await request(app.getHttpServer())
        .get('/documents?status=failed')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Verify filtering works (documents should be either pending or failed due to AI Worker being unavailable)
      expect(allResponse.body.documents.length).toBe(
        pendingResponse.body.documents.length +
          failedResponse.body.documents.length,
      );
    });

    it('should support combined status filtering and pagination', async () => {
      // Upload documents
      for (let i = 0; i < 3; i++) {
        await request(app.getHttpServer())
          .post('/documents/upload')
          .set('Authorization', `Bearer ${authToken}`)
          .attach('file', 'apps/api/test/fixtures/test.pdf');
      }

      // Give time for processing status changes
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Filter by failed status with pagination
      const response = await request(app.getHttpServer())
        .get('/documents?status=failed&limit=2&offset=0')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.documents.length).toBeLessThanOrEqual(2);
      expect(response.body.pagination.limit).toBe(2);
      expect(response.body.pagination.offset).toBe(0);

      // All documents should have failed status
      response.body.documents.forEach((doc: any) => {
        expect(doc.processing_status).toBe('failed');
      });
    });

    it('should return default pagination values when no query params provided', async () => {
      // Upload a document
      await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf');

      // Fetch without query params
      const response = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.pagination.limit).toBe(50);
      expect(response.body.pagination.offset).toBe(0);
    });
  });

  describe('AI Processing Integration', () => {
    beforeEach(async () => {
      // Clean up existing documents before each test
      await prisma.document.deleteMany({
        where: { tenantId: tenantId },
      });
    });

    it('should handle AI processing gracefully when AI Worker is unavailable', async () => {
      // Upload document - should succeed even if AI Worker is not available
      const uploadResponse = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      // Give some time for async processing to be attempted
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Fetch document status - should be 'failed' due to AI Worker unavailability
      const getResponse = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(getResponse.body.documents).toHaveLength(1);
      expect(getResponse.body.documents[0].processing_status).toBe('failed');
      expect(getResponse.body.documents[0].error_message).toContain(
        'AI Worker',
      );
    });

    it('should maintain initial pending status immediately after upload', async () => {
      // Upload document
      const uploadResponse = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      // Document should initially have 'pending' status in upload response
      expect(uploadResponse.body.upload_status).toBe('pending');

      // Fetch document immediately - should still be 'pending' or transition to 'processing'
      const getResponse = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(getResponse.body.documents).toHaveLength(1);
      expect(['pending', 'processing', 'failed']).toContain(
        getResponse.body.documents[0].processing_status,
      );
    });

    it('should upload successfully even if AI processing fails', async () => {
      // Upload document - should succeed regardless of AI Worker status
      const uploadResponse = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      // Upload should return document details
      expect(uploadResponse.body).toHaveProperty('id');
      expect(uploadResponse.body).toHaveProperty('filename', 'test.pdf');
      expect(uploadResponse.body).toHaveProperty('upload_status', 'pending');

      // Document should be saved to database
      const document = await prisma.document.findUnique({
        where: { id: uploadResponse.body.id },
      });
      expect(document).toBeDefined();
      expect(document?.filename).toBe('test.pdf');

      // Give time for async processing to be attempted
      await new Promise((resolve) => setTimeout(resolve, 500));
    });

    it('should trigger AI processing for all supported file types', async () => {
      const fileTypes = ['test.pdf', 'test.docx', 'test.xlsx'];
      const documentIds: string[] = [];

      // Upload each file type
      for (const fileName of fileTypes) {
        const response = await request(app.getHttpServer())
          .post('/documents/upload')
          .set('Authorization', `Bearer ${authToken}`)
          .attach('file', `apps/api/test/fixtures/${fileName}`)
          .expect(201);

        documentIds.push(response.body.id);
      }

      // Give time for async processing to be attempted
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Check status for all documents
      const getResponse = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(getResponse.body.documents).toHaveLength(3);

      // All documents should have attempted AI processing (and failed since AI Worker is not running)
      for (const doc of getResponse.body.documents) {
        expect(['processing', 'failed']).toContain(doc.processing_status);
        if (doc.processing_status === 'failed') {
          expect(doc.error_message).toBeTruthy();
        }
      }
    });
  });

  describe('DELETE /documents/:id', () => {
    beforeEach(async () => {
      // Clean up existing documents before each test
      await prisma.document.deleteMany({
        where: { tenantId: tenantId },
      });
    });

    it('should delete document successfully for authenticated user', async () => {
      // Upload a document first
      const uploadResponse = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      const documentId = uploadResponse.body.id;

      // Verify document exists before deletion
      const documentBeforeDeletion = await prisma.document.findUnique({
        where: { id: documentId },
      });
      expect(documentBeforeDeletion).toBeDefined();

      // Delete the document
      const deleteResponse = await request(app.getHttpServer())
        .delete(`/documents/${documentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(deleteResponse.body).toHaveProperty(
        'message',
        'Document deleted successfully',
      );

      // Verify document is removed from database
      const documentAfterDeletion = await prisma.document.findUnique({
        where: { id: documentId },
      });
      expect(documentAfterDeletion).toBeNull();

      // Verify file is removed from filesystem
      const filePath = join(process.cwd(), documentBeforeDeletion!.filePath);
      const fileExists = await fs
        .access(filePath)
        .then(() => true)
        .catch(() => false);
      expect(fileExists).toBe(false);
    });

    it('should return 403 Forbidden when trying to delete document from different tenant', async () => {
      // Upload a document for current tenant
      const uploadResponse = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      const documentId = uploadResponse.body.id;

      // Create a second tenant and user
      const tenant2User = {
        email: `delete-test-tenant2-${Date.now()}@example.com`,
        password: 'TestPassword123!',
        name: 'Tenant 2 User',
        company_name: 'Tenant 2 Company',
      };

      const registerResponse2 = await request(app.getHttpServer())
        .post('/auth/register')
        .send(tenant2User);

      const authToken2 = registerResponse2.body.access_token;
      const tenantId2 = registerResponse2.body.user.tenant_id;
      const userId2 = registerResponse2.body.user.id;

      // Try to delete document with second tenant's token
      const deleteResponse = await request(app.getHttpServer())
        .delete(`/documents/${documentId}`)
        .set('Authorization', `Bearer ${authToken2}`)
        .expect(403);

      expect(deleteResponse.body).toHaveProperty(
        'message',
        'You do not have permission to delete this document',
      );

      // Document should still exist
      const documentStillExists = await prisma.document.findUnique({
        where: { id: documentId },
      });
      expect(documentStillExists).toBeDefined();

      // Cleanup second tenant
      await prisma.session.deleteMany({ where: { userId: userId2 } });
      await prisma.user.deleteMany({ where: { email: tenant2User.email } });
      await prisma.tenant.deleteMany({ where: { id: tenantId2 } });
    });

    it('should return 404 Not Found when trying to delete non-existent document', async () => {
      const nonExistentId = '550e8400-e29b-41d4-a716-446655440000';

      const deleteResponse = await request(app.getHttpServer())
        .delete(`/documents/${nonExistentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(deleteResponse.body).toHaveProperty(
        'message',
        'Document not found',
      );
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      // Upload a document first
      const uploadResponse = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      const documentId = uploadResponse.body.id;

      // Try to delete without authentication
      await request(app.getHttpServer())
        .delete(`/documents/${documentId}`)
        .expect(401);
    });

    it('should decrement TenantUsage.documentsUploaded counter after successful deletion', async () => {
      // Get initial usage count
      const usageBefore = await prisma.tenantUsage.findUnique({
        where: { tenantId },
      });

      const initialCount = usageBefore?.documentsUploaded || 0;

      // Upload a document
      const uploadResponse = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      // Verify count incremented
      const usageAfterUpload = await prisma.tenantUsage.findUnique({
        where: { tenantId },
      });
      expect(usageAfterUpload?.documentsUploaded).toBe(initialCount + 1);

      // Delete the document
      await request(app.getHttpServer())
        .delete(`/documents/${uploadResponse.body.id}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Verify count decremented back to initial value
      const usageAfterDeletion = await prisma.tenantUsage.findUnique({
        where: { tenantId },
      });
      expect(usageAfterDeletion?.documentsUploaded).toBe(initialCount);
    });

    it('should handle multiple document deletions correctly', async () => {
      // Upload multiple documents
      const documentIds: string[] = [];
      for (let i = 0; i < 3; i++) {
        const response = await request(app.getHttpServer())
          .post('/documents/upload')
          .set('Authorization', `Bearer ${authToken}`)
          .attach('file', 'apps/api/test/fixtures/test.pdf');
        documentIds.push(response.body.id);
      }

      // Verify all documents exist
      expect(documentIds).toHaveLength(3);
      for (const id of documentIds) {
        const doc = await prisma.document.findUnique({ where: { id } });
        expect(doc).toBeDefined();
      }

      // Delete all documents
      for (const id of documentIds) {
        await request(app.getHttpServer())
          .delete(`/documents/${id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);
      }

      // Verify all documents are deleted
      for (const id of documentIds) {
        const doc = await prisma.document.findUnique({ where: { id } });
        expect(doc).toBeNull();
      }

      // Verify documents list is empty
      const documentsResponse = await request(app.getHttpServer())
        .get('/documents')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(documentsResponse.body.documents).toHaveLength(0);
    });

    it('should maintain transaction integrity - delete document and decrement usage counter atomically', async () => {
      // Upload a document
      const uploadResponse = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      const documentId = uploadResponse.body.id;

      // Get usage before deletion
      const usageBefore = await prisma.tenantUsage.findUnique({
        where: { tenantId },
      });

      // Delete the document
      await request(app.getHttpServer())
        .delete(`/documents/${documentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      // Get usage after deletion
      const usageAfter = await prisma.tenantUsage.findUnique({
        where: { tenantId },
      });

      // Both operations should have succeeded
      expect(usageAfter?.documentsUploaded).toBe(
        (usageBefore?.documentsUploaded || 0) - 1,
      );

      // Document should be deleted
      const document = await prisma.document.findUnique({
        where: { id: documentId },
      });
      expect(document).toBeNull();
    });

    it('should handle file deletion errors gracefully (document should still be deleted from database)', async () => {
      // Upload a document
      const uploadResponse = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .attach('file', 'apps/api/test/fixtures/test.pdf')
        .expect(201);

      const documentId = uploadResponse.body.id;

      // Get the file path and delete it manually to simulate file deletion error
      const document = await prisma.document.findUnique({
        where: { id: documentId },
      });

      if (document) {
        const filePath = join(process.cwd(), document.filePath);
        // Delete the file manually to simulate file already deleted
        try {
          await fs.unlink(filePath);
        } catch (error) {
          // File might not exist, which is fine
        }
      }

      // Delete the document - should still succeed even if file deletion fails
      const deleteResponse = await request(app.getHttpServer())
        .delete(`/documents/${documentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(deleteResponse.body).toHaveProperty(
        'message',
        'Document deleted successfully',
      );

      // Document should be deleted from database
      const documentAfterDeletion = await prisma.document.findUnique({
        where: { id: documentId },
      });
      expect(documentAfterDeletion).toBeNull();
    });
  });
});

// Helper functions to create/delete test fixtures
async function createTestFixtures() {
  const fixturesDir = 'apps/api/test/fixtures';
  await fs.mkdir(fixturesDir, { recursive: true });

  // Create test PDF (minimal valid PDF)
  const pdfContent = `%PDF-1.4
1 0 obj
<<
/Type /Catalog
/Pages 2 0 R
>>
endobj
2 0 obj
<<
/Type /Pages
/Kids [3 0 R]
/Count 1
>>
endobj
3 0 obj
<<
/Type /Page
/Parent 2 0 R
/MediaBox [0 0 612 792]
>>
endobj
xref
0 4
0000000000 65535 f
0000000009 00000 n
0000000058 00000 n
0000000115 00000 n
trailer
<<
/Size 4
/Root 1 0 R
>>
startxref
196
%%EOF`;
  await fs.writeFile(join(fixturesDir, 'test.pdf'), pdfContent);

  // Create test DOCX (minimal valid DOCX - actually a ZIP file)
  // For simplicity, we'll create a buffer that represents a minimal DOCX structure
  const docxBuffer = Buffer.from(
    'UEsDBBQAAAAIAAAAAAAAAAAAAAAAAAAAAAALAAAAX3JlbHMvLnJlbHPTgQQAAP//UEsBAh4DFAAAAAgAAAAAAAAAAAAAAAAAAAAAAAsAAAAAAAAAAAAAAAAAAAAAAF9yZWxzLy5yZWxzUEsFBgAAAAABAAEAOQAAACoAAAAAAA==',
    'base64',
  );
  await fs.writeFile(join(fixturesDir, 'test.docx'), docxBuffer);

  // Create test XLSX (minimal valid XLSX - actually a ZIP file)
  const xlsxBuffer = Buffer.from(
    'UEsDBBQAAAAIAAAAAAAAAAAAAAAAAAAAAAALAAAAX3JlbHMvLnJlbHPTgQQAAP//UEsBAh4DFAAAAAgAAAAAAAAAAAAAAAAAAAAAAAsAAAAAAAAAAAAAAAAAAAAAAF9yZWxzLy5yZWxzUEsFBgAAAAABAAEAOQAAACoAAAAAAA==',
    'base64',
  );
  await fs.writeFile(join(fixturesDir, 'test.xlsx'), xlsxBuffer);

  // Create test TXT file (unsupported type)
  await fs.writeFile(
    join(fixturesDir, 'test.txt'),
    'This is a text file and should be rejected',
  );
}

async function deleteTestFixtures() {
  const fixturesDir = 'apps/api/test/fixtures';
  try {
    await fs.rm(fixturesDir, { recursive: true, force: true });
  } catch (error) {
    // Ignore errors if directory doesn't exist
  }
}
