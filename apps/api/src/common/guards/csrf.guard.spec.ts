import { Test, TestingModule } from '@nestjs/testing'
import { ExecutionContext, ForbiddenException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { CsrfGuard } from './csrf.guard'

describe('CsrfGuard', () => {
  let guard: CsrfGuard
  let reflector: Reflector

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CsrfGuard,
        {
          provide: Reflector,
          useValue: {
            get: jest.fn(),
          },
        },
      ],
    }).compile()

    guard = module.get<CsrfGuard>(CsrfGuard)
    reflector = module.get<Reflector>(Reflector)
  })

  const createMockExecutionContext = (
    method: string,
    headers: Record<string, string> = {},
  ): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => ({
          method,
          headers,
          url: '/api/test',
          ip: '127.0.0.1',
        }),
      }),
      getHandler: () => ({}),
    } as ExecutionContext
  }

  describe('Safe HTTP Methods', () => {
    it('should allow GET requests without CSRF checks', () => {
      const context = createMockExecutionContext('GET')
      expect(guard.canActivate(context)).toBe(true)
    })

    it('should allow HEAD requests without CSRF checks', () => {
      const context = createMockExecutionContext('HEAD')
      expect(guard.canActivate(context)).toBe(true)
    })

    it('should allow OPTIONS requests without CSRF checks', () => {
      const context = createMockExecutionContext('OPTIONS')
      expect(guard.canActivate(context)).toBe(true)
    })
  })

  describe('Bypass CSRF Metadata', () => {
    it('should allow requests with bypassCsrf metadata', () => {
      jest.spyOn(reflector, 'get').mockReturnValue(true)
      const context = createMockExecutionContext('POST')
      expect(guard.canActivate(context)).toBe(true)
    })
  })

  describe('Custom Header Validation', () => {
    it('should reject POST without custom header', () => {
      const context = createMockExecutionContext('POST', {
        origin: 'http://localhost:3000',
        authorization: 'Bearer token123',
      })

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException)
      expect(() => guard.canActivate(context)).toThrow('CSRF validation failed')
    })

    it('should allow POST with X-Requested-With header', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://localhost:3000',
        authorization: 'Bearer token123',
      })

      expect(guard.canActivate(context)).toBe(true)
    })

    it('should allow POST with X-CSRF-Token header', () => {
      const context = createMockExecutionContext('POST', {
        'x-csrf-token': 'csrf-token-value',
        origin: 'http://localhost:3000',
        authorization: 'Bearer token123',
      })

      expect(guard.canActivate(context)).toBe(true)
    })

    it('should allow PATCH with custom header', () => {
      const context = createMockExecutionContext('PATCH', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://localhost:3000',
        authorization: 'Bearer token123',
      })

      expect(guard.canActivate(context)).toBe(true)
    })

    it('should allow DELETE with custom header', () => {
      const context = createMockExecutionContext('DELETE', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://localhost:3000',
        authorization: 'Bearer token123',
      })

      expect(guard.canActivate(context)).toBe(true)
    })
  })

  describe('Origin/Referer Validation', () => {
    it('should reject requests without Origin or Referer', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        authorization: 'Bearer token123',
      })

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException)
      expect(() => guard.canActivate(context)).toThrow(
        'CSRF validation failed',
      )
    })

    it('should allow requests from localhost:3000', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://localhost:3000',
        authorization: 'Bearer token123',
      })

      expect(guard.canActivate(context)).toBe(true)
    })

    it('should allow requests from 127.0.0.1:3000', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://127.0.0.1:3000',
        authorization: 'Bearer token123',
      })

      expect(guard.canActivate(context)).toBe(true)
    })

    it('should allow requests with Referer instead of Origin', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        referer: 'http://localhost:3000/some/path',
        authorization: 'Bearer token123',
      })

      expect(guard.canActivate(context)).toBe(true)
    })

    it('should reject requests from disallowed origin', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://evil.com',
        authorization: 'Bearer token123',
      })

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException)
      expect(() => guard.canActivate(context)).toThrow(
        'CSRF validation failed',
      )
    })

    it('should reject requests from similar but different origin', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://localhost:3001', // Different port
        authorization: 'Bearer token123',
      })

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException)
    })
  })

  describe('Authorization Header Validation', () => {
    it('should reject requests without Authorization header', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://localhost:3000',
      })

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException)
      expect(() => guard.canActivate(context)).toThrow(
        'CSRF validation failed',
      )
    })

    it('should reject requests with non-Bearer token', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://localhost:3000',
        authorization: 'Basic username:password',
      })

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException)
      expect(() => guard.canActivate(context)).toThrow(
        'CSRF validation failed',
      )
    })

    it('should allow requests with Bearer token', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://localhost:3000',
        authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      })

      expect(guard.canActivate(context)).toBe(true)
    })
  })

  describe('Complete Request Validation', () => {
    it('should allow fully valid POST request', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://localhost:3000',
        authorization: 'Bearer token123',
        'content-type': 'application/json',
      })

      expect(guard.canActivate(context)).toBe(true)
    })

    it('should allow fully valid PATCH request', () => {
      const context = createMockExecutionContext('PATCH', {
        'x-csrf-token': 'csrf-token',
        referer: 'http://localhost:3000/dashboard',
        authorization: 'Bearer token123',
      })

      expect(guard.canActivate(context)).toBe(true)
    })

    it('should allow fully valid DELETE request', () => {
      const context = createMockExecutionContext('DELETE', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://127.0.0.1:3000',
        authorization: 'Bearer token123',
      })

      expect(guard.canActivate(context)).toBe(true)
    })

    it('should allow PUT request with all required headers', () => {
      const context = createMockExecutionContext('PUT', {
        'x-csrf-token': 'token',
        origin: 'http://localhost:3000',
        authorization: 'Bearer jwt-token',
      })

      expect(guard.canActivate(context)).toBe(true)
    })
  })

  describe('Edge Cases', () => {
    it('should handle lowercase header names (Express normalized)', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://localhost:3000',
        authorization: 'Bearer token123',
      })

      // Express normalizes headers to lowercase
      expect(guard.canActivate(context)).toBe(true)
    })

    it('should extract origin from full URL in Referer', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        referer: 'http://localhost:3000/dashboard/settings?tab=security',
        authorization: 'Bearer token123',
      })

      expect(guard.canActivate(context)).toBe(true)
    })

    it('should handle HTTPS origins', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'https://localhost:3000',
        authorization: 'Bearer token123',
      })

      expect(guard.canActivate(context)).toBe(true)
    })
  })

  describe('Security Scenarios', () => {
    it('should reject CSRF attack with valid JWT but wrong origin', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://attacker.com',
        authorization: 'Bearer valid-jwt-token',
      })

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException)
    })

    it('should reject request missing custom header even with valid origin', () => {
      const context = createMockExecutionContext('POST', {
        origin: 'http://localhost:3000',
        authorization: 'Bearer token123',
      })

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException)
    })

    it('should reject request with cookie-based auth instead of Bearer', () => {
      const context = createMockExecutionContext('POST', {
        'x-requested-with': 'XMLHttpRequest',
        origin: 'http://localhost:3000',
        cookie: 'session=abc123',
      })

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException)
    })
  })
})
