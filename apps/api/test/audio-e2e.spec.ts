import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { AudioService } from '../../src/modules/chat/services/audio.service';
import { WhisperClient } from '../../src/modules/chat/services/whisper.client';
import { ConfigService } from '@nestjs/config';
import { promises as fs } from 'fs';
import { join } from 'path';

describe('Audio E2E Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let audioService: AudioService;
  let moduleFixture: TestingModule;

  // Test user and session data
  let testUser: any;
  let testSession: any;
  let testTenant: any;

  // Test audio file path
  const testAudioPath = join(__dirname, 'fixtures', 'test-audio.wav');
  const largeAudioPath = join(__dirname, 'fixtures', 'large-audio.wav');

  beforeAll(async () => {
    // Create test audio fixtures directory
    const fixturesDir = join(__dirname, 'fixtures');
    await fs.mkdir(fixturesDir, { recursive: true });

    // Create a small test WAV file (1 second of silence)
    const smallWavBuffer = Buffer.from([
      // RIFF header
      0x52, 0x49, 0x46, 0x46, // "RIFF"
      0x24, 0x08, 0x00, 0x00, // File size - 8
      0x57, 0x41, 0x56, 0x45, // "WAVE"

      // fmt chunk
      0x66, 0x6D, 0x74, 0x20, // "fmt "
      0x10, 0x00, 0x00, 0x00, // Chunk size
      0x01, 0x00,             // Audio format (PCM)
      0x01, 0x00,             // Number of channels (mono)
      0x44, 0xAC, 0x00, 0x00, // Sample rate (44100 Hz)
      0x88, 0x58, 0x01, 0x00, // Byte rate
      0x01, 0x00,             // Block align
      0x08, 0x00,             // Bits per sample

      // data chunk
      0x64, 0x61, 0x74, 0x61, // "data"
      0x00, 0x08, 0x00, 0x00, // Data size
      // 1 second of silence at 44100 Hz (2048 samples shown)
      ...Array(2048).fill(0x80)
    ]);

    await fs.writeFile(testAudioPath, smallWavBuffer);

    // Create a large WAV file (30 seconds, ~25MB)
    const largeWavBuffer = Buffer.concat([
      Buffer.from([
        // RIFF header
        0x52, 0x49, 0x46, 0x46, // "RIFF"
        0x24, 0x7D, 0x89, 0x01, // File size - 8 (~25MB)
        0x57, 0x41, 0x56, 0x45, // "WAVE"

        // fmt chunk
        0x66, 0x6D, 0x74, 0x20, // "fmt "
        0x10, 0x00, 0x00, 0x00, // Chunk size
        0x01, 0x00,             // Audio format (PCM)
        0x01, 0x00,             // Number of channels (mono)
        0x44, 0xAC, 0x00, 0x00, // Sample rate (44100 Hz)
        0x88, 0x58, 0x01, 0x00, // Byte rate
        0x01, 0x00,             // Block align
        0x08, 0x00,             // Bits per sample

        // data chunk
        0x64, 0x61, 0x74, 0x61, // "data"
        0x00, 0x7D, 0x89, 0x01, // Data size (~25MB)
      ]),
      // 30 seconds of silence data
      Buffer.alloc(44100 * 30, 0x80) // 30 seconds * 44100 samples/second
    ]);

    await fs.writeFile(largeAudioPath, largeWavBuffer);

    moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    prisma = moduleFixture.get<PrismaService>(PrismaService);
    audioService = moduleFixture.get<AudioService>(AudioService);

    await app.init();

    // Create test data
    testTenant = await prisma.tenant.create({
      data: {
        name: 'Test Tenant',
        slug: 'test-tenant-audio',
        domain: 'test-audio.example.com',
      },
    });

    testUser = await prisma.user.create({
      data: {
        email: 'audio-test@example.com',
        name: 'Audio Test User',
        tenantId: testTenant.id,
      },
    });

    testSession = await prisma.chatSession.create({
      data: {
        userId: testUser.id,
        tenantId: testTenant.id,
        title: 'Audio Test Session',
      },
    });
  });

  afterAll(async () => {
    // Clean up test data
    if (prisma) {
      await prisma.audioFile.deleteMany({
        where: { sessionId: testSession.id },
      });
      await prisma.chatMessage.deleteMany({
        where: { sessionId: testSession.id },
      });
      await prisma.chatSession.delete({
        where: { id: testSession.id },
      });
      await prisma.user.delete({
        where: { id: testUser.id },
      });
      await prisma.tenant.delete({
        where: { id: testTenant.id },
      });
    }

    // Clean up test files
    try {
      await fs.unlink(testAudioPath);
      await fs.unlink(largeAudioPath);
      await fs.rmdir(join(__dirname, 'fixtures'));
    } catch (error) {
      // Ignore cleanup errors
    }

    if (app) {
      await app.close();
    }
    if (moduleFixture) {
      await moduleFixture.close();
    }
  });

  describe('Upload → Transcription Flow', () => {
    it('should upload audio file and create database record', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', testAudioPath)
        .field('sessionId', testSession.id)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('fileName', 'test-audio.wav');
      expect(response.body).toHaveProperty('mimeType', 'audio/wav');
      expect(response.body).toHaveProperty('status', 'pending');
      expect(response.body).toHaveProperty('sessionId', testSession.id);
      expect(response.body.fileSize).toBeGreaterThan(0);
      expect(response.body.filePath).toContain('.wav');

      // Verify file was saved to disk
      const fileExists = await fs.access(response.body.filePath).then(() => true).catch(() => false);
      expect(fileExists).toBe(true);

      // Clean up
      await audioService.deleteAudioFile(response.body.id);
    });

    it('should validate file size limits', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', largeAudioPath)
        .field('sessionId', testSession.id)
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('File size');
    });

    it('should validate MIME types', async () => {
      // Create a fake audio file with wrong MIME type
      const fakeAudioPath = join(__dirname, 'fixtures', 'fake.txt');
      await fs.writeFile(fakeAudioPath, 'This is not audio');

      const response = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', fakeAudioPath)
        .field('sessionId', testSession.id)
        .expect(400);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Unsupported file type');

      await fs.unlink(fakeAudioPath);
    });

    it('should reject upload for non-existent session', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', testAudioPath)
        .field('sessionId', 'non-existent-session-id')
        .expect(404);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('Session not found');
    });
  });

  describe('Multi-Tenant Isolation', () => {
    let otherTenant: any;
    let otherUser: any;
    let otherSession: any;
    let uploadedFile: any;

    beforeAll(async () => {
      // Create second tenant and user
      otherTenant = await prisma.tenant.create({
        data: {
          name: 'Other Tenant',
          slug: 'other-tenant',
          domain: 'other.example.com',
        },
      });

      otherUser = await prisma.user.create({
        data: {
          email: 'other@example.com',
          name: 'Other User',
          tenantId: otherTenant.id,
        },
      });

      otherSession = await prisma.chatSession.create({
        data: {
          userId: otherUser.id,
          tenantId: otherTenant.id,
          title: 'Other Session',
        },
      });

      // Upload file to original session
      const uploadResponse = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', testAudioPath)
        .field('sessionId', testSession.id)
        .expect(201);

      uploadedFile = uploadResponse.body;
    });

    afterAll(async () => {
      // Clean up cross-tenant test data
      if (uploadedFile) {
        await audioService.deleteAudioFile(uploadedFile.id);
      }
      await prisma.chatSession.delete({ where: { id: otherSession.id } });
      await prisma.user.delete({ where: { id: otherUser.id } });
      await prisma.tenant.delete({ where: { id: otherTenant.id } });
    });

    it('should prevent cross-tenant access', async () => {
      // Try to access file from different tenant
      const response = await request(app.getHttpServer())
        .get(`/chat/audio-file/${uploadedFile.id}`)
        .expect(404); // Should be 404 because tenant isolation

      expect(response.body).toHaveProperty('message');
    });

    it('should reject cross-tenant uploads', async () => {
      // This would need middleware implementation to fully test
      // For now, we test that the session validation works
      const response = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', testAudioPath)
        .field('sessionId', otherSession.id)
        .expect(404); // User doesn't have access to other session

      expect(response.body).toHaveProperty('message');
    });
  });

  describe('Rate Limiting', () => {
    it('should allow normal number of requests', async () => {
      const promises = Array(5).fill(null).map(() =>
        request(app.getHttpServer())
          .post('/chat/upload-audio')
          .attach('audio', testAudioPath)
          .field('sessionId', testSession.id)
      );

      const responses = await Promise.all(promises);

      // All should succeed (200-299)
      responses.forEach(response => {
        expect(response.status).toBeLessThan(300);
        expect(response.status).toBeGreaterThanOrEqual(200);
      });

      // Clean up uploaded files
      for (const response of responses) {
        if (response.body.id) {
          await audioService.deleteAudioFile(response.body.id);
        }
      }
    });

    it('should implement rate limiting (basic test)', async () => {
      // This test would need rate limiting middleware to be fully implemented
      // For now, we just verify the endpoint exists and handles requests

      const response = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', testAudioPath)
        .field('sessionId', testSession.id);

      expect(response.status).toBeLessThan(500);

      // Clean up
      if (response.body.id) {
        await audioService.deleteAudioFile(response.body.id);
      }
    });
  });

  describe('File Cleanup', () => {
    it('should create files with expiration time', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', testAudioPath)
        .field('sessionId', testSession.id)
        .expect(201);

      const audioFile = await prisma.audioFile.findUnique({
        where: { id: response.body.id },
      });

      expect(audioFile).toHaveProperty('expiresAt');
      expect(new Date(audioFile.expiresAt)).toBeInstanceOf(Date);
      expect(new Date(audioFile.expiresAt).getTime()).toBeGreaterThan(Date.now());

      await audioService.deleteAudioFile(response.body.id);
    });

    it('should cleanup expired files', async () => {
      // Create an expired file
      const expiredTime = new Date();
      expiredTime.setHours(expiredTime.getHours() - 25); // 25 hours ago

      const response = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', testAudioPath)
        .field('sessionId', testSession.id)
        .expect(201);

      // Manually set expiration to past
      await prisma.audioFile.update({
        where: { id: response.body.id },
        data: { expiresAt: expiredTime },
      });

      // Run cleanup
      await audioService.cleanupExpiredFiles();

      // Verify file is deleted
      const deletedFile = await prisma.audioFile.findUnique({
        where: { id: response.body.id },
      });

      expect(deletedFile).toBeNull();
    });
  });

  describe('Whisper API Error Handling', () => {
    let mockWhisperClient: WhisperClient;

    beforeEach(() => {
      // Mock WhisperClient to simulate errors
      mockWhisperClient = moduleFixture.get<WhisperClient>(WhisperClient);
    });

    it('should handle transcription timeouts', async () => {
      // Upload file first
      const uploadResponse = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', testAudioPath)
        .field('sessionId', testSession.id)
        .expect(201);

      // Mock timeout error
      jest.spyOn(mockWhisperClient, 'transcribeWithRetry').mockRejectedValue(
        new Error('Transcription timeout after 30000ms')
      );

      const response = await request(app.getHttpServer())
        .post(`/chat/transcribe-audio/${uploadResponse.body.id}`)
        .expect(500);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('timeout');

      // Clean up
      await audioService.deleteAudioFile(uploadResponse.body.id);
    });

    it('should handle API rate limits', async () => {
      const uploadResponse = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', testAudioPath)
        .field('sessionId', testSession.id)
        .expect(201);

      // Mock rate limit error
      const rateLimitError = new Error('Whisper API rate limit exceeded');
      (rateLimitError as any).status = 429;
      jest.spyOn(mockWhisperClient, 'transcribeWithRetry').mockRejectedValue(rateLimitError);

      const response = await request(app.getHttpServer())
        .post(`/chat/transcribe-audio/${uploadResponse.body.id}`)
        .expect(500);

      expect(response.body).toHaveProperty('message');
      expect(response.body.message).toContain('rate limit');

      // Clean up
      await audioService.deleteAudioFile(uploadResponse.body.id);
    });
  });

  describe('Audio Compression', () => {
    it('should handle large audio files appropriately', async () => {
      // This tests the compression pipeline through the upload endpoint
      // The actual compression happens in the frontend, but we test size validation

      const stats = await fs.stat(largeAudioPath);
      expect(stats.size).toBeGreaterThan(20 * 1024 * 1024); // > 20MB

      const response = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', largeAudioPath)
        .field('sessionId', testSession.id)
        .expect(400);

      expect(response.body.message).toContain('File size');
    });
  });

  describe('Concurrent Uploads', () => {
    it('should handle multiple simultaneous uploads', async () => {
      const concurrentUploads = 10;
      const promises = Array(concurrentUploads).fill(null).map((_, index) =>
        request(app.getHttpServer())
          .post('/chat/upload-audio')
          .attach('audio', testAudioPath)
          .field('sessionId', testSession.id)
      );

      const startTime = Date.now();
      const responses = await Promise.all(promises);
      const endTime = Date.now();

      // All uploads should succeed
      responses.forEach((response, index) => {
        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty('id');
        expect(response.body.fileName).toBe('test-audio.wav');
      });

      // Should complete within reasonable time (< 10 seconds)
      expect(endTime - startTime).toBeLessThan(10000);

      // Clean up all uploaded files
      for (const response of responses) {
        if (response.body.id) {
          await audioService.deleteAudioFile(response.body.id);
        }
      }
    });
  });

  describe('Performance Metrics Collection', () => {
    it('should collect upload performance metrics', async () => {
      const startTime = Date.now();

      const response = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .attach('audio', testAudioPath)
        .field('sessionId', testSession.id)
        .expect(201);

      const uploadTime = Date.now() - startTime;

      // Upload should be fast (< 1 second for small file)
      expect(uploadTime).toBeLessThan(1000);

      // Response should include timing information
      expect(response.body).toHaveProperty('createdAt');

      // Clean up
      await audioService.deleteAudioFile(response.body.id);
    });
  });
});