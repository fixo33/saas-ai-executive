import { Injectable, ExecutionContext, Logger } from '@nestjs/common'
import { ThrottlerGuard, ThrottlerException } from '@nestjs/throttler'

/**
 * Custom Rate Limiting Guard for Company Context Updates
 *
 * Implements tenant-specific rate limiting to prevent abuse:
 * - Max 10 context updates per hour per tenant
 * - Tracks by tenantId (not IP address)
 * - Works in distributed/multi-server environments (uses shared storage)
 *
 * This guard extends NestJS's ThrottlerGuard but uses tenant ID instead of IP
 * to ensure fair rate limiting across multi-tenant applications.
 *
 * @example
 * ```typescript
 * @Controller('api/tenant/context')
 * @UseGuards(ContextRateLimitGuard)
 * export class TenantContextController {
 *   @Post()
 *   async createContext() { ... }
 * }
 * ```
 */
@Injectable()
export class ContextRateLimitGuard extends ThrottlerGuard {
  private readonly logger = new Logger(ContextRateLimitGuard.name)

  /**
   * Get tracker from request
   *
   * Override to return tenant ID instead of IP address
   * This is called internally by ThrottlerGuard to identify the requester
   */
  protected async getTracker(req: Record<string, any>): Promise<string> {
    // Return tenant ID as tracker instead of IP
    const tenantId = req.user?.tenantId || 'unknown'
    this.logger.debug(`Rate limiting tracker: tenant ${tenantId}`)
    return tenantId
  }

  /**
   * Handle rate limit error
   *
   * Override to provide custom error logging and messages
   */
  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      return await super.canActivate(context)
    } catch (error) {
      if (error instanceof ThrottlerException) {
        const request = context.switchToHttp().getRequest()
        const tenantId = request.user?.tenantId || 'unknown'

        this.logger.warn(
          `Rate limit exceeded for tenant ${tenantId}. ` +
            `Endpoint: ${request.method} ${request.url}`,
        )

        // Rethrow with custom message
        throw new ThrottlerException(
          'Too many context updates. Please try again later. Limit: 10 updates per hour.',
        )
      }
      throw error
    }
  }
}
