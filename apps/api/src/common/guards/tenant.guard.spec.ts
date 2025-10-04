import { ExecutionContext } from '@nestjs/common';
import { TenantGuard } from './tenant.guard';

describe('TenantGuard', () => {
  let guard: TenantGuard;

  beforeEach(() => {
    guard = new TenantGuard();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  describe('canActivate', () => {
    it('should return true and attach tenant_id when user has tenant_id', () => {
      const mockTenantId = 'tenant-123';
      const mockRequest = {
        user: {
          id: 'user-123',
          tenantId: mockTenantId,
          email: 'test@example.com',
        },
      };

      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
      } as ExecutionContext;

      const result = guard.canActivate(mockContext);

      expect(result).toBe(true);
      expect(mockRequest.tenantId).toBe(mockTenantId);
    });

    it('should return false when user is missing', () => {
      const mockRequest = {
        // No user property
      };

      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
      } as ExecutionContext;

      const result = guard.canActivate(mockContext);

      expect(result).toBe(false);
      expect(mockRequest.tenantId).toBeUndefined();
    });

    it('should return false when user exists but tenant_id is missing', () => {
      const mockRequest = {
        user: {
          id: 'user-123',
          email: 'test@example.com',
          // Missing tenantId
        },
      };

      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
      } as ExecutionContext;

      const result = guard.canActivate(mockContext);

      expect(result).toBe(false);
      expect(mockRequest.tenantId).toBeUndefined();
    });

    it('should return false when user.tenantId is null', () => {
      const mockRequest = {
        user: {
          id: 'user-123',
          tenantId: null,
          email: 'test@example.com',
        },
      };

      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
      } as ExecutionContext;

      const result = guard.canActivate(mockContext);

      expect(result).toBe(false);
    });

    it('should return false when user.tenantId is undefined', () => {
      const mockRequest = {
        user: {
          id: 'user-123',
          tenantId: undefined,
          email: 'test@example.com',
        },
      };

      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
      } as ExecutionContext;

      const result = guard.canActivate(mockContext);

      expect(result).toBe(false);
    });

    it('should return false when user.tenantId is empty string', () => {
      const mockRequest = {
        user: {
          id: 'user-123',
          tenantId: '',
          email: 'test@example.com',
        },
      };

      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
      } as ExecutionContext;

      const result = guard.canActivate(mockContext);

      expect(result).toBe(false);
    });

    it('should correctly attach tenant_id to request when valid', () => {
      const mockTenantId = 'valid-tenant-uuid-456';
      const mockRequest: any = {
        user: {
          id: 'user-456',
          tenantId: mockTenantId,
          email: 'user@company.com',
        },
      };

      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
      } as ExecutionContext;

      guard.canActivate(mockContext);

      expect(mockRequest).toHaveProperty('tenantId', mockTenantId);
    });

    it('should handle multiple sequential calls correctly', () => {
      const tenantId1 = 'tenant-aaa';
      const tenantId2 = 'tenant-bbb';

      const request1: any = {
        user: { id: 'user-1', tenantId: tenantId1, email: 'user1@test.com' },
      };

      const request2: any = {
        user: { id: 'user-2', tenantId: tenantId2, email: 'user2@test.com' },
      };

      const context1 = {
        switchToHttp: () => ({ getRequest: () => request1 }),
      } as ExecutionContext;

      const context2 = {
        switchToHttp: () => ({ getRequest: () => request2 }),
      } as ExecutionContext;

      const result1 = guard.canActivate(context1);
      const result2 = guard.canActivate(context2);

      expect(result1).toBe(true);
      expect(result2).toBe(true);
      expect(request1.tenantId).toBe(tenantId1);
      expect(request2.tenantId).toBe(tenantId2);
    });
  });
});
