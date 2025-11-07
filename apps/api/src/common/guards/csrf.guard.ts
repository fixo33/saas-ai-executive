import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { Request } from 'express'

/**
 * CSRF Protection Guard
 *
 * This guard implements CSRF protection for state-changing operations.
 * For JWT-based authentication, CSRF protection is achieved through:
 *
 * 1. Custom Headers: Require X-Requested-With or X-CSRF-Token header
 *    - Browsers don't allow custom headers in cross-origin requests without CORS
 *    - Our CORS is configured to only allow specific origins
 *
 * 2. Origin/Referer Validation: Verify request comes from allowed origin
 *    - Compare Origin or Referer header against allowed list
 *
 * 3. JWT in Authorization Header: Not vulnerable to CSRF
 *    - JWT tokens in Authorization header are immune to CSRF
 *    - Unlike cookies, JavaScript must explicitly add them to requests
 *
 * This approach is appropriate for:
 * - Single-Page Applications (SPA)
 * - JWT-based authentication
 * - RESTful APIs with proper CORS configuration
 *
 * Apply to endpoints with @UseGuards(CsrfGuard)
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  private readonly logger = new Logger(CsrfGuard.name)

  // Allowed origins from environment or defaults
  private readonly allowedOrigins = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'https://localhost:3000',
    process.env.FRONTEND_URL || 'http://localhost:3000',
  ]

  // Custom headers that indicate a legitimate request
  private readonly csrfHeaders = ['x-requested-with', 'x-csrf-token']

  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>()

    // Skip CSRF check for safe methods (GET, HEAD, OPTIONS)
    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      return true
    }

    // Check for CSRF bypass metadata (for testing or specific endpoints)
    const bypassCsrf = this.reflector.get<boolean>(
      'bypassCsrf',
      context.getHandler(),
    )
    if (bypassCsrf) {
      return true
    }

    // Strategy 1: Verify custom header is present
    const hasCustomHeader = this.csrfHeaders.some(
      (header) => request.headers[header],
    )

    if (!hasCustomHeader) {
      this.logger.warn(
        `CSRF check failed: Missing custom header. Method: ${request.method}, URL: ${request.url}, IP: ${request.ip}`,
      )
      throw new ForbiddenException({
        statusCode: 403,
        message: 'CSRF validation failed',
        error: 'Missing required security headers',
      })
    }

    // Strategy 2: Validate Origin or Referer header
    const origin = request.headers.origin || request.headers.referer
    if (!origin) {
      this.logger.warn(
        `CSRF check failed: Missing Origin/Referer. Method: ${request.method}, URL: ${request.url}, IP: ${request.ip}`,
      )
      throw new ForbiddenException({
        statusCode: 403,
        message: 'CSRF validation failed',
        error: 'Missing Origin or Referer header',
      })
    }

    // Extract origin from referer if needed
    const requestOrigin = this.extractOrigin(origin)

    // Check if origin is in allowed list
    const isAllowedOrigin = this.allowedOrigins.some((allowed) =>
      requestOrigin.startsWith(allowed),
    )

    if (!isAllowedOrigin) {
      this.logger.warn(
        `CSRF check failed: Disallowed origin. Origin: ${requestOrigin}, Method: ${request.method}, URL: ${request.url}, IP: ${request.ip}`,
      )
      throw new ForbiddenException({
        statusCode: 403,
        message: 'CSRF validation failed',
        error: 'Request origin not allowed',
      })
    }

    // Strategy 3: Verify JWT is in Authorization header (not cookie)
    // This is already handled by JwtAuthGuard, but we can double-check
    const authHeader = request.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      this.logger.warn(
        `CSRF check failed: Missing or invalid Authorization header. Method: ${request.method}, URL: ${request.url}, IP: ${request.ip}`,
      )
      throw new ForbiddenException({
        statusCode: 403,
        message: 'CSRF validation failed',
        error: 'Invalid authentication method',
      })
    }

    // All checks passed
    return true
  }

  /**
   * Extract origin from URL string
   * Handles both full URLs (from Referer) and origins
   */
  private extractOrigin(url: string): string {
    try {
      const parsed = new URL(url)
      return `${parsed.protocol}//${parsed.host}`
    } catch {
      // If parsing fails, return as-is (might be just the origin)
      return url
    }
  }
}

/**
 * Decorator to bypass CSRF check for specific endpoints
 * Use with caution - only for webhooks or public endpoints
 */
export const BypassCsrf = () => (target: any, key?: any, descriptor?: any) => {
  if (descriptor) {
    Reflect.defineMetadata('bypassCsrf', true, descriptor.value)
    return descriptor
  }
  Reflect.defineMetadata('bypassCsrf', true, target)
  return target
}
