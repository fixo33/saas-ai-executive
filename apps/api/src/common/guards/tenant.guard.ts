import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';

/**
 * TenantGuard
 *
 * Extracts tenant_id from the authenticated user (set by JwtStrategy)
 * and attaches it to the request object for easy access by controllers/services.
 *
 * This guard should be used AFTER JwtAuthGuard in the guard chain.
 *
 * Usage:
 * @UseGuards(JwtAuthGuard, TenantGuard)
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user; // Set by JwtStrategy after JWT validation

    // Verify user exists and has tenant_id
    if (!user || !user.tenantId) {
      return false;
    }

    // Attach tenant_id to request for easy access
    request.tenantId = user.tenantId;

    return true;
  }
}
