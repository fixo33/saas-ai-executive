import { Test, TestingModule } from '@nestjs/testing';
import { UsageService } from './usage.service';
import { PrismaService } from '../../prisma/prisma.service';
import { InternalServerErrorException } from '@nestjs/common';

describe('UsageService', () => {
  let service: UsageService;
  let prismaService: PrismaService;

  const mockTenantId = 'test-tenant-id';
  const mockUsage = {
    id: 'usage-id',
    tenantId: mockTenantId,
    documentsCount: 5,
    messagesThisMonth: 15,
    messagesTotal: 25,
    lastMessageAt: new Date(),
    usageResetDate: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockLimits = {
    id: 'limits-id',
    tenantId: mockTenantId,
    planType: 'trial',
    maxDocuments: 15,
    maxMessagesPerMonth: 50,
    trialDurationDays: 7,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const mockPrismaService = {
      tenantUsage: {
        update: jest.fn(),
        findUnique: jest.fn(),
      },
      tenantLimits: {
        findUnique: jest.fn(),
      },
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsageService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<UsageService>(UsageService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('incrementDocumentCount', () => {
    it('should increment documentsCount by 1', async () => {
      // Arrange
      prismaService.tenantUsage.update.mockResolvedValue(mockUsage);

      // Act
      await service.incrementDocumentCount(mockTenantId);

      // Assert
      expect(prismaService.tenantUsage.update).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
        data: {
          documentsCount: { increment: 1 },
        },
      });
    });

    it('should throw InternalServerErrorException when Prisma update fails', async () => {
      // Arrange
      const error = new Error('Database error');
      prismaService.tenantUsage.update.mockRejectedValue(error);

      // Act & Assert
      await expect(
        service.incrementDocumentCount(mockTenantId),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('incrementMessageCounters', () => {
    it('should increment only messagesTotal for trial users', async () => {
      // Arrange
      prismaService.tenantUsage.update.mockResolvedValue(mockUsage);

      // Act
      await service.incrementMessageCounters(mockTenantId, 'trial');

      // Assert
      expect(prismaService.tenantUsage.update).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
        data: {
          messagesTotal: { increment: 1 },
          lastMessageAt: expect.any(Date),
        },
      });
    });

    it('should increment both messagesThisMonth and messagesTotal for premium users', async () => {
      // Arrange
      prismaService.tenantUsage.update.mockResolvedValue(mockUsage);

      // Act
      await service.incrementMessageCounters(mockTenantId, 'active');

      // Assert
      expect(prismaService.tenantUsage.update).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
        data: {
          messagesThisMonth: { increment: 1 },
          messagesTotal: { increment: 1 },
          lastMessageAt: expect.any(Date),
        },
      });
    });

    it('should throw InternalServerErrorException when Prisma update fails', async () => {
      // Arrange
      const error = new Error('Database error');
      prismaService.tenantUsage.update.mockRejectedValue(error);

      // Act & Assert
      await expect(
        service.incrementMessageCounters(mockTenantId, 'trial'),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('getCurrentUsage', () => {
    it('should return combined usage and limits', async () => {
      // Arrange
      prismaService.tenantUsage.findUnique.mockResolvedValue(mockUsage);
      prismaService.tenantLimits.findUnique.mockResolvedValue(mockLimits);

      // Act
      const result = await service.getCurrentUsage(mockTenantId);

      // Assert
      expect(prismaService.tenantUsage.findUnique).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
      });
      expect(prismaService.tenantLimits.findUnique).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
      });

      expect(result).toEqual({
        documents_count: 5,
        messages_this_month: 15,
        messages_total: 25,
        limits: {
          max_documents: 15,
          max_messages_per_month: 50,
        },
        plan_type: 'trial',
        usage_reset_date: mockUsage.usageResetDate,
        last_message_at: mockUsage.lastMessageAt,
      });
    });

    it('should throw InternalServerErrorException when usage fetch fails', async () => {
      // Arrange
      const error = new Error('Database error');
      prismaService.tenantUsage.findUnique.mockRejectedValue(error);

      // Act & Assert
      await expect(service.getCurrentUsage(mockTenantId)).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('should throw InternalServerErrorException when limits fetch fails', async () => {
      // Arrange
      prismaService.tenantUsage.findUnique.mockResolvedValue(mockUsage);
      const error = new Error('Database error');
      prismaService.tenantLimits.findUnique.mockRejectedValue(error);

      // Act & Assert
      await expect(service.getCurrentUsage(mockTenantId)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
