import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from '../src/common/services/prisma.service';
import { JwtModule } from '@nestjs/jwt';
import { ChatModule } from '../src/modules/chat/chat.module';
import { AudioCleanupService } from '../src/modules/chat/services/audio-cleanup.service';

// Mock WhisperClient to avoid real API calls
jest.mock('../src/modules/chat/services/whisper.client', () => ({
  WhisperClient: jest.fn().mockImplementation(() => ({
    transcribeWithRetry: jest.fn().mockResolvedValue({
      text: 'This is a test transcription',
      confidence: 0.95,
      language: 'en',
    }),
  })),
}));

describe('Audio Upload (e2e)', () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let jwtToken: string;
  let tenantId: string;
  let userId: string;
  let sessionId: string;

  // Test audio file (small WAV file header for testing)
  const testAudioBuffer = Buffer.from([
    // RIFF header
    0x52, 0x49, 0x46, 0x46, // "RIFF"
    0x24, 0x08, 0x00, 0x00, // File size - 8
    0x57, 0x41, 0x56, 0x45, // "WAVE"
    // fmt chunk
    0x66, 0x6d, 0x74, 0x20, // "fmt "
    0x10, 0x00, 0x00, 0x00, // Chunk size
    0x01, 0x00,             // Audio format (PCM)
    0x01, 0x00,             // Number of channels
    0x44, 0xac, 0x00, 0x00, // Sample rate (44100)
    0x88, 0x58, 0x01, 0x00, // Byte rate
    0x02, 0x00,             // Block align
    0x10, 0x00,             // Bits per sample
    // data chunk
    0x64, 0x61, 0x74, 0x61, // "data"
    0x00, 0x08, 0x00, 0x00, // Data size
    // Audio data (silence)
    0x00, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00,
  ]);

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          load: [],
        }),
        JwtModule.register({
          secret: 'test-secret',
          signOptions: { expiresIn: '1h' },
        }),
        ChatModule,
      ],
      providers: [
        PrismaService,
        AudioCleanupService,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    prismaService = moduleFixture.get<PrismaService>(PrismaService);

    await app.init();

    // Create test data
    await setupTestData();
  });

  afterAll(async () => {
    // Cleanup test data
    await cleanupTestData();
    await app.close();
  });

  beforeEach(async () => {
    // Generate fresh JWT token for each test
    jwtToken = await generateTestJWT();
  });

  async function setupTestData() {
    // Create test tenant
    const tenant = await prismaService.tenant.create({
      data: {
        companyName: 'Test Tenant',
        companyContext: {},
      },
    });
    tenantId = tenant.id;

    // Create test user
    const user = await prismaService.user.create({
      data: {
        tenantId,
        email: 'test@example.com',
        passwordHash: 'hashedpassword',
        name: 'Test User',
      },
    });
    userId = user.id;

    // Create test chat session
    const session = await prismaService.chatSession.create({
      data: {
        tenantId,
        userId,
        title: 'Test Session',
      },
    });
    sessionId = session.id;
  }

  async function cleanupTestData() {
    // Clean up in correct order due to foreign key constraints
    await prismaService.audioFile.deleteMany({
      where: {
        session: {
          tenantId,
        },
      },
    });

    await prismaService.chatMessage.deleteMany({
      where: {
        session: {
          tenantId,
        },
      },
    });

    await prismaService.chatSession.deleteMany({
      where: { tenantId },
    });

    await prismaService.user.deleteMany({
      where: { tenantId },
    });

    await prismaService.tenant.deleteMany({
      where: { id: tenantId },
    });
  }

  async function generateTestJWT(): Promise<string> {
    // This would normally use your JWT service, but for testing we'll create a simple token
    const jwt = require('jsonwebtoken');
    return jwt.sign(
      {
        sub: userId,
        email: 'test@example.com',
        tenantId,
        name: 'Test User',
      },
      'test-secret',
      { expiresIn: '1h' },
    );
  }

  describe('POST /chat/upload-audio', () => {
    it('should upload audio file and transcribe successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .set('Authorization', `Bearer ${jwtToken}`)
        .field('sessionId', sessionId)
        .field('language', 'en')
        .attach('audio', testAudioBuffer, 'test-audio.wav')
        .expect(200);

      expect(response.body).toMatchObject({
        fileId: expect.any(String),
        status: 'completed',
        fileName: 'test-audio.wav',
        fileSize: testAudioBuffer.length,
        mimeType: 'audio/wav',
        message: 'Audio transcribed successfully',
        transcription: 'This is a test transcription',
        confidence: expect.any(Number),
        language: 'en',
      });

      // Verify database record was created
      const audioFile = await prismaService.audioFile.findUnique({
        where: { id: response.body.fileId },
      });

      expect(audioFile).toBeTruthy();
      expect(audioFile.sessionId).toBe(sessionId);
      expect(audioFile.userId).toBe(userId);
      expect(audioFile.status).toBe('completed');
      expect(audioFile.transcription).toBe('This is a test transcription');
    });

    it('should reject requests without authentication', async () => {
      await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .field('sessionId', sessionId)
        .attach('audio', testAudioBuffer, 'test-audio.wav')
        .expect(401);
    });

    it('should reject requests with invalid session ID', async () => {
      await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .set('Authorization', `Bearer ${jwtToken}`)
        .field('sessionId', 'invalid-session-id')
        .attach('audio', testAudioBuffer, 'test-audio.wav')
        .expect(400);
    });

    it('should reject requests without audio file', async () => {
      await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .set('Authorization', `Bearer ${jwtToken}`)
        .field('sessionId', sessionId)
        .expect(400);
    });

    it('should reject files larger than 25MB', async () => {
      const largeBuffer = Buffer.alloc(26214401); // 25MB + 1 byte

      await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .set('Authorization', `Bearer ${jwtToken}`)
        .field('sessionId', sessionId)
        .attach('audio', largeBuffer, 'large-audio.wav')
        .expect(413);
    });

    it('should reject unsupported MIME types', async () => {
      const textBuffer = Buffer.from('This is text, not audio');

      await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .set('Authorization', `Bearer ${jwtToken}`)
        .field('sessionId', sessionId)
        .attach('audio', textBuffer, 'test.txt')
        .expect(400);
    });

    it('should handle cross-tenant access attempts', async () => {
      // Create another tenant and user
      const otherTenant = await prismaService.tenant.create({
        data: {
          companyName: 'Other Tenant',
          companyContext: {},
        },
      });

      const otherUser = await prismaService.user.create({
        data: {
          tenantId: otherTenant.id,
          email: 'other@example.com',
          passwordHash: 'hashedpassword',
          name: 'Other User',
        },
      });

      // Generate JWT for other user
      const jwt = require('jsonwebtoken');
      const otherToken = jwt.sign(
        {
          sub: otherUser.id,
          email: 'other@example.com',
          tenantId: otherTenant.id,
          name: 'Other User',
        },
        'test-secret',
        { expiresIn: '1h' },
      );

      // Try to upload audio to session belonging to first tenant
      await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .set('Authorization', `Bearer ${otherToken}`)
        .field('sessionId', sessionId) // This session belongs to first tenant
        .attach('audio', testAudioBuffer, 'test-audio.wav')
        .expect(403);

      // Cleanup
      await prismaService.user.delete({
        where: { id: otherUser.id },
      });
      await prismaService.tenant.delete({
        where: { id: otherTenant.id },
      });
    });

    it('should respect rate limiting', async () => {
      // Make multiple requests quickly to trigger rate limiting
      const promises = Array(11).fill(null).map(() =>
        request(app.getHttpServer())
          .post('/chat/upload-audio')
          .set('Authorization', `Bearer ${jwtToken}`)
          .field('sessionId', sessionId)
          .attach('audio', testAudioBuffer, 'test-audio.wav'),
      );

      const responses = await Promise.all(promises);

      // At least one request should be rate limited
      const rateLimitedResponses = responses.filter(res => res.status === 429);
      expect(rateLimitedResponses.length).toBeGreaterThan(0);

      // Verify rate limited response has proper headers
      const rateLimitedResponse = rateLimitedResponses[0];
      expect(rateLimitedResponse.headers['retry-after']).toBeDefined();
    });

    it('should support different audio formats', async () => {
      const formats = [
        { buffer: testAudioBuffer, filename: 'test.wav', mimetype: 'audio/wav' },
        { buffer: testAudioBuffer, filename: 'test.mp3', mimetype: 'audio/mpeg' },
        { buffer: testAudioBuffer, filename: 'test.ogg', mimetype: 'audio/ogg' },
        { buffer: testAudioBuffer, filename: 'test.webm', mimetype: 'audio/webm' },
      ];

      for (const format of formats) {
        const response = await request(app.getHttpServer())
          .post('/chat/upload-audio')
          .set('Authorization', `Bearer ${jwtToken}`)
          .field('sessionId', sessionId)
          .attach('audio', format.buffer, format.filename)
          .expect(200);

        expect(response.body.fileName).toBe(format.filename);
        expect(response.body.mimeType).toBe(format.mimetype);
      }
    });

    it('should handle auto language detection', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/upload-audio')
        .set('Authorization', `Bearer ${jwtToken}`)
        .field('sessionId', sessionId)
        .field('language', 'auto')
        .attach('audio', testAudioBuffer, 'test-audio.wav')
        .expect(200);

      expect(response.body.language).toBe('auto');
    });
  });

  describe('GET /chat/audio/:audioFileId', () => {
    let audioFileId: string;

    beforeEach(async () => {
      // Create an audio file for testing
      const audioFile = await prismaService.audioFile.create({
        data: {
          sessionId,
          userId,
          fileName: 'test.wav',
          mimeType: 'audio/wav',
          fileSize: 1024,
          filePath: '/tmp/test.wav',
          status: 'completed',
          transcription: 'Test transcription',
          confidence: 0.95,
          language: 'en',
        },
      });
      audioFileId = audioFile.id;
    });

    it('should retrieve audio file information', async () => {
      const response = await request(app.getHttpServer())
        .get(`/chat/audio/${audioFileId}`)
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(200);

      expect(response.body).toMatchObject({
        fileId: audioFileId,
        status: 'completed',
        fileName: 'test.wav',
        transcription: 'Test transcription',
        confidence: 0.95,
        language: 'en',
      });
    });

    it('should reject access to non-existent audio file', async () => {
      await request(app.getHttpServer())
        .get('/chat/audio/non-existent-id')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(404);
    });

    it('should reject access to audio files owned by other users', async () => {
      // Create another user and audio file
      const otherUser = await prismaService.user.create({
        data: {
          tenantId,
          email: 'other@example.com',
          passwordHash: 'hashedpassword',
          name: 'Other User',
        },
      });

      const otherAudioFile = await prismaService.audioFile.create({
        data: {
          sessionId,
          userId: otherUser.id,
          fileName: 'other-test.wav',
          mimeType: 'audio/wav',
          fileSize: 1024,
          filePath: '/tmp/other-test.wav',
          status: 'completed',
        },
      });

      // Try to access other user's audio file
      await request(app.getHttpServer())
        .get(`/chat/audio/${otherAudioFile.id}`)
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(404);

      // Cleanup
      await prismaService.audioFile.delete({
        where: { id: otherAudioFile.id },
      });
      await prismaService.user.delete({
        where: { id: otherUser.id },
      });
    });
  });

  describe('DELETE /chat/audio/:audioFileId', () => {
    let audioFileId: string;

    beforeEach(async () => {
      // Create an audio file for testing
      const audioFile = await prismaService.audioFile.create({
        data: {
          sessionId,
          userId,
          fileName: 'test.wav',
          mimeType: 'audio/wav',
          fileSize: 1024,
          filePath: '/tmp/test.wav',
          status: 'completed',
        },
      });
      audioFileId = audioFile.id;
    });

    it('should delete audio file successfully', async () => {
      await request(app.getHttpServer())
        .delete(`/chat/audio/${audioFileId}`)
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(204);

      // Verify file is deleted from database
      const deletedFile = await prismaService.audioFile.findUnique({
        where: { id: audioFileId },
      });
      expect(deletedFile).toBeNull();
    });

    it('should reject deletion of non-existent audio file', async () => {
      await request(app.getHttpServer())
        .delete('/chat/audio/non-existent-id')
        .set('Authorization', `Bearer ${jwtToken}`)
        .expect(404);
    });
  });
});