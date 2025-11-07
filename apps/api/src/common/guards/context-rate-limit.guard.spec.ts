import { Test, TestingModule } from '@nestjs/testing'
import { ExecutionContext } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { ContextRateLimitGuard } from './context-rate-limit.guard'
import { ThrottlerException } from '@nestjs/throttler'

describe('ContextRateLimitGuard', () => {
  let guard: ContextRateLimitGuard
  let reflector: Reflector

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContextRateLimitGuard,
        {
          provide: Reflector,
          useValue: {
            getAllAndOverride: jest.fn(),
          },
        },
      ],
    }).compile()

    guard = module.get<ContextRateLimitGuard>(ContextRateLimitGuard)
    reflector = module.get<Reflector>(Reflector)
  })

  const createMockExecutionContext = (
    user: any = { tenantId: 'tenant-123' },
  ): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          user,
          method: 'POST',
          url: '/api/tenant/context',
          ip: '127.0.0.1',
        }),
        getResponse: () => ({
          header: jest.fn(),
        }),
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as ExecutionContext
  }

  describe('getTracker', () => {
    it('should return tenantId as tracker', async () => {
      const mockRequest = {
        user: { tenantId: 'tenant-abc123', id: 'user-1' },
      }

      const tracker = await guard['getTracker'](mockRequest)
      expect(tracker).toBe('tenant-abc123')
    })

    it('should return "unknown" if user has no tenantId', async () => {
      const mockRequest = {
        user: { id: 'user-1' },
      }

      const tracker = await guard['getTracker'](mockRequest)
      expect(tracker).toBe('unknown')
    })

    it('should return "unknown" if user is missing', async () => {
      const mockRequest = {}

      const tracker = await guard['getTracker'](mockRequest)
      expect(tracker).toBe('unknown')
    })

    it('should use different tracker for different tenants', async () => {
      const mockRequest1 = {
        user: { tenantId: 'tenant-A', id: 'user-1' },
      }
      const mockRequest2 = {
        user: { tenantId: 'tenant-B', id: 'user-2' },
      }

      const tracker1 = await guard['getTracker'](mockRequest1)
      const tracker2 = await guard['getTracker'](mockRequest2)

      expect(tracker1).toBe('tenant-A')
      expect(tracker2).toBe('tenant-B')
      expect(tracker1).not.toBe(tracker2)
    })

    it('should use same tracker for different users in same tenant', async () => {
      const mockRequest1 = {
        user: { tenantId: 'tenant-123', id: 'user-1' },
      }
      const mockRequest2 = {
        user: { tenantId: 'tenant-123', id: 'user-2' },
      }

      const tracker1 = await guard['getTracker'](mockRequest1)
      const tracker2 = await guard['getTracker'](mockRequest2)

      expect(tracker1).toBe('tenant-123')
      expect(tracker2).toBe('tenant-123')
      expect(tracker1).toBe(tracker2)
    })
  })

  describe('canActivate', () => {
    it('should return true for successful activation', async () => {
      // Mock super.canActivate to return true
      jest.spyOn(Object.getPrototypeOf(ContextRateLimitGuard).prototype, 'canActivate').mockResolvedValue(true)

      const context = createMockExecutionContext()
      const result = await guard.canActivate(context)

      expect(result).toBe(true)
    })

    it('should throw ThrottlerException with custom message when rate limit exceeded', async () => {
      // Mock super.canActivate to throw ThrottlerException
      jest
        .spyOn(Object.getPrototypeOf(ContextRateLimitGuard).prototype, 'canActivate')
        .mockRejectedValue(new ThrottlerException())

      const context = createMockExecutionContext()

      await expect(guard.canActivate(context)).rejects.toThrow(ThrottlerException)
      await expect(guard.canActivate(context)).rejects.toThrow(
        'Too many context updates. Please try again later. Limit: 10 updates per hour.',
      )
    })

    it('should log warning when rate limit exceeded', async () => {
      const loggerSpy = jest.spyOn(guard['logger'], 'warn')

      // Mock super.canActivate to throw ThrottlerException
      jest
        .spyOn(Object.getPrototypeOf(ContextRateLimitGuard).prototype, 'canActivate')
        .mockRejectedValue(new ThrottlerException())

      const context = createMockExecutionContext({ tenantId: 'tenant-123' })

      try {
        await guard.canActivate(context)
      } catch (error) {
        // Expected to throw
      }

      expect(loggerSpy).toHaveBeenCalledWith(
        expect.stringContaining('Rate limit exceeded for tenant tenant-123'),
      )
      expect(loggerSpy).toHaveBeenCalledWith(
        expect.stringContaining('POST /api/tenant/context'),
      )
    })

    it('should rethrow other errors without custom handling', async () => {
      const customError = new Error('Some other error')

      // Mock super.canActivate to throw a different error
      jest
        .spyOn(Object.getPrototypeOf(ContextRateLimitGuard).prototype, 'canActivate')
        .mockRejectedValue(customError)

      const context = createMockExecutionContext()

      await expect(guard.canActivate(context)).rejects.toThrow('Some other error')
      await expect(guard.canActivate(context)).rejects.toThrow(customError)
    })
  })

  describe('Integration Scenarios', () => {
    it('should handle request with valid tenant', async () => {
      // Mock super.canActivate to return true
      jest.spyOn(Object.getPrototypeOf(ContextRateLimitGuard).prototype, 'canActivate').mockResolvedValue(true)

      const context = createMockExecutionContext({
        tenantId: 'tenant-valid-123',
        id: 'user-456',
        email: 'user@example.com',
      })

      const result = await guard.canActivate(context)
      expect(result).toBe(true)
    })

    it('should handle request without user (should fail at auth level)', async () => {
      // Mock super.canActivate to return true (hypothetically)
      jest.spyOn(Object.getPrototypeOf(ContextRateLimitGuard).prototype, 'canActivate').mockResolvedValue(true)

      const context = createMockExecutionContext(undefined)

      // In real scenario, JwtAuthGuard would block this
      // But rate limit guard should handle gracefully
      const result = await guard.canActivate(context)
      expect(result).toBe(true)
    })
  })
})
