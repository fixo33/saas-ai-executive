import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import {
  UsageService,
  UsageDashboard,
} from '../../modules/usage/usage.service';

/**
 * DocumentLimitGuard
 *
 * Checks if the tenant has reached their document upload limit before processing uploads.
 * This guard should be used AFTER JwtAuthGuard and TenantGuard in the guard chain.
 *
 * Usage:
 * @UseGuards(JwtAuthGuard, TenantGuard, DocumentLimitGuard)
 */
@Injectable()
export class DocumentLimitGuard implements CanActivate {
  private readonly logger = new Logger(DocumentLimitGuard.name);

  constructor(private readonly usageService: UsageService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user; // Set by JwtAuthGuard after JWT validation

    // Extract tenantId from authenticated user
    const tenantId = user?.tenantId;

    // Ensure tenantId is available (should be set by JwtStrategy)
    if (!tenantId) {
      this.logger.error(
        'DocumentLimitGuard: tenantId not found in request.user',
      );
      throw new ForbiddenException('Tenant information required');
    }

    try {
      // Get current usage and limits
      const usage = await this.usageService.getCurrentUsage(tenantId);

      // Check if limit reached
      if (usage.documents_count >= usage.limits.max_documents) {
        // Enterprise users have unlimited documents (-1), so we need to handle this case
        if (usage.limits.max_documents === -1) {
          return true; // Unlimited documents for enterprise
        }

        // Determine upgrade URL based on plan type
        const upgradeUrl =
          usage.plan_type === 'trial' ? '/contact' : '/upgrade';

        // Create plan-specific error message
        let errorMessage: string;
        if (usage.plan_type === 'trial') {
          errorMessage = `Trial limit: 15 documents. Contact us for Premium (100 documents)`;
        } else if (usage.plan_type === 'premium') {
          errorMessage = `Premium limit: 100 documents. Contact us for Enterprise (unlimited)`;
        } else {
          errorMessage = `Document limit reached. You have ${usage.documents_count}/${usage.limits.max_documents} documents. Upgrade to continue.`;
        }

        this.logger.warn(
          `Document upload blocked for tenant ${tenantId}: limit reached (${usage.documents_count}/${usage.limits.max_documents})`,
        );

        throw new ForbiddenException({
          error: {
            code: 'DOCUMENT_LIMIT_EXCEEDED',
            message: errorMessage,
            details: {
              current_count: usage.documents_count,
              max_documents: usage.limits.max_documents,
              plan_type: usage.plan_type,
              upgrade_url: upgradeUrl,
            },
            timestamp: new Date().toISOString(),
          },
        });
      }

      return true;
    } catch (error) {
      // If we already threw a ForbiddenException, re-throw it
      if (error instanceof ForbiddenException) {
        throw error;
      }

      this.logger.error(
        `Failed to check document limit for tenant ${tenantId}`,
        error instanceof Error ? error.stack : error,
      );
      throw new ForbiddenException('Failed to verify document limit');
    }
  }
}
