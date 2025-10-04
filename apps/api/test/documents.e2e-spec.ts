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
      expect(document?.filePath).toMatch(/^\/uploads\/[^/]+\/[a-f0-9-]+-test\.pdf$/);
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
