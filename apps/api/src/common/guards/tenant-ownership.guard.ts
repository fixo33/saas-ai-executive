import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common'
import { Request } from 'express'

/**
 * Guard to ensure users can only access/modify their own tenant's data
 * Verifies that the user's tenant_id matches the requested tenant
 */
@Injectable()
export class TenantOwnershipGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>()

    // Extract user from request (set by JwtAuthGuard)
    const user = (request as any).user
    if (!user || !user.tenantId) {
      throw new ForbiddenException('User tenant information not found')
    }

    // For POST/PUT/PATCH/DELETE operations, check request body tenant_id
    if (
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method) &&
      request.body &&
      request.body.tenantId
    ) {
      if (user.tenantId !== request.body.tenantId) {
        throw new ForbiddenException(
          'You do not have permission to access this tenant',
        )
      }
    }

    // For routes with :tenantId parameter
    const tenantIdParam = (request as any).params?.tenantId
    if (tenantIdParam && user.tenantId !== tenantIdParam) {
      throw new ForbiddenException(
        'You do not have permission to access this tenant',
      )
    }

    // User is allowed to access their own tenant
    return true
  }
}
