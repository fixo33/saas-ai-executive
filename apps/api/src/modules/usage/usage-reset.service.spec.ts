import { Test, TestingModule } from '@nestjs/testing';
import {
  UsageResetService,
  ResetSummary,
  ResetDetail,
  ManualResetResult,
} from './usage-reset.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';

describe('UsageResetService', () => {
  let service: UsageResetService;
  let prismaService: PrismaService;

  const mockPrismaService = {
    tenantUsage: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsageResetService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<UsageResetService>(UsageResetService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  describe('performMonthlyReset', () => {
    it('should reset premium tenants with expired reset dates', async () => {
      const now = new Date('2025-11-01T00:00:00Z');
      const tenantsToReset = [
        {
          tenant_id: 'tenant-1',
          messages_this_month: 750,
          tenant: {
            id: 'tenant-1',
            company_name: 'Test Company',
          },
        },
      ];

      mockPrismaService.tenantUsage.findMany.mockResolvedValue(tenantsToReset);
      mockPrismaService.$transaction.mockImplementation((callback) => {
        return callback(mockPrismaService);
      });
      mockPrismaService.tenantUsage.update.mockResolvedValue({});

      jest.spyOn(Date, 'now').mockReturnValue(now.getTime());

      const result: ResetSummary = await service.performMonthlyReset();

      expect(result.total_tenants_reset).toBe(1);
      expect(result.details).toHaveLength(1);
      expect(result.details[0].previous_count).toBe(750);
      expect(mockPrismaService.tenantUsage.findMany).toHaveBeenCalledWith({
        where: {
          usage_reset_date: { lte: now },
          tenant: {
            tenantLimits: {
              plan_type: 'premium',
            },
          },
        },
        include: {
          tenant: {
            select: {
              id: true,
              company_name: true,
            },
          },
        },
      });
    });

    it('should return early when no tenants need reset', async () => {
      const now = new Date('2025-11-01T00:00:00Z');

      mockPrismaService.tenantUsage.findMany.mockResolvedValue([]);
      jest.spyOn(Date, 'now').mockReturnValue(now.getTime());

      const result: ResetSummary = await service.performMonthlyReset();

      expect(result.total_tenants_reset).toBe(0);
      expect(result.details).toHaveLength(0);
      expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
    });

    it('should handle transaction errors gracefully', async () => {
      const now = new Date('2025-11-01T00:00:00Z');
      const tenantsToReset = [
        {
          tenant_id: 'tenant-1',
          messages_this_month: 750,
          tenant: {
            id: 'tenant-1',
            company_name: 'Test Company',
          },
        },
      ];

      mockPrismaService.tenantUsage.findMany.mockResolvedValue(tenantsToReset);
      mockPrismaService.$transaction.mockRejectedValue(
        new Error('Database error'),
      );
      jest.spyOn(Date, 'now').mockReturnValue(now.getTime());

      await expect(service.performMonthlyReset()).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('resetTenantUsage', () => {
    it('should reset specific tenant usage', async () => {
      const tenantId = 'tenant-1';
      const adminId = 'admin-1';
      const now = new Date('2025-11-01T00:00:00Z');

      const tenantUsage = {
        tenant_id: tenantId,
        messages_this_month: 300,
        tenant: {
          id: tenantId,
          company_name: 'Test Company',
        },
      };

      mockPrismaService.tenantUsage.findUnique.mockResolvedValue(tenantUsage);
      mockPrismaService.tenantUsage.update.mockResolvedValue({});
      jest.spyOn(Date, 'now').mockReturnValue(now.getTime());

      const result: ManualResetResult = await service.resetTenantUsage(
        tenantId,
        adminId,
      );

      expect(result.tenant_id).toBe(tenantId);
      expect(result.previous_count).toBe(300);
      expect(result.new_count).toBe(0);
      expect(result.performed_by).toBe(adminId);
    });

    it('should throw NotFoundException for non-existent tenant', async () => {
      const tenantId = 'non-existent-tenant';
      const adminId = 'admin-1';

      mockPrismaService.tenantUsage.findUnique.mockResolvedValue(null);

      await expect(service.resetTenantUsage(tenantId, adminId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should validate required parameters', async () => {
      await expect(service.resetTenantUsage('', 'admin-1')).rejects.toThrow(
        InternalServerErrorException,
      );
      await expect(service.resetTenantUsage('tenant-1', '')).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('calculateNextResetDate', () => {
    it('should return first day of next month', () => {
      const currentDate = new Date('2025-01-15T10:30:00Z');
      const result = (service as any).calculateNextResetDate(currentDate);

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(1); // February (0-indexed)
      expect(result.getDate()).toBe(1);
      expect(result.getHours()).toBe(0);
      expect(result.getMinutes()).toBe(0);
      expect(result.getSeconds()).toBe(0);
      expect(result.getMilliseconds()).toBe(0);
    });

    it('should handle month overflow correctly', () => {
      const currentDate = new Date('2025-01-31T10:30:00Z');
      const result = (service as any).calculateNextResetDate(currentDate);

      expect(result.getFullYear()).toBe(2025);
      expect(result.getMonth()).toBe(1); // February
      expect(result.getDate()).toBe(1);
    });

    it('should handle year transition', () => {
      const currentDate = new Date('2025-12-15T10:30:00Z');
      const result = (service as any).calculateNextResetDate(currentDate);

      expect(result.getFullYear()).toBe(2026);
      expect(result.getMonth()).toBe(0); // January
      expect(result.getDate()).toBe(1);
    });
  });
});
