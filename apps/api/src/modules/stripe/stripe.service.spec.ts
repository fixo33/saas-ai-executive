import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { StripeService } from './stripe.service';

// Mock Stripe at the top level
const mockStripe = {
  checkout: {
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

  beforeEach(async () => {
    // Reset mock function calls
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

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StripeService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<StripeService>(StripeService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should initialize Stripe client with secret key', () => {
    expect(mockConfigService.get).toHaveBeenCalledWith('STRIPE_SECRET_KEY');
  });

  it('should throw error if STRIPE_SECRET_KEY is missing', () => {
    expect(() => {
      new StripeService({
        get: jest.fn(() => null),
      } as ConfigService);
    }).toThrow('STRIPE_SECRET_KEY is required');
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
        'tenant-uuid-456'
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
        success_url: 'http://localhost:3000/payment-success?session_id={CHECKOUT_SESSION_ID}',
        cancel_url: 'http://localhost:3000/profile',
      });

      expect(result).toEqual({
        checkout_url: 'https://checkout.stripe.com/pay/cs_test_123',
      });
    });

    it('should throw error if STRIPE_PREMIUM_PRICE_ID is missing', async () => {
      mockConfigService.get = jest.fn((key: string) => {
        const config = {
          STRIPE_SECRET_KEY: 'sk_test_mock_secret_key',
          STRIPE_PUBLISHABLE_KEY: 'pk_test_mock_publishable_key',
          STRIPE_WEBHOOK_SECRET: 'whsec_test_mock_secret',
          FRONTEND_URL: 'http://localhost:3000',
        };
        return config[key];
      });

      await expect(
        service.createCheckoutSession('test@example.com', 'user-123', 'tenant-456')
      ).rejects.toThrow('STRIPE_PREMIUM_PRICE_ID is required but not defined');
    });

    it('should throw error if Stripe API fails', async () => {
      const stripeError = new Error('Stripe API error');
      mockStripe.checkout.sessions.create.mockRejectedValue(stripeError);

      await expect(
        service.createCheckoutSession('test@example.com', 'user-123', 'tenant-456')
      ).rejects.toThrow('Stripe API error');
    });

    it('should log checkout session creation', async () => {
      const mockSession = {
        id: 'cs_test_123',
        url: 'https://checkout.stripe.com/pay/cs_test_123',
      };

      mockStripe.checkout.sessions.create.mockResolvedValue(mockSession);

      const loggerSpy = jest.spyOn((service as any).logger, 'log');

      await service.createCheckoutSession('test@example.com', 'user-123', 'tenant-456');

      expect(loggerSpy).toHaveBeenCalledWith({
        message: 'Creating Stripe checkout session',
        user_id: 'user-123',
        tenant_id: 'tenant-456',
        timestamp: expect.any(String),
      });

      expect(loggerSpy).toHaveBeenCalledWith({
        message: 'Stripe checkout session created',
        session_id: 'cs_test_123',
        user_id: 'user-123',
        checkout_url: 'https://checkout.stripe.com/pay/cs_test_123',
      });
    });

    it('should log errors when checkout session creation fails', async () => {
      const stripeError = new Error('Stripe API error');
      mockStripe.checkout.sessions.create.mockRejectedValue(stripeError);

      const loggerSpy = jest.spyOn((service as any).logger, 'error');

      try {
        await service.createCheckoutSession('test@example.com', 'user-123', 'tenant-456');
      } catch (error) {
        // Expected to throw
      }

      expect(loggerSpy).toHaveBeenCalledWith({
        message: 'Failed to create Stripe checkout session',
        user_id: 'user-123',
        tenant_id: 'tenant-456',
        error: 'Stripe API error',
        timestamp: expect.any(String),
      });
    });
  });

  describe('handleWebhook', () => {
    it('should return received confirmation', async () => {
      const result = await service.handleWebhook();
      expect(result).toEqual({ received: true });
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

    it('should return false when STRIPE_SECRET_KEY is missing', () => {
      // Mock the configService get method for this specific test
      const originalGet = mockConfigService.get;
      mockConfigService.get = jest.fn((key: string) => {
        if (key === 'STRIPE_SECRET_KEY') return null;
        const config = {
          STRIPE_PUBLISHABLE_KEY: 'pk_test_mock_publishable_key',
          STRIPE_WEBHOOK_SECRET: 'whsec_test_mock_secret',
        };
        return config[key];
      });

      const result = service.isConfigured();
      expect(result).toBe(false);

      // Restore original method
      mockConfigService.get = originalGet;
    });

    it('should return false when STRIPE_PUBLISHABLE_KEY is missing', () => {
      const originalGet = mockConfigService.get;
      mockConfigService.get = jest.fn((key: string) => {
        if (key === 'STRIPE_PUBLISHABLE_KEY') return null;
        const config = {
          STRIPE_SECRET_KEY: 'sk_test_mock_secret_key',
          STRIPE_WEBHOOK_SECRET: 'whsec_test_mock_secret',
        };
        return config[key];
      });

      const result = service.isConfigured();
      expect(result).toBe(false);

      mockConfigService.get = originalGet;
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

    it('should return false when ConfigService throws an error', () => {
      const originalGet = mockConfigService.get;
      mockConfigService.get = jest.fn(() => {
        throw new Error('Config service error');
      });

      const result = service.isConfigured();
      expect(result).toBe(false);

      mockConfigService.get = originalGet;
    });
  });
});
