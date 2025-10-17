import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User } from '../src/users/entities/user.entity';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';

describe('Stripe E2E Tests', () => {
  let app: INestApplication;
  let userRepository: Repository<User>;
  let jwtService: JwtService;
  let testUser: User;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());

    userRepository = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
    jwtService = moduleFixture.get<JwtService>(JwtService);

    await app.init();

    // Create a test user
    testUser = userRepository.create({
      email: 'test-stripe@example.com',
      name: 'Test User',
      tenant_id: 'test-tenant-stripe',
      subscription_status: 'trial',
    });
    await userRepository.save(testUser);

    // Generate JWT token for the test user
    authToken = jwtService.sign({
      sub: testUser.id,
      email: testUser.email,
      userId: testUser.id,
      tenantId: testUser.tenant_id,
    });
  });

  afterAll(async () => {
    // Clean up test data
    if (testUser) {
      await userRepository.delete({ id: testUser.id });
    }
    await app.close();
  });

  describe('POST /stripe/create-checkout-session', () => {
    it('should create checkout session for authenticated user', async () => {
      const response = await request(app.getHttpServer())
        .post('/stripe/create-checkout-session')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(201);

      expect(response.body).toHaveProperty('checkout_url');
      expect(typeof response.body.checkout_url).toBe('string');
      expect(response.body.checkout_url).toContain('https://checkout.stripe.com/');
    });

    it('should return 401 for unauthenticated request', async () => {
      await request(app.getHttpServer())
        .post('/stripe/create-checkout-session')
        .expect(401);
    });

    it('should return 401 for invalid token', async () => {
      await request(app.getHttpServer())
        .post('/stripe/create-checkout-session')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
    });
  });
});