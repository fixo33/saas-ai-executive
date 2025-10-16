import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { DocumentLimitGuard } from './document-limit.guard';
import {
  UsageService,
  UsageDashboard,
} from '../../modules/usage/usage.service';

describe('DocumentLimitGuard', () => {
  let guard: DocumentLimitGuard;
  let mockUsageService: jest.Mocked<UsageService>;

  beforeEach(() => {
    mockUsageService = {
      getCurrentUsage: jest.fn(),
    } as any;

    guard = new DocumentLimitGuard(mockUsageService);
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  describe('canActivate', () => {
    const mockTenantId = 'tenant-123';
    const mockContext = (user: any): ExecutionContext => {
      const mockRequest = { user };
      return {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
      } as ExecutionContext;
    };

    it('should return true when documents_count < max_documents', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 10,
        messages_this_month: 5,
        messages_total: 20,
        limits: {
          max_documents: 15,
          max_messages_per_month: 50,
        },
        plan_type: 'trial',
        usage_reset_date: new Date(),
        last_message_at: new Date(),
      };

      mockUsageService.getCurrentUsage.mockResolvedValue(mockUsage);

      const result = await guard.canActivate(
        mockContext({ tenantId: mockTenantId }),
      );

      expect(result).toBe(true);
      expect(mockUsageService.getCurrentUsage).toHaveBeenCalledWith(
        mockTenantId,
      );
    });

    it('should throw ForbiddenException when documents_count >= max_documents for trial user', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 15,
        messages_this_month: 5,
        messages_total: 20,
        limits: {
          max_documents: 15,
          max_messages_per_month: 50,
        },
        plan_type: 'trial',
        usage_reset_date: new Date(),
        last_message_at: new Date(),
      };

      mockUsageService.getCurrentUsage.mockResolvedValue(mockUsage);

      await expect(
        guard.canActivate(mockContext({ tenantId: mockTenantId })),
      ).rejects.toThrow(ForbiddenException);

      // Verify error structure
      try {
        await guard.canActivate(mockContext({ tenantId: mockTenantId }));
      } catch (error) {
        expect(error).toBeInstanceOf(ForbiddenException);
        expect(error.response).toMatchObject({
          error: {
            code: 'DOCUMENT_LIMIT_EXCEEDED',
            message:
              'Trial limit: 15 documents. Contact us for Premium (100 documents)',
            details: {
              current_count: 15,
              max_documents: 15,
              plan_type: 'trial',
              upgrade_url: '/contact',
            },
          },
        });
        expect(error.response.error.timestamp).toBeDefined();
      }
    });

    it('should throw ForbiddenException with premium-specific message for premium user', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 100,
        messages_this_month: 5,
        messages_total: 20,
        limits: {
          max_documents: 100,
          max_messages_per_month: 50,
        },
        plan_type: 'premium',
        usage_reset_date: new Date(),
        last_message_at: new Date(),
      };

      mockUsageService.getCurrentUsage.mockResolvedValue(mockUsage);

      await expect(
        guard.canActivate(mockContext({ tenantId: mockTenantId })),
      ).rejects.toThrow(ForbiddenException);

      // Verify error structure
      try {
        await guard.canActivate(mockContext({ tenantId: mockTenantId }));
      } catch (error) {
        expect(error).toBeInstanceOf(ForbiddenException);
        expect(error.response).toMatchObject({
          error: {
            code: 'DOCUMENT_LIMIT_EXCEEDED',
            message:
              'Premium limit: 100 documents. Contact us for Enterprise (unlimited)',
            details: {
              current_count: 100,
              max_documents: 100,
              plan_type: 'premium',
              upgrade_url: '/upgrade',
            },
          },
        });
      }
    });

    it('should throw ForbiddenException with generic message for unknown plan type', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 50,
        messages_this_month: 5,
        messages_total: 20,
        limits: {
          max_documents: 50,
          max_messages_per_month: 50,
        },
        plan_type: 'custom',
        usage_reset_date: new Date(),
        last_message_at: new Date(),
      };

      mockUsageService.getCurrentUsage.mockResolvedValue(mockUsage);

      await expect(
        guard.canActivate(mockContext({ tenantId: mockTenantId })),
      ).rejects.toThrow(ForbiddenException);

      try {
        await guard.canActivate(mockContext({ tenantId: mockTenantId }));
      } catch (error) {
        expect(error.response.error.message).toContain('50/50 documents');
        expect(error.response.error.details.upgrade_url).toBe('/upgrade');
      }
    });

    it('should return true for enterprise users with unlimited documents (-1)', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 150, // Over normal limits
        messages_this_month: 5,
        messages_total: 20,
        limits: {
          max_documents: -1, // Unlimited
          max_messages_per_month: 50,
        },
        plan_type: 'enterprise',
        usage_reset_date: new Date(),
        last_message_at: new Date(),
      };

      mockUsageService.getCurrentUsage.mockResolvedValue(mockUsage);

      const result = await guard.canActivate(
        mockContext({ tenantId: mockTenantId }),
      );

      expect(result).toBe(true);
    });

    it('should throw ForbiddenException when tenantId is missing from user', async () => {
      await expect(
        guard.canActivate(
          mockContext({ id: 'user-123', email: 'test@example.com' }),
        ),
      ).rejects.toThrow(ForbiddenException);

      try {
        await guard.canActivate(
          mockContext({ id: 'user-123', email: 'test@example.com' }),
        );
      } catch (error) {
        expect(error.message).toBe('Tenant information required');
      }

      expect(mockUsageService.getCurrentUsage).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when user is null', async () => {
      await expect(guard.canActivate(mockContext(null))).rejects.toThrow(
        ForbiddenException,
      );

      try {
        await guard.canActivate(mockContext(null));
      } catch (error) {
        expect(error.message).toBe('Tenant information required');
      }

      expect(mockUsageService.getCurrentUsage).not.toHaveBeenCalled();
    });

    it('should throw ForbiddenException when UsageService fails', async () => {
      mockUsageService.getCurrentUsage.mockRejectedValue(
        new Error('Database error'),
      );

      await expect(
        guard.canActivate(mockContext({ tenantId: mockTenantId })),
      ).rejects.toThrow(ForbiddenException);

      try {
        await guard.canActivate(mockContext({ tenantId: mockTenantId }));
      } catch (error) {
        expect(error.message).toBe('Failed to verify document limit');
      }

      expect(mockUsageService.getCurrentUsage).toHaveBeenCalledWith(
        mockTenantId,
      );
    });

    it('should propagate existing ForbiddenException from UsageService', async () => {
      const originalError = new ForbiddenException('Custom error');
      mockUsageService.getCurrentUsage.mockRejectedValue(originalError);

      await expect(
        guard.canActivate(mockContext({ tenantId: mockTenantId })),
      ).rejects.toThrow(originalError);
    });

    it('should handle edge case where documents_count equals exactly max_documents', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 15,
        messages_this_month: 0,
        messages_total: 15,
        limits: {
          max_documents: 15,
          max_messages_per_month: 50,
        },
        plan_type: 'trial',
        usage_reset_date: new Date(),
      };

      mockUsageService.getCurrentUsage.mockResolvedValue(mockUsage);

      await expect(
        guard.canActivate(mockContext({ tenantId: mockTenantId })),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should include timestamp in error response', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 15,
        messages_this_month: 0,
        messages_total: 15,
        limits: {
          max_documents: 15,
          max_messages_per_month: 50,
        },
        plan_type: 'trial',
        usage_reset_date: new Date(),
      };

      mockUsageService.getCurrentUsage.mockResolvedValue(mockUsage);

      try {
        await guard.canActivate(mockContext({ tenantId: mockTenantId }));
      } catch (error) {
        expect(error.response.error.timestamp).toBeDefined();
        expect(new Date(error.response.error.timestamp)).toBeInstanceOf(Date);
      }
    });
  });
});
