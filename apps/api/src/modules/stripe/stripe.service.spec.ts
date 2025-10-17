import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { StripeService } from './stripe.service';

describe('StripeService', () => {
  let service: StripeService;
  let mockConfigService: Partial<ConfigService>;

  beforeEach(async () => {
    mockConfigService = {
      get: jest.fn((key: string) => {
        const config = {
          STRIPE_SECRET_KEY: 'sk_test_mock_secret_key',
          STRIPE_PUBLISHABLE_KEY: 'pk_test_mock_publishable_key',
          STRIPE_WEBHOOK_SECRET: 'whsec_test_mock_secret',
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
    it('should return placeholder response', async () => {
      const result = await service.createCheckoutSession();
      expect(result).toEqual({ url: 'placeholder' });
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
