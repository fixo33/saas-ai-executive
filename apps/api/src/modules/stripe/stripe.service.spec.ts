import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { HttpException } from '@nestjs/common';
import { StripeService } from './stripe.service';
import { PrismaService } from '../../prisma/prisma.service';

// Mock Stripe
const mockStripe = {
  checkout: {
    sessions: {
      create: jest.fn(),
    },
  },
  webhooks: {
    constructEvent: jest.fn(),
  },
  billingPortal: {
    sessions: {
      create: jest.fn(),
    },
  },
};

jest.mock('stripe', () => {
  return jest.fn(() => mockStripe);
});

describe('StripeService', () => {
  let service: StripeService;
  let mockConfigService: Partial<ConfigService>;
  let mockPrismaService: Partial<PrismaService>;

  beforeEach(async () => {
    jest.clearAllMocks();

    mockConfigService = {
      get: jest.fn((key: string) => {
        const config = {
          STRIPE_SECRET_KEY: 'sk_test_mock_secret_key',
          STRIPE_PUBLISHABLE_KEY: 'pk_test_mock_publishable_key',
          STRIPE_WEBHOOK_SECRET: 'whsec_test_mock_secret',
          STRIPE_PREMIUM_PRICE_ID: 'price_test_premium',
          FRONTEND_URL: 'http://localhost:3000',
        };
        return config[key];
      }),
    };

    mockPrismaService = {
      stripeWebhookEvent: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      tenantLimits: {
        update: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StripeService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<StripeService>(StripeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createCheckoutSession', () => {
    it('should create checkout session with correct parameters', async () => {
      const mockSession = {
        id: 'cs_test_123',
        url: 'https://checkout.stripe.com/pay/cs_test_123',
      };

      mockStripe.checkout.sessions.create.mockResolvedValue(mockSession);

      const result = await service.createCheckoutSession(
        'test@example.com',
        'user-uuid-123',
        'tenant-uuid-456',
      );

      expect(mockStripe.checkout.sessions.create).toHaveBeenCalledWith({
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [
          {
            price: 'price_test_premium',
            quantity: 1,
          },
        ],
        customer_email: 'test@example.com',
        metadata: {
          user_id: 'user-uuid-123',
          tenant_id: 'tenant-uuid-456',
        },
        success_url:
          'http://localhost:3000/payment-success?session_id={CHECKOUT_SESSION_ID}',
        cancel_url: 'http://localhost:3000/profile',
      });

      expect(result).toEqual({
        checkout_url: 'https://checkout.stripe.com/pay/cs_test_123',
      });
    });

    it('should throw error if session.url is null', async () => {
      const mockSession = {
        id: 'cs_test_123',
        url: null,
      };

      mockStripe.checkout.sessions.create.mockResolvedValue(mockSession);

      await expect(
        service.createCheckoutSession(
          'test@example.com',
          'user-123',
          'tenant-456',
        ),
      ).rejects.toThrow('Failed to generate checkout URL');
    });
  });

  describe('handleWebhookEvent', () => {
    it('should handle checkout.session.completed event successfully', async () => {
      const mockSignature = 't=123,v1=abc123,v0=def456';
      const mockRawBody = Buffer.from('{"test": "data"}');
      const mockEvent = {
        id: 'evt_test_123',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_test_123',
            customer: 'cus_test_123',
            metadata: {
              user_id: 'user-123',
              tenant_id: 'tenant-456',
            },
          },
        },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      (
        mockPrismaService.stripeWebhookEvent.findUnique as jest.Mock
      ).mockResolvedValue(null);

      // Mock transaction
      const mockTransaction = jest.fn((callback) => {
        return callback({
          user: { update: jest.fn().mockResolvedValue({}) },
          tenantLimits: { update: jest.fn().mockResolvedValue({}) },
        });
      });
      (mockPrismaService.$transaction as jest.Mock) = mockTransaction;

      (
        mockPrismaService.stripeWebhookEvent.create as jest.Mock
      ).mockResolvedValue({});

      const result = await service.handleWebhookEvent(
        mockSignature,
        mockRawBody,
      );

      expect(result).toEqual({ received: true });
      expect(mockStripe.webhooks.constructEvent).toHaveBeenCalledWith(
        mockRawBody,
        mockSignature,
        'whsec_test_mock_secret',
      );
      expect(
        mockPrismaService.stripeWebhookEvent.findUnique,
      ).toHaveBeenCalledWith({
        where: { eventId: 'evt_test_123' },
      });
      expect(mockPrismaService.$transaction).toHaveBeenCalled();
      expect(mockPrismaService.stripeWebhookEvent.create).toHaveBeenCalledWith({
        data: {
          eventId: 'evt_test_123',
          eventType: 'checkout.session.completed',
        },
      });
    });

    it('should skip already processed events (idempotency)', async () => {
      const mockSignature = 't=123,v1=abc123,v0=def456';
      const mockRawBody = Buffer.from('{"test": "data"}');
      const mockEvent = {
        id: 'evt_test_123',
        type: 'checkout.session.completed',
        data: { object: {} },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      (
        mockPrismaService.stripeWebhookEvent.findUnique as jest.Mock
      ).mockResolvedValue({
        eventId: 'evt_test_123',
      });

      const result = await service.handleWebhookEvent(
        mockSignature,
        mockRawBody,
      );

      expect(result).toEqual({ received: true });
      expect(
        mockPrismaService.stripeWebhookEvent.create,
      ).not.toHaveBeenCalled();
    });

    it('should handle customer.subscription.updated event', async () => {
      const mockSignature = 't=123,v1=abc123,v0=def456';
      const mockRawBody = Buffer.from('{"test": "data"}');
      const mockEvent = {
        id: 'evt_test_456',
        type: 'customer.subscription.updated',
        data: {
          object: {
            customer: 'cus_test_123',
            status: 'active',
          },
        },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      (
        mockPrismaService.stripeWebhookEvent.findUnique as jest.Mock
      ).mockResolvedValue(null);
      (mockPrismaService.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'user-123',
      });
      (mockPrismaService.user.update as jest.Mock).mockResolvedValue({});
      (
        mockPrismaService.stripeWebhookEvent.create as jest.Mock
      ).mockResolvedValue({});

      const result = await service.handleWebhookEvent(
        mockSignature,
        mockRawBody,
      );

      expect(result).toEqual({ received: true });
      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
        where: { stripeCustomerId: 'cus_test_123' },
      });
      expect(mockPrismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: { subscriptionStatus: 'active' },
      });
    });

    it('should handle customer.subscription.deleted event', async () => {
      const mockSignature = 't=123,v1=abc123,v0=def456';
      const mockRawBody = Buffer.from('{"test": "data"}');
      const mockEvent = {
        id: 'evt_test_789',
        type: 'customer.subscription.deleted',
        data: {
          object: {
            customer: 'cus_test_123',
          },
        },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      (
        mockPrismaService.stripeWebhookEvent.findUnique as jest.Mock
      ).mockResolvedValue(null);
      (mockPrismaService.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'user-123',
      });
      (mockPrismaService.user.update as jest.Mock).mockResolvedValue({});
      (
        mockPrismaService.stripeWebhookEvent.create as jest.Mock
      ).mockResolvedValue({});

      const result = await service.handleWebhookEvent(
        mockSignature,
        mockRawBody,
      );

      expect(result).toEqual({ received: true });
      expect(mockPrismaService.user.update).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: { subscriptionStatus: 'inactive' },
      });
    });

    it('should log unhandled event types', async () => {
      const mockSignature = 't=123,v1=abc123,v0=def456';
      const mockRawBody = Buffer.from('{"test": "data"}');
      const mockEvent = {
        id: 'evt_test_unhandled',
        type: 'invoice.created',
        data: { object: {} },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      (
        mockPrismaService.stripeWebhookEvent.findUnique as jest.Mock
      ).mockResolvedValue(null);
      (
        mockPrismaService.stripeWebhookEvent.create as jest.Mock
      ).mockResolvedValue({});

      const loggerSpy = jest.spyOn((service as any).logger, 'log');

      await service.handleWebhookEvent(mockSignature, mockRawBody);

      expect(loggerSpy).toHaveBeenCalledWith(
        'Unhandled event type: invoice.created',
      );
      expect(mockPrismaService.stripeWebhookEvent.create).toHaveBeenCalledWith({
        data: {
          eventId: 'evt_test_unhandled',
          eventType: 'invoice.created',
        },
      });
    });

    it('should handle user not found in subscription events gracefully', async () => {
      const mockSignature = 't=123,v1=abc123,v0=def456';
      const mockRawBody = Buffer.from('{"test": "data"}');
      const mockEvent = {
        id: 'evt_test_user_not_found',
        type: 'customer.subscription.updated',
        data: {
          object: {
            customer: 'cus_test_123',
            status: 'active',
          },
        },
      };

      mockStripe.webhooks.constructEvent.mockReturnValue(mockEvent);
      (
        mockPrismaService.stripeWebhookEvent.findUnique as jest.Mock
      ).mockResolvedValue(null);
      (mockPrismaService.user.findUnique as jest.Mock).mockResolvedValue(null);
      (
        mockPrismaService.stripeWebhookEvent.create as jest.Mock
      ).mockResolvedValue({});

      const loggerSpy = jest.spyOn((service as any).logger, 'warn');

      const result = await service.handleWebhookEvent(
        mockSignature,
        mockRawBody,
      );

      expect(result).toEqual({ received: true });
      expect(loggerSpy).toHaveBeenCalledWith(
        'User not found for customer cus_test_123',
      );
    });
  });

  describe('createCustomerPortalSession', () => {
    it('should create portal session successfully', async () => {
      const mockUser = {
        stripeCustomerId: 'cus_test123',
        email: 'user@test.com',
      };

      const mockSession = {
        id: 'ps_test123',
        url: 'https://billing.stripe.com/session/test',
      };

      (mockPrismaService.user.findUnique as jest.Mock).mockResolvedValue(
        mockUser as any,
      );
      mockStripe.billingPortal.sessions.create.mockResolvedValue(mockSession);

      const result = await service.createCustomerPortalSession(
        'user-uuid',
        'https://app.test.com/profile',
      );

      expect(result).toEqual({ portal_url: mockSession.url });
      expect(mockPrismaService.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user-uuid' },
        select: { stripeCustomerId: true, email: true },
      });
      expect(mockStripe.billingPortal.sessions.create).toHaveBeenCalledWith({
        customer: 'cus_test123',
        return_url: 'https://app.test.com/profile',
      });
    });

    it('should throw error if user has no stripe_customer_id', async () => {
      const mockUser = {
        stripeCustomerId: null,
        email: 'user@test.com',
      };

      (mockPrismaService.user.findUnique as jest.Mock).mockResolvedValue(
        mockUser as any,
      );

      await expect(
        service.createCustomerPortalSession(
          'user-uuid',
          'https://app.test.com/profile',
        ),
      ).rejects.toThrow('No Stripe customer found. Please subscribe first.');
    });

    it('should throw error if user not found', async () => {
      (mockPrismaService.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(
        service.createCustomerPortalSession(
          'user-uuid',
          'https://app.test.com/profile',
        ),
      ).rejects.toThrow('No Stripe customer found. Please subscribe first.');
    });

    it('should handle Stripe API error', async () => {
      const mockUser = {
        stripeCustomerId: 'cus_test123',
        email: 'user@test.com',
      };

      (mockPrismaService.user.findUnique as jest.Mock).mockResolvedValue(
        mockUser as any,
      );
      mockStripe.billingPortal.sessions.create.mockRejectedValue(
        new Error('Stripe API error'),
      );

      await expect(
        service.createCustomerPortalSession(
          'user-uuid',
          'https://app.test.com/profile',
        ),
      ).rejects.toThrow('Failed to create portal session. Please try again.');
    });

    it('should log portal session creation', async () => {
      const mockUser = {
        stripeCustomerId: 'cus_test123',
        email: 'user@test.com',
      };

      const mockSession = {
        id: 'ps_test123',
        url: 'https://billing.stripe.com/session/test',
      };

      (mockPrismaService.user.findUnique as jest.Mock).mockResolvedValue(
        mockUser as any,
      );
      mockStripe.billingPortal.sessions.create.mockResolvedValue(mockSession);

      const loggerSpy = jest.spyOn((service as any).logger, 'log');

      await service.createCustomerPortalSession(
        'user-uuid',
        'https://app.test.com/profile',
      );

      expect(loggerSpy).toHaveBeenCalledWith({
        message: 'Customer portal session created',
        user_id: 'user-uuid',
        customer_id: 'cus_test123',
        portal_session_id: 'ps_test123',
      });
    });
  });

  describe('getStripeClient', () => {
    it('should return the Stripe client instance', () => {
      const client = service.getStripeClient();
      expect(client).toBeDefined();
      expect(typeof client.checkout).toBe('object');
    });
  });

  describe('isConfigured', () => {
    it('should return true when all required environment variables are present', () => {
      const result = service.isConfigured();
      expect(result).toBe(true);
    });

    it('should return false when STRIPE_WEBHOOK_SECRET is missing', () => {
      const originalGet = mockConfigService.get;
      mockConfigService.get = jest.fn((key: string) => {
        if (key === 'STRIPE_WEBHOOK_SECRET') return null;
        const config = {
          STRIPE_SECRET_KEY: 'sk_test_mock_secret_key',
          STRIPE_PUBLISHABLE_KEY: 'pk_test_mock_publishable_key',
        };
        return config[key];
      });

      const result = service.isConfigured();
      expect(result).toBe(false);

      mockConfigService.get = originalGet;
    });
  });
});
