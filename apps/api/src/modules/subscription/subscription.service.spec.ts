import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import {
  SubscriptionService,
  SubscriptionStatus,
} from './subscription.service';

describe('SubscriptionService', () => {
  let service: SubscriptionService;
  let prismaService: jest.Mocked<PrismaService>;
  let configService: jest.Mocked<ConfigService>;

  const mockPrismaService = {
    user: {
      findFirst: jest.fn(),
      updateMany: jest.fn(),
    },
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<SubscriptionService>(SubscriptionService);
    prismaService = module.get(PrismaService);
    configService = module.get(ConfigService);

    jest.clearAllMocks();
  });

  describe('getTrialDurationDays', () => {
    it('should return trial duration from config', () => {
      // Arrange
      const expectedDays = 14;
      mockConfigService.get.mockReturnValue(expectedDays);

      // Act
      const result = service.getTrialDurationDays();

      // Assert
      expect(result).toBe(expectedDays);
      expect(configService.get).toHaveBeenCalledWith('TRIAL_DURATION_DAYS');
    });

    it('should return default 7 days when config is not set', () => {
      // Arrange
      mockConfigService.get.mockReturnValue(undefined);

      // Act
      const result = service.getTrialDurationDays();

      // Assert
      expect(result).toBe(7);
    });
  });

  describe('calculateTrialExpiration', () => {
    it('should calculate trial expiration correctly with default start date', () => {
      // Arrange
      mockConfigService.get.mockReturnValue(7);
      const now = new Date();
      const expectedExpiration = new Date(now);
      expectedExpiration.setDate(expectedExpiration.getDate() + 7);

      // Act
      const result = service.calculateTrialExpiration();

      // Assert
      expect(result).toBeInstanceOf(Date);
      // Allow for 1 second difference due to execution time
      expect(
        Math.abs(result.getTime() - expectedExpiration.getTime()),
      ).toBeLessThan(1000);
    });

    it('should calculate trial expiration correctly with custom start date', () => {
      // Arrange
      mockConfigService.get.mockReturnValue(14);
      const startDate = new Date('2025-01-01T00:00:00Z');
      const expectedExpiration = new Date('2025-01-15T00:00:00Z');

      // Act
      const result = service.calculateTrialExpiration(startDate);

      // Assert
      expect(result).toEqual(expectedExpiration);
    });
  });

  describe('analyzeSubscriptionStatus', () => {
    it('should return active subscription info for active status', () => {
      // Arrange
      const status: SubscriptionStatus = 'active';
      const expiresAt = new Date('2025-12-31T23:59:59Z');

      // Act
      const result = service.analyzeSubscriptionStatus(status, expiresAt);

      // Assert
      expect(result).toEqual({
        status: 'active',
        expiresAt: null,
        isExpired: false,
        daysRemaining: null,
      });
    });

    it('should return inactive subscription info for inactive status', () => {
      // Arrange
      const status: SubscriptionStatus = 'inactive';
      const expiresAt = new Date('2025-12-31T23:59:59Z');

      // Act
      const result = service.analyzeSubscriptionStatus(status, expiresAt);

      // Assert
      expect(result).toEqual({
        status: 'inactive',
        expiresAt,
        isExpired: true,
        daysRemaining: 0,
      });
    });

    it('should return valid trial subscription info for future expiration', () => {
      // Arrange
      const status: SubscriptionStatus = 'trial';
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 5); // 5 days from now

      // Act
      const result = service.analyzeSubscriptionStatus(status, expiresAt);

      // Assert
      expect(result.status).toBe('trial');
      expect(result.expiresAt).toBe(expiresAt);
      expect(result.isExpired).toBe(false);
      expect(result.daysRemaining).toBeGreaterThanOrEqual(4); // Allow for execution time
      expect(result.daysRemaining).toBeLessThanOrEqual(5);
    });

    it('should return expired trial subscription info for past expiration', () => {
      // Arrange
      const status: SubscriptionStatus = 'trial';
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() - 3); // 3 days ago

      // Act
      const result = service.analyzeSubscriptionStatus(status, expiresAt);

      // Assert
      expect(result.status).toBe('trial');
      expect(result.expiresAt).toBe(expiresAt);
      expect(result.isExpired).toBe(true);
      expect(result.daysRemaining).toBe(0);
    });

    it('should return trial subscription info for trial without expiration', () => {
      // Arrange
      const status: SubscriptionStatus = 'trial';

      // Act
      const result = service.analyzeSubscriptionStatus(status, null);

      // Assert
      expect(result.status).toBe('trial');
      expect(result.expiresAt).toBe(null);
      expect(result.isExpired).toBe(false);
      expect(result.daysRemaining).toBe(null);
    });
  });

  describe('setupTrialSubscription', () => {
    it('should set up trial subscription with correct expiration', () => {
      // Arrange
      mockConfigService.get.mockReturnValue(7);
      const now = new Date();
      const expectedExpiration = new Date(now);
      expectedExpiration.setDate(expectedExpiration.getDate() + 7);

      // Act
      const result = service.setupTrialSubscription();

      // Assert
      expect(result).toEqual({
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: expect.any(Date),
      });
      expect(
        Math.abs(
          result.subscriptionExpiresAt.getTime() - expectedExpiration.getTime(),
        ),
      ).toBeLessThan(1000);
    });
  });

  describe('getUserSubscription', () => {
    it('should return subscription info for existing user', async () => {
      // Arrange
      const userId = 'user-123';
      const tenantId = 'tenant-123';
      const mockUser = {
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
      };

      mockPrismaService.user.findFirst.mockResolvedValue(mockUser as any);

      // Act
      const result = await service.getUserSubscription(userId, tenantId);

      // Assert
      expect(prismaService.user.findFirst).toHaveBeenCalledWith({
        where: {
          id: userId,
          tenantId: tenantId,
        },
        select: {
          subscriptionStatus: true,
          subscriptionExpiresAt: true,
        },
      });
      expect(result).toEqual({
        status: 'trial',
        expiresAt: mockUser.subscriptionExpiresAt,
        isExpired: false,
        daysRemaining: expect.any(Number),
      });
    });

    it('should return null for non-existing user', async () => {
      // Arrange
      const userId = 'non-existing-user';
      const tenantId = 'tenant-123';

      mockPrismaService.user.findFirst.mockResolvedValue(null);

      // Act
      const result = await service.getUserSubscription(userId, tenantId);

      // Assert
      expect(result).toBeNull();
      expect(prismaService.user.findFirst).toHaveBeenCalledWith({
        where: {
          id: userId,
          tenantId: tenantId,
        },
        select: {
          subscriptionStatus: true,
          subscriptionExpiresAt: true,
        },
      });
    });
  });

  describe('isUserSubscriptionActive', () => {
    it('should return true for active subscription', async () => {
      // Arrange
      const userId = 'user-123';
      const tenantId = 'tenant-123';
      const mockUser = {
        subscriptionStatus: 'active',
        subscriptionExpiresAt: null,
      };

      mockPrismaService.user.findFirst.mockResolvedValue(mockUser as any);

      // Act
      const result = await service.isUserSubscriptionActive(userId, tenantId);

      // Assert
      expect(result).toBe(true);
    });

    it('should return true for valid trial subscription', async () => {
      // Arrange
      const userId = 'user-123';
      const tenantId = 'tenant-123';
      const mockUser = {
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
      };

      mockPrismaService.user.findFirst.mockResolvedValue(mockUser as any);

      // Act
      const result = await service.isUserSubscriptionActive(userId, tenantId);

      // Assert
      expect(result).toBe(true);
    });

    it('should return false for expired trial subscription', async () => {
      // Arrange
      const userId = 'user-123';
      const tenantId = 'tenant-123';
      const mockUser = {
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
      };

      mockPrismaService.user.findFirst.mockResolvedValue(mockUser as any);

      // Act
      const result = await service.isUserSubscriptionActive(userId, tenantId);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false for inactive subscription', async () => {
      // Arrange
      const userId = 'user-123';
      const tenantId = 'tenant-123';
      const mockUser = {
        subscriptionStatus: 'inactive',
        subscriptionExpiresAt: new Date(),
      };

      mockPrismaService.user.findFirst.mockResolvedValue(mockUser as any);

      // Act
      const result = await service.isUserSubscriptionActive(userId, tenantId);

      // Assert
      expect(result).toBe(false);
    });

    it('should return false for non-existing user', async () => {
      // Arrange
      const userId = 'non-existing-user';
      const tenantId = 'tenant-123';

      mockPrismaService.user.findFirst.mockResolvedValue(null);

      // Act
      const result = await service.isUserSubscriptionActive(userId, tenantId);

      // Assert
      expect(result).toBe(false);
    });
  });

  describe('updateUserSubscription', () => {
    it('should update user subscription status', async () => {
      // Arrange
      const userId = 'user-123';
      const tenantId = 'tenant-123';
      const status: SubscriptionStatus = 'active';
      const expiresAt = null;

      mockPrismaService.user.updateMany.mockResolvedValue({ count: 1 } as any);

      // Act
      await service.updateUserSubscription(userId, tenantId, status, expiresAt);

      // Assert
      expect(prismaService.user.updateMany).toHaveBeenCalledWith({
        where: {
          id: userId,
          tenantId: tenantId,
        },
        data: {
          subscriptionStatus: status,
          subscriptionExpiresAt: expiresAt,
        },
      });
    });

    it('should update user subscription with expiration date', async () => {
      // Arrange
      const userId = 'user-123';
      const tenantId = 'tenant-123';
      const status: SubscriptionStatus = 'trial';
      const expiresAt = new Date('2025-12-31T23:59:59Z');

      mockPrismaService.user.updateMany.mockResolvedValue({ count: 1 } as any);

      // Act
      await service.updateUserSubscription(userId, tenantId, status, expiresAt);

      // Assert
      expect(prismaService.user.updateMany).toHaveBeenCalledWith({
        where: {
          id: userId,
          tenantId: tenantId,
        },
        data: {
          subscriptionStatus: status,
          subscriptionExpiresAt: expiresAt,
        },
      });
    });
  });
});
