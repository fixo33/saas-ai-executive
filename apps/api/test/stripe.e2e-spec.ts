import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

// Mock Stripe for E2E tests to bypass signature verification
jest.mock('stripe', () => {
  return jest.fn().mockImplementation(() => ({
    webhooks: {
      constructEvent: jest.fn((rawBody, signature, secret) => {
        // For testing, just parse and return the raw body as event
        return JSON.parse(rawBody.toString());
      }),
    },
    billingPortal: {
      sessions: {
        create: jest.fn(() => ({
          id: 'ps_test_123',
          url: 'https://billing.stripe.com/session/test',
        })),
      },
    },
  }));
});

describe('Stripe E2E Tests', () => {
  let app: INestApplication;
  let prismaService: PrismaService;
  let jwtService: JwtService;
  let testUser: any;
  let testTenant: any;
  let testTenantLimits: any;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ConfigService)
      .useValue({
        get: jest.fn((key: string) => {
          const testConfig = {
            STRIPE_SECRET_KEY: 'sk_test_mock_key_for_e2e',
            STRIPE_WEBHOOK_SECRET: 'whsec_test_webhook_secret_for_e2e',
            STRIPE_PREMIUM_PRICE_ID: 'price_test_premium',
            FRONTEND_URL: 'http://localhost:3000',
            DATABASE_URL: process.env.DATABASE_URL,
            JWT_SECRET: process.env.JWT_SECRET || 'test-secret',
          };
          return testConfig[key];
        }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());

    prismaService = moduleFixture.get<PrismaService>(PrismaService);
    jwtService = moduleFixture.get<JwtService>(JwtService);

    await app.init();

    // Create test tenant
    testTenant = await prismaService.tenant.create({
      data: {
        companyName: 'Test Stripe Company',
      },
    });

    // Create tenant limits
    testTenantLimits = await prismaService.tenantLimits.create({
      data: {
        tenantId: testTenant.id,
        planType: 'trial',
        maxDocuments: 15,
        maxMessagesPerMonth: 50,
      },
    });

    // Create a test user
    testUser = await prismaService.user.create({
      data: {
        email: 'test-stripe@example.com',
        name: 'Test User',
        tenantId: testTenant.id,
        passwordHash: 'hashedpassword',
        subscriptionStatus: 'trial',
      },
    });

    // Generate JWT token for the test user
    authToken = jwtService.sign({
      sub: testUser.id,
      email: testUser.email,
      userId: testUser.id,
      tenantId: testTenant.id,
    });
  });

  afterAll(async () => {
    // Clean up test data
    if (testUser) {
      await prismaService.user.delete({ where: { id: testUser.id } });
    }
    if (testTenantLimits) {
      await prismaService.tenantLimits.delete({
        where: { tenantId: testTenant.id },
      });
    }
    if (testTenant) {
      await prismaService.tenant.delete({ where: { id: testTenant.id } });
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
      expect(response.body.checkout_url).toContain(
        'https://checkout.stripe.com/',
      );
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

  describe('POST /stripe/create-portal-session', () => {
    let testUserWithStripeId: any;
    let authTokenWithStripeId: string;

    beforeAll(async () => {
      // Create a test user with stripe_customer_id
      testUserWithStripeId = await prismaService.user.create({
        data: {
          email: 'test-stripe-portal@example.com',
          name: 'Test Portal User',
          tenantId: testTenant.id,
          passwordHash: 'hashedpassword',
          subscriptionStatus: 'active',
          stripeCustomerId: 'cus_test_portal_123',
        },
      });

      // Generate JWT token for the test user
      authTokenWithStripeId = jwtService.sign({
        sub: testUserWithStripeId.id,
        email: testUserWithStripeId.email,
        userId: testUserWithStripeId.id,
        tenantId: testTenant.id,
      });
    });

    afterAll(async () => {
      // Clean up portal test user
      if (testUserWithStripeId) {
        await prismaService.user.delete({
          where: { id: testUserWithStripeId.id },
        });
      }
    });

    it('should create portal session for user with stripe_customer_id', async () => {
      const response = await request(app.getHttpServer())
        .post('/stripe/create-portal-session')
        .set('Authorization', `Bearer ${authTokenWithStripeId}`)
        .send({ return_url: 'https://app.test.com/profile' })
        .expect(200);

      expect(response.body).toHaveProperty('portal_url');
      expect(typeof response.body.portal_url).toBe('string');
      expect(response.body.portal_url).toContain(
        'https://billing.stripe.com/session/test',
      );
    });

    it('should return 401 for unauthenticated request', async () => {
      await request(app.getHttpServer())
        .post('/stripe/create-portal-session')
        .send({ return_url: 'https://app.test.com/profile' })
        .expect(401);
    });

    it('should return 400 for user without stripe_customer_id', async () => {
      const response = await request(app.getHttpServer())
        .post('/stripe/create-portal-session')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ return_url: 'https://app.test.com/profile' })
        .expect(400);

      expect(response.body.message).toContain('No Stripe customer found');
    });

    it('should validate return_url field', async () => {
      const response = await request(app.getHttpServer())
        .post('/stripe/create-portal-session')
        .set('Authorization', `Bearer ${authTokenWithStripeId}`)
        .send({ return_url: 'invalid-url' })
        .expect(400);

      expect(response.body.message).toContain('return_url');
    });

    it('should require return_url field', async () => {
      const response = await request(app.getHttpServer())
        .post('/stripe/create-portal-session')
        .set('Authorization', `Bearer ${authTokenWithStripeId}`)
        .send({})
        .expect(400);

      expect(response.body.message).toContain('return_url');
    });
  });

  describe('POST /stripe/webhooks', () => {
    let stripe: Stripe;

    beforeAll(() => {
      // Initialize Stripe with test key for webhook signature generation
      stripe = new Stripe('sk_test_any_key_for_testing', {
        apiVersion: '2022-11-15',
      });
    });

    it('should handle checkout.session.completed webhook', async () => {
      // Create mock webhook payload
      const webhookPayload = {
        id: 'evt_test_checkout_complete',
        object: 'event',
        api_version: '2022-11-15',
        created: Math.floor(Date.now() / 1000),
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_test_123',
            object: 'checkout.session',
            customer: 'cus_test_123',
            metadata: {
              user_id: testUser.id,
              tenant_id: testTenant.id,
            },
            payment_status: 'paid',
            mode: 'subscription',
          },
        },
      };

      // Generate webhook signature (using a test secret)
      const webhookSecret = 'whsec_test_webhook_secret_for_e2e_testing';
      const payload = JSON.stringify(webhookPayload);
      const timestamp = Math.floor(Date.now() / 1000);
      const signedPayload = `${timestamp}.${payload}`;

      // For testing, we'll skip actual signature generation and use a mock
      // In real implementation, you'd use Stripe's signature generation
      const signature = `t=${timestamp},v1=mock_signature_for_testing`;

      const response = await request(app.getHttpServer())
        .post('/stripe/webhooks')
        .set('stripe-signature', signature)
        .send(payload)
        .expect(200);

      expect(response.body).toEqual({ received: true });

      // Verify user was updated
      const updatedUser = await prismaService.user.findUnique({
        where: { id: testUser.id },
      });
      expect(updatedUser.subscriptionStatus).toBe('active');
      expect(updatedUser.stripeCustomerId).toBe('cus_test_123');
      expect(updatedUser.subscriptionExpiresAt).toBeNull();

      // Verify tenant limits were updated
      const updatedLimits = await prismaService.tenantLimits.findUnique({
        where: { tenantId: testTenant.id },
      });
      expect(updatedLimits.planType).toBe('premium');
      expect(updatedLimits.maxDocuments).toBe(100);
      expect(updatedLimits.maxMessagesPerMonth).toBe(1000);

      // Verify webhook event was recorded
      const webhookEvent = await prismaService.stripeWebhookEvent.findUnique({
        where: { eventId: 'evt_test_checkout_complete' },
      });
      expect(webhookEvent).toBeTruthy();
      expect(webhookEvent.eventType).toBe('checkout.session.completed');
    });

    it('should handle customer.subscription.updated webhook', async () => {
      // First update user to have stripe customer ID
      await prismaService.user.update({
        where: { id: testUser.id },
        data: { stripeCustomerId: 'cus_test_subscription_update' },
      });

      const webhookPayload = {
        id: 'evt_test_subscription_updated',
        object: 'event',
        api_version: '2022-11-15',
        created: Math.floor(Date.now() / 1000),
        type: 'customer.subscription.updated',
        data: {
          object: {
            id: 'sub_test_123',
            object: 'subscription',
            customer: 'cus_test_subscription_update',
            status: 'active',
          },
        },
      };

      const payload = JSON.stringify(webhookPayload);
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = `t=${timestamp},v1=mock_signature_for_testing`;

      const response = await request(app.getHttpServer())
        .post('/stripe/webhooks')
        .set('stripe-signature', signature)
        .send(payload)
        .expect(200);

      expect(response.body).toEqual({ received: true });

      // Verify user subscription status was updated
      const updatedUser = await prismaService.user.findUnique({
        where: { id: testUser.id },
      });
      expect(updatedUser.subscriptionStatus).toBe('active');
    });

    it('should handle customer.subscription.deleted webhook', async () => {
      const webhookPayload = {
        id: 'evt_test_subscription_deleted',
        object: 'event',
        api_version: '2022-11-15',
        created: Math.floor(Date.now() / 1000),
        type: 'customer.subscription.deleted',
        data: {
          object: {
            id: 'sub_test_456',
            object: 'subscription',
            customer: 'cus_test_subscription_update',
          },
        },
      };

      const payload = JSON.stringify(webhookPayload);
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = `t=${timestamp},v1=mock_signature_for_testing`;

      const response = await request(app.getHttpServer())
        .post('/stripe/webhooks')
        .set('stripe-signature', signature)
        .send(payload)
        .expect(200);

      expect(response.body).toEqual({ received: true });

      // Verify user subscription status was set to inactive
      const updatedUser = await prismaService.user.findUnique({
        where: { id: testUser.id },
      });
      expect(updatedUser.subscriptionStatus).toBe('inactive');
    });

    it('should handle duplicate events idempotently', async () => {
      const webhookPayload = {
        id: 'evt_test_duplicate', // Same ID as previous event
        object: 'event',
        api_version: '2022-11-15',
        created: Math.floor(Date.now() / 1000),
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_test_duplicate',
            customer: 'cus_test_duplicate',
            metadata: {
              user_id: testUser.id,
              tenant_id: testTenant.id,
            },
          },
        },
      };

      const payload = JSON.stringify(webhookPayload);
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = `t=${timestamp},v1=mock_signature_for_testing`;

      // Send first time
      await request(app.getHttpServer())
        .post('/stripe/webhooks')
        .set('stripe-signature', signature)
        .send(payload)
        .expect(200);

      // Send duplicate - should still return 200 but not process again
      await request(app.getHttpServer())
        .post('/stripe/webhooks')
        .set('stripe-signature', signature)
        .send(payload)
        .expect(200);

      // Verify only one webhook event record exists
      const webhookEvents = await prismaService.stripeWebhookEvent.findMany({
        where: { eventId: 'evt_test_duplicate' },
      });
      expect(webhookEvents).toHaveLength(1);
    });

    it('should return 400 for invalid signature', async () => {
      const webhookPayload = {
        id: 'evt_test_invalid_signature',
        type: 'checkout.session.completed',
        data: { object: {} },
      };

      const payload = JSON.stringify(webhookPayload);

      const response = await request(app.getHttpServer())
        .post('/stripe/webhooks')
        .set('stripe-signature', 'invalid_signature')
        .send(payload)
        .expect(400);

      expect(response.body.message).toContain('Invalid signature');
    });

    it('should handle unhandled event types gracefully', async () => {
      const webhookPayload = {
        id: 'evt_test_unhandled',
        object: 'event',
        api_version: '2022-11-15',
        created: Math.floor(Date.now() / 1000),
        type: 'invoice.created', // Unhandled event type
        data: {
          object: {
            id: 'in_test_123',
            customer: 'cus_test_unhandled',
          },
        },
      };

      const payload = JSON.stringify(webhookPayload);
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = `t=${timestamp},v1=mock_signature_for_testing`;

      const response = await request(app.getHttpServer())
        .post('/stripe/webhooks')
        .set('stripe-signature', signature)
        .send(payload)
        .expect(200);

      expect(response.body).toEqual({ received: true });

      // Verify event was still recorded
      const webhookEvent = await prismaService.stripeWebhookEvent.findUnique({
        where: { eventId: 'evt_test_unhandled' },
      });
      expect(webhookEvent).toBeTruthy();
      expect(webhookEvent.eventType).toBe('invoice.created');
    });
  });
});
