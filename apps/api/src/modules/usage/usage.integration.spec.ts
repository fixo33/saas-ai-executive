import { Test, TestingModule } from '@nestjs/testing';
import { UsageService } from './usage.service';
import { UsageController } from './usage.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';

// Set test environment
process.env.NODE_ENV = 'test';

describe('Usage Integration Tests', () => {
  let usageService: UsageService;
  let usageController: UsageController;
  let prismaService: PrismaService;
  let jwtService: JwtService;

  const mockTenantId = 'integration-test-tenant';
  const mockUserId = 'integration-test-user';

  const mockPrismaService = {
    tenantUsage: {
      findUnique: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    },
    tenantLimits: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [UsageController],
      providers: [
        UsageService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        JwtService,
      ],
    }).compile();

    usageController = moduleFixture.get<UsageController>(UsageController);
    usageService = moduleFixture.get<UsageService>(UsageService);
    prismaService = moduleFixture.get<PrismaService>(PrismaService);
    jwtService = moduleFixture.get<JwtService>(JwtService);
  });

  beforeEach(async () => {
    // Reset all mocks before each test
    jest.clearAllMocks();
  });

  describe('Usage Controller Integration', () => {
    beforeEach(async () => {
      // Setup test data for each test
      mockPrismaService.tenantUsage.findUnique.mockResolvedValue({
        tenantId: mockTenantId,
        documentsCount: 5,
        messagesThisMonth: 15,
        messagesTotal: 25,
        usageResetDate: new Date(),
      });

      mockPrismaService.tenantLimits.findUnique.mockResolvedValue({
        tenantId: mockTenantId,
        planType: 'trial',
        maxDocuments: 15,
        maxMessagesPerMonth: 50,
        trialDurationDays: 7,
      });
    });

    it('should return usage data through controller', async () => {
      const mockUser = {
        userId: mockUserId,
        email: 'test@example.com',
        tenantId: mockTenantId,
      };

      const result = await usageController.getCurrentUsage(mockTenantId);

      expect(result).toBeDefined();
      expect(result.documents_count).toBe(5);
      expect(result.messages_this_month).toBe(15);
      expect(result.messages_total).toBe(25);
      expect(result.limits).toEqual({
        max_documents: 15,
        max_messages_per_month: 50,
      });
      expect(result.plan_type).toBe('trial');
      expect(result.usage_reset_date).toBeDefined();
      expect(result.last_message_at).toBeUndefined();

      // Verify that UsageService was called correctly
      expect(mockPrismaService.tenantUsage.findUnique).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
      });

      expect(mockPrismaService.tenantLimits.findUnique).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
      });
    });

    it('should handle empty usage data for new tenant', async () => {
      // According to the actual service, it throws an error when either usage or limits is missing
      mockPrismaService.tenantUsage.findUnique.mockResolvedValue(null);
      mockPrismaService.tenantLimits.findUnique.mockResolvedValue(null);

      await expect(
        usageController.getCurrentUsage('new-tenant-test'),
      ).rejects.toThrow('Failed to retrieve usage data');
    });

    it('should handle database errors gracefully', async () => {
      mockPrismaService.tenantUsage.findUnique.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(
        usageController.getCurrentUsage(mockTenantId),
      ).rejects.toThrow('Failed to retrieve usage data');
    });

    it('should verify tenant isolation in service calls', async () => {
      const result = await usageController.getCurrentUsage(mockTenantId);

      // Verify that the correct tenant ID was used
      expect(mockPrismaService.tenantUsage.findUnique).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
      });

      expect(mockPrismaService.tenantLimits.findUnique).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
      });
    });

    it('should return consistent data structure', async () => {
      const result = await usageController.getCurrentUsage(mockTenantId);

      // Verify the structure matches expected format
      expect(result).toMatchObject({
        documents_count: expect.any(Number),
        messages_this_month: expect.any(Number),
        messages_total: expect.any(Number),
        limits: {
          max_documents: expect.any(Number),
          max_messages_per_month: expect.any(Number),
        },
        plan_type: expect.any(String),
        usage_reset_date: expect.any(String), // Accepts any string (Date will be serialized)
      });
    });
  });

  describe('Usage Service Integration', () => {
    it('should integrate with increment methods', async () => {
      // Mock successful counter increment
      mockPrismaService.tenantUsage.update.mockResolvedValue({});

      await usageService.incrementDocumentCount(mockTenantId);

      expect(mockPrismaService.tenantUsage.update).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
        data: {
          documentsCount: { increment: 1 },
        },
      });

      // Test message counter increment
      await usageService.incrementMessageCounters(mockTenantId, 'trial');

      expect(mockPrismaService.tenantUsage.update).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
        data: {
          messagesTotal: { increment: 1 },
          lastMessageAt: expect.any(Date),
        },
      });

      // Test message counter increment for premium user
      await usageService.incrementMessageCounters(mockTenantId, 'active');

      expect(mockPrismaService.tenantUsage.update).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
        data: {
          messagesThisMonth: { increment: 1 },
          messagesTotal: { increment: 1 },
          lastMessageAt: expect.any(Date),
        },
      });
    });

    it('should handle counter increment errors gracefully', async () => {
      mockPrismaService.tenantUsage.update.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(
        usageService.incrementDocumentCount(mockTenantId),
      ).rejects.toThrow('Failed to update usage counter');

      await expect(
        usageService.incrementMessageCounters(mockTenantId, 'trial'),
      ).rejects.toThrow('Failed to update usage counter');
    });

    it('should combine usage and limits data correctly', async () => {
      const mockUsage = {
        tenantId: mockTenantId,
        documentsCount: 8,
        messagesThisMonth: 20,
        messagesTotal: 35,
        usageResetDate: new Date('2023-12-01'),
      };

      const mockLimits = {
        tenantId: mockTenantId,
        planType: 'active',
        maxDocuments: 20,
        maxMessagesPerMonth: 100,
      };

      mockPrismaService.tenantUsage.findUnique.mockResolvedValue(mockUsage);
      mockPrismaService.tenantLimits.findUnique.mockResolvedValue(mockLimits);

      const result = await usageService.getCurrentUsage(mockTenantId);

      expect(result).toEqual({
        documents_count: 8,
        messages_this_month: 20,
        messages_total: 35,
        limits: {
          max_documents: 20,
          max_messages_per_month: 100,
        },
        plan_type: 'active',
        usage_reset_date: mockUsage.usageResetDate,
        last_message_at: undefined,
      });
    });

    it('should handle missing limits data', async () => {
      // According to the actual service, it throws an error when either usage or limits is missing
      const mockUsage = {
        tenantId: mockTenantId,
        documentsCount: 3,
        messagesThisMonth: 5,
        messagesTotal: 10,
        usageResetDate: new Date(),
      };

      mockPrismaService.tenantUsage.findUnique.mockResolvedValue(mockUsage);
      mockPrismaService.tenantLimits.findUnique.mockResolvedValue(null);

      await expect(usageService.getCurrentUsage(mockTenantId)).rejects.toThrow(
        'Failed to retrieve usage data',
      );
    });

    it('should handle missing usage data', async () => {
      const mockLimits = {
        tenantId: mockTenantId,
        planType: 'trial',
        maxDocuments: 10,
        maxMessagesPerMonth: 25,
      };

      mockPrismaService.tenantUsage.findUnique.mockResolvedValue(null);
      mockPrismaService.tenantLimits.findUnique.mockResolvedValue(mockLimits);

      await expect(usageService.getCurrentUsage(mockTenantId)).rejects.toThrow(
        'Failed to retrieve usage data',
      );
    });
  });
});
