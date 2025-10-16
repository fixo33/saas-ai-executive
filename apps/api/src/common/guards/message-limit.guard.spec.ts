import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { MessageLimitGuard } from './message-limit.guard';
import {
  UsageService,
  UsageDashboard,
} from '../../modules/usage/usage.service';

describe('MessageLimitGuard', () => {
  let guard: MessageLimitGuard;
  let mockUsageService: jest.Mocked<UsageService>;

  beforeEach(() => {
    mockUsageService = {
      getCurrentUsage: jest.fn(),
    } as any;

    guard = new MessageLimitGuard(mockUsageService);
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

    it('should return true when trial user has messages_total < 50', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 5,
        messages_this_month: 10,
        messages_total: 25,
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

    it('should return true when premium user has messages_this_month < 1000', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 10,
        messages_this_month: 500,
        messages_total: 1000,
        limits: {
          max_documents: 100,
          max_messages_per_month: 1000,
        },
        plan_type: 'premium',
        usage_reset_date: new Date('2025-11-01'),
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

    it('should throw ForbiddenException when trial user reaches 50 messages', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 5,
        messages_this_month: 10,
        messages_total: 50,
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
            code: 'MESSAGE_LIMIT_EXCEEDED',
            message:
              'Message limit reached. Trial: 50/50 messages used. Contact us for Premium (1,000/month).',
            details: {
              current_count: 50,
              max_messages: 50,
              plan_type: 'trial',
              reset_date: null,
              upgrade_url: '/contact',
            },
          },
        });
        expect(error.response.error.timestamp).toBeDefined();
      }
    });

    it('should throw ForbiddenException when premium user reaches 1000 messages', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 10,
        messages_this_month: 1000,
        messages_total: 2000,
        limits: {
          max_documents: 100,
          max_messages_per_month: 1000,
        },
        plan_type: 'premium',
        usage_reset_date: new Date('2025-11-01'),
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
        expect(error.response.error.code).toBe('MESSAGE_LIMIT_EXCEEDED');
        expect(error.response.error.message).toMatch(
          /Monthly limit reached: 1000\/1,000 messages\. Resets on (Nov 1|Oct 31), 2025\./,
        );
        expect(error.response.error.details.current_count).toBe(1000);
        expect(error.response.error.details.max_messages).toBe(1000);
        expect(error.response.error.details.plan_type).toBe('premium');
        expect(error.response.error.details.reset_date).toEqual(
          new Date('2025-11-01'),
        );
        expect(error.response.error.details.upgrade_url).toBe('/upgrade');
      }
    });

    it('should return true for enterprise users with unlimited messages', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 100,
        messages_this_month: 5000, // Over normal limits
        messages_total: 10000, // Over normal limits
        limits: {
          max_documents: -1, // Unlimited
          max_messages_per_month: -1, // Unlimited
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

    it('should throw ForbiddenException with trial error when trial user exceeds limit', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 5,
        messages_this_month: 10,
        messages_total: 60, // Exceeds trial limit
        limits: {
          max_documents: 15,
          max_messages_per_month: 50,
        },
        plan_type: 'trial',
        usage_reset_date: new Date(),
        last_message_at: new Date(),
      };

      mockUsageService.getCurrentUsage.mockResolvedValue(mockUsage);

      try {
        await guard.canActivate(mockContext({ tenantId: mockTenantId }));
      } catch (error) {
        expect(error.response.error.message).toContain('60/50 messages used');
        expect(error.response.error.details.upgrade_url).toBe('/contact');
      }
    });

    it('should throw ForbiddenException with premium error when premium user exceeds limit', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 10,
        messages_this_month: 1500, // Exceeds premium limit
        messages_total: 3000,
        limits: {
          max_documents: 100,
          max_messages_per_month: 1000,
        },
        plan_type: 'premium',
        usage_reset_date: new Date('2025-11-01'),
        last_message_at: new Date(),
      };

      mockUsageService.getCurrentUsage.mockResolvedValue(mockUsage);

      try {
        await guard.canActivate(mockContext({ tenantId: mockTenantId }));
      } catch (error) {
        expect(error.response.error.message).toContain('1500/1,000 messages');
        expect(error.response.error.details.upgrade_url).toBe('/upgrade');
        expect(error.response.error.details.reset_date).toEqual(
          new Date('2025-11-01'),
        );
      }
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
        expect(error.message).toBe('Failed to verify message limit');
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

    it('should handle edge case where messages_total equals exactly trial limit', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 5,
        messages_this_month: 0,
        messages_total: 50, // Exactly at trial limit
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

    it('should handle edge case where messages_this_month equals exactly premium limit', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 10,
        messages_this_month: 1000, // Exactly at premium limit
        messages_total: 2000,
        limits: {
          max_documents: 100,
          max_messages_per_month: 1000,
        },
        plan_type: 'premium',
        usage_reset_date: new Date('2025-11-01'),
      };

      mockUsageService.getCurrentUsage.mockResolvedValue(mockUsage);

      await expect(
        guard.canActivate(mockContext({ tenantId: mockTenantId })),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should include timestamp in error response', async () => {
      const mockUsage: UsageDashboard = {
        documents_count: 5,
        messages_this_month: 0,
        messages_total: 50,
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

    it('should format reset date correctly for premium users', async () => {
      const resetDate = new Date('2025-12-15');
      const mockUsage: UsageDashboard = {
        documents_count: 10,
        messages_this_month: 1000,
        messages_total: 2000,
        limits: {
          max_documents: 100,
          max_messages_per_month: 1000,
        },
        plan_type: 'premium',
        usage_reset_date: resetDate,
        last_message_at: new Date(),
      };

      mockUsageService.getCurrentUsage.mockResolvedValue(mockUsage);

      try {
        await guard.canActivate(mockContext({ tenantId: mockTenantId }));
      } catch (error) {
        expect(error.response.error.message).toMatch(
          /Resets on (Dec 15|Dec 14), 2025/,
        );
      }
    });
  });
});
