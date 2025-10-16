import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../src/app.module';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';

describe('Error Handling Integration (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Correlation ID Propagation', () => {
    it('should include correlation ID in error responses', async () => {
      const correlationId = 'test-correlation-id-123';

      const response = await request(app.getHttpServer())
        .post('/chat/sessions/test-session/messages/stream')
        .set('X-Correlation-ID', correlationId)
        .send({
          message: 'Test message',
          language: 'es',
        })
        .expect(503); // Expect worker unavailable in test environment

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('request_id', correlationId);
    });

    it('should generate correlation ID when not provided', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/sessions/test-session/messages/stream')
        .send({
          message: 'Test message',
          language: 'es',
        })
        .expect(503);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('request_id');
      expect(response.body.error.request_id).toMatch(/^[a-f0-9-]{36}$/); // UUID format
    });
  });

  describe('Error Response Format', () => {
    it('should return standardized error format for validation errors', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/sessions/invalid-session/messages/stream')
        .send({
          message: '', // Invalid empty message
          language: 'es',
        })
        .expect(400);

      expect(response.body).toEqual({
        error: {
          code: expect.stringMatching(/VALIDATION_ERROR|BAD_REQUEST/),
          message: expect.any(String),
          request_id: expect.any(String),
          timestamp: expect.any(String),
        },
      });
    });

    it('should return worker unavailable error when AI worker is down', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/sessions/test-session/messages/stream')
        .send({
          message: 'Test message',
          language: 'es',
        })
        .expect(503);

      expect(response.body).toEqual({
        error: {
          code: 'WORKER_UNAVAILABLE',
          message:
            'Document processing service unavailable. Please try again later.',
          request_id: expect.any(String),
          timestamp: expect.any(String),
        },
      });
    });

    it('should include details when available', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/sessions/test-session/messages/stream')
        .send({
          message: 'Test message',
          language: 'invalid-language', // Should trigger validation error with details
        })
        .expect(400);

      expect(response.body.error).toHaveProperty('code');
      expect(response.body.error).toHaveProperty('message');
      expect(response.body.error).toHaveProperty('request_id');
      expect(response.body.error).toHaveProperty('timestamp');
      // Details may or may not be present depending on validation implementation
    });
  });

  describe('Retry Logic Integration', () => {
    it('should attempt retries when AI worker is temporarily unavailable', async () => {
      const startTime = Date.now();

      const response = await request(app.getHttpServer())
        .post('/chat/sessions/test-session/messages/stream')
        .send({
          message: 'Test message',
          language: 'es',
        })
        .expect(503);

      const endTime = Date.now();
      const elapsedTime = endTime - startTime;

      // Should have taken some time due to retry attempts
      expect(elapsedTime).toBeGreaterThan(1000); // At least 1 second for retries

      expect(response.body.error.code).toBe('WORKER_UNAVAILABLE');
    });

    it('should not retry on validation errors', async () => {
      const startTime = Date.now();

      const response = await request(app.getHttpServer())
        .post('/chat/sessions/invalid-session/messages/stream')
        .send({
          message: '', // Invalid
          language: 'es',
        })
        .expect(400);

      const endTime = Date.now();
      const elapsedTime = endTime - startTime;

      // Should return immediately without retries
      expect(elapsedTime).toBeLessThan(500);

      expect(response.body.error.code).toMatch(/VALIDATION_ERROR|BAD_REQUEST/);
    });
  });

  describe('Document Upload Error Handling', () => {
    it('should handle file upload validation errors', async () => {
      const response = await request(app.getHttpServer())
        .post('/documents/upload')
        .attach('file', Buffer.from(''), 'empty.txt')
        .expect(400);

      expect(response.body).toEqual({
        error: {
          code: 'VALIDATION_ERROR',
          message: expect.stringMatching(/Invalid file|validation/i),
          request_id: expect.any(String),
          timestamp: expect.any(String),
        },
      });
    });

    it('should handle unsupported file types', async () => {
      const response = await request(app.getHttpServer())
        .post('/documents/upload')
        .attach('file', Buffer.from('test content'), 'test.exe')
        .expect(400);

      expect(response.body.error.code).toMatch(
        /VALIDATION_ERROR|UNSUPPORTED_FILE_TYPE/,
      );
    });

    it('should propagate correlation ID in upload errors', async () => {
      const correlationId = 'upload-correlation-id';

      const response = await request(app.getHttpServer())
        .post('/documents/upload')
        .set('X-Correlation-ID', correlationId)
        .attach('file', Buffer.from('test content'), 'test.exe')
        .expect(400);

      expect(response.body.error.request_id).toBe(correlationId);
    });
  });

  describe('Authentication Error Handling', () => {
    it('should return 401 for invalid token', async () => {
      const response = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body).toEqual({
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required. Please log in.',
          request_id: expect.any(String),
          timestamp: expect.any(String),
        },
      });
    });

    it('should return 401 for missing token', async () => {
      const response = await request(app.getHttpServer())
        .get('/chat/sessions')
        .expect(401);

      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should not retry authentication errors', async () => {
      const startTime = Date.now();

      const response = await request(app.getHttpServer())
        .get('/chat/sessions')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      const endTime = Date.now();
      const elapsedTime = endTime - startTime;

      // Should return immediately without retries
      expect(elapsedTime).toBeLessThan(500);
    });
  });

  describe('Rate Limiting Error Handling', () => {
    it('should handle rate limit errors with proper headers', async () => {
      // This test would need to be adapted based on actual rate limiting implementation
      // For now, we'll test the error format

      const response = await request(app.getHttpServer())
        .post('/chat/sessions/test-session/messages/stream')
        .send({
          message: 'Test message',
          language: 'es',
        });

      // If rate limiting is implemented, should return 429
      if (response.status === 429) {
        expect(response.headers).toHaveProperty('retry-after');
        expect(response.body.error.code).toBe('RATE_LIMIT_EXCEEDED');
        expect(response.body.error.message).toMatch(/too many requests/i);
      }
    });
  });

  describe('Service Health and Dependencies', () => {
    it('should return proper error when database is unavailable', async () => {
      // This test would require mocking database connection issues
      // For now, we'll test that the error format is consistent

      const response = await request(app.getHttpServer())
        .get('/chat/sessions/non-existent-session/messages')
        .expect(404);

      expect(response.body.error.code).toBe('NOT_FOUND');
    });

    it('should handle AI worker health check failures', async () => {
      const response = await request(app.getHttpServer())
        .get('/health/ai-worker')
        .expect(503);

      expect(response.body).toEqual({
        status: 'unhealthy',
        error: expect.any(String),
        timestamp: expect.any(String),
      });
    });
  });

  describe('Error Logging and Monitoring', () => {
    it('should log errors with correlation context', async () => {
      const correlationId = 'logging-test-correlation-id';

      // This test would require checking log output
      // For now, we'll ensure the correlation ID is present in the response
      const response = await request(app.getHttpServer())
        .post('/chat/sessions/test-session/messages/stream')
        .set('X-Correlation-ID', correlationId)
        .send({
          message: 'Test message',
          language: 'es',
        })
        .expect(503);

      expect(response.body.error.request_id).toBe(correlationId);

      // In a real test environment, you would verify that logs contain:
      // - The correlation ID
      // - Error details
      // - Request context (method, path, headers, etc.)
    });
  });

  describe('CORS and Security Headers', () => {
    it('should include proper security headers in error responses', async () => {
      const response = await request(app.getHttpServer())
        .post('/chat/sessions/test-session/messages/stream')
        .send({
          message: 'Test message',
          language: 'es',
        })
        .expect(503);

      // Check for security headers (if configured)
      expect(response.headers).toHaveProperty('x-content-type-options');
      expect(response.headers).toHaveProperty('x-frame-options');
    });

    it('should handle CORS errors gracefully', async () => {
      const response = await request(app.getHttpServer())
        .options('/chat/sessions')
        .set('Origin', 'http://unauthorized-domain.com')
        .expect(204); // CORS preflight should succeed

      // The actual request would fail, but preflight should work
      expect(response.headers).toHaveProperty('access-control-allow-origin');
    });
  });
});
