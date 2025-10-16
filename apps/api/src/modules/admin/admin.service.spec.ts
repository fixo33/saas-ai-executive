import { Test, TestingModule } from '@nestjs/testing';
import { AdminService } from './admin.service';
import { PrismaService } from '../../prisma/prisma.service';
import { SubscriptionService } from '../subscription/subscription.service';
import { NotFoundException, Logger } from '@nestjs/common';
import { getNextMonthFirstDay } from '../../common/utils/date.utils';

// Mock the date utility
jest.mock('../../common/utils/date.utils');

describe('AdminService', () => {
  let service: AdminService;
  let prismaService: jest.Mocked<PrismaService>;
  let subscriptionService: jest.Mocked<SubscriptionService>;
  let logger: jest.Mocked<Logger>;

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
    },
    tenantLimits: {
      upsert: jest.fn(),
    },
    tenantUsage: {
      upsert: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockSubscriptionService = {
    updateUserSubscription: jest.fn(),
  };

  const mockLogger = {
    log: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    debug: jest.fn(),
  };

  const mockAdminAuth = {
    type: 'api_key' as const,
    adminId: 'admin-123',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: SubscriptionService,
          useValue: mockSubscriptionService,
        },
        {
          provide: Logger,
          useValue: mockLogger,
        },
      ],
    }).compile();

    service = module.get<AdminService>(AdminService);
    prismaService = module.get(PrismaService);
    subscriptionService = module.get(SubscriptionService);
    logger = module.get(Logger);

    // Reset all mocks
    jest.clearAllMocks();

    // Mock the date utility to return a predictable date
    const mockNextMonthDate = new Date('2025-12-01T00:00:00.000Z');
    (getNextMonthFirstDay as jest.Mock).mockReturnValue(mockNextMonthDate);
  });

  describe('activateUserSubscription', () => {
    const userId = 'user-123';
    const tenantId = 'tenant-123';

    const mockUser = {
      id: userId,
      tenantId,
      email: 'test@example.com',
      passwordHash: 'hashedPassword',
      name: 'Test User',
      subscriptionStatus: 'trial',
      subscriptionExpiresAt: new Date('2025-10-18T00:00:00.000Z'),
      languagePreference: 'en',
      createdAt: new Date('2025-10-11T00:00:00.000Z'),
      updatedAt: new Date('2025-10-11T00:00:00.000Z'),
    };

    it('should update TenantLimits to premium on activation', async () => {
      // Arrange
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });

      // Act
      const result = await service.activateUserSubscription(
        userId,
        mockAdminAuth,
      );

      // Assert
      expect(mockPrismaService.tenantLimits.upsert).toHaveBeenCalledWith({
        where: { tenantId },
        update: {
          planType: 'premium',
          maxDocuments: 100,
          maxMessagesPerMonth: 1000,
          trialDurationDays: 0,
        },
        create: {
          tenantId,
          planType: 'premium',
          maxDocuments: 100,
          maxMessagesPerMonth: 1000,
          trialDurationDays: 0,
        },
      });

      expect(result.message).toBe(
        'User subscription activated successfully with premium limits',
      );
      expect(result.user.subscription_status).toBe('active');
    });

    it('should set usage_reset_date to next month on activation', async () => {
      // Arrange
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });

      // Act
      const result = await service.activateUserSubscription(
        userId,
        mockAdminAuth,
      );

      // Assert
      expect(mockPrismaService.tenantUsage.upsert).toHaveBeenCalledWith({
        where: { tenantId },
        update: {
          usageResetDate: new Date('2025-12-01T00:00:00.000Z'),
        },
        create: {
          tenantId,
          documentsCount: 0,
          messagesThisMonth: 0,
          messagesTotal: 0,
          usageResetDate: new Date('2025-12-01T00:00:00.000Z'),
        },
      });

      expect(getNextMonthFirstDay).toHaveBeenCalled();
      expect(result.message).toBe(
        'User subscription activated successfully with premium limits',
      );
    });

    it('should preserve existing usage counters on activation', async () => {
      // Arrange
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });

      // Act
      await service.activateUserSubscription(userId, mockAdminAuth);

      // Assert
      expect(mockPrismaService.tenantUsage.upsert).toHaveBeenCalledWith({
        where: { tenantId },
        update: {
          usageResetDate: expect.any(Date),
        },
        create: {
          tenantId,
          documentsCount: 0,
          messagesThisMonth: 0,
          messagesTotal: 0,
          usageResetDate: expect.any(Date),
        },
      });

      // Note: The update case preserves existing counters (only updates usageResetDate)
      // The create case is for when no TenantUsage record exists
    });

    it('should throw NotFoundException if user does not exist', async () => {
      // Arrange
      mockPrismaService.user.findUnique.mockResolvedValue(null);

      // Act & Assert
      await expect(
        service.activateUserSubscription(userId, mockAdminAuth),
      ).rejects.toThrow(NotFoundException);

      // Verify no database operations were performed
      expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
      expect(mockPrismaService.tenantLimits.upsert).not.toHaveBeenCalled();
      expect(mockPrismaService.tenantUsage.upsert).not.toHaveBeenCalled();
    });

    it('should update user subscription to active with no expiration', async () => {
      // Arrange
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });

      // Act
      await service.activateUserSubscription(userId, mockAdminAuth);

      // Assert
      expect(subscriptionService.updateUserSubscription).toHaveBeenCalledWith(
        userId,
        tenantId,
        'active',
        null, // No expiration for active subscriptions
      );
    });

    it('should log admin action with metadata', async () => {
      // Arrange
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });

      // Act
      await service.activateUserSubscription(userId, mockAdminAuth);

      // Assert
      expect(logger.log).toHaveBeenCalledWith({
        level: 'info',
        message: 'Admin action performed',
        action: 'ACTIVATE_SUBSCRIPTION',
        userId,
        performedBy: 'admin-123',
        timestamp: expect.any(String),
        metadata: {
          previousStatus: 'trial',
          newStatus: 'active',
          tenantId,
          newLimits: {
            planType: 'premium',
            maxDocuments: 100,
            maxMessagesPerMonth: 1000,
          },
        },
      });
    });

    it('should handle transaction errors gracefully', async () => {
      // Arrange
      mockPrismaService.user.findUnique.mockResolvedValue(mockUser);

      const transactionError = new Error('Database connection failed');
      mockPrismaService.$transaction.mockRejectedValue(transactionError);

      // Act & Assert
      await expect(
        service.activateUserSubscription(userId, mockAdminAuth),
      ).rejects.toThrow('Failed to activate user subscription');

      expect(logger.error).toHaveBeenCalledWith(
        'Failed to activate user subscription: Database connection failed',
        transactionError,
      );
    });

    it('should return updated user data after activation', async () => {
      // Arrange
      const updatedUser = {
        ...mockUser,
        subscriptionStatus: 'active' as const,
        subscriptionExpiresAt: null,
      };

      mockPrismaService.user.findUnique
        .mockResolvedValueOnce(mockUser) // First call (before activation)
        .mockResolvedValueOnce(updatedUser); // Second call (after activation)

      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });

      // Act
      const result = await service.activateUserSubscription(
        userId,
        mockAdminAuth,
      );

      // Assert
      expect(result.user).toEqual({
        id: userId,
        email: 'test@example.com',
        name: 'Test User',
        tenant_id: tenantId,
        subscription_status: 'active',
        subscription_expires_at: null,
        language_preference: 'en',
        created_at: mockUser.createdAt,
        updated_at: mockUser.updatedAt,
      });
    });
  });
});
