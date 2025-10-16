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
 * MessageLimitGuard
 *
 * Checks if the tenant has reached their message limit before processing chat messages.
 * This guard should be used AFTER JwtAuthGuard and SubscriptionGuard in the guard chain.
 *
 * Usage:
 * @UseGuards(JwtAuthGuard, SubscriptionGuard, MessageLimitGuard)
 */
@Injectable()
export class MessageLimitGuard implements CanActivate {
  private readonly logger = new Logger(MessageLimitGuard.name);

  constructor(private readonly usageService: UsageService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user; // Set by JwtAuthGuard after JWT validation

    // Extract tenantId from authenticated user
    const tenantId = user?.tenantId;

    // Ensure tenantId is available (should be set by JwtStrategy)
    if (!tenantId) {
      this.logger.error(
        'MessageLimitGuard: tenantId not found in request.user',
      );
      throw new ForbiddenException('Tenant information required');
    }

    try {
      // Get current usage and limits
      const usage = await this.usageService.getCurrentUsage(tenantId);

      // Check limit based on plan type
      let isLimitExceeded = false;
      let errorMessage = '';
      let upgradeUrl = '';

      if (usage.plan_type === 'trial') {
        // Trial users: check total messages (never resets)
        isLimitExceeded =
          usage.messages_total >= usage.limits.max_messages_per_month;
        if (isLimitExceeded) {
          errorMessage = `Message limit reached. Trial: ${usage.messages_total}/50 messages used. Contact us for Premium (1,000/month).`;
          upgradeUrl = '/contact';
        }
      } else if (usage.plan_type === 'premium') {
        // Premium users: check monthly messages (resets monthly)
        isLimitExceeded =
          usage.messages_this_month >= usage.limits.max_messages_per_month;
        if (isLimitExceeded) {
          const resetDate = usage.usage_reset_date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          });
          errorMessage = `Monthly limit reached: ${usage.messages_this_month}/1,000 messages. Resets on ${resetDate}.`;
          upgradeUrl = '/upgrade';
        }
      }
      // Enterprise users have unlimited messages (-1), so no limits apply

      if (isLimitExceeded) {
        this.logger.warn(
          `Chat message blocked for tenant ${tenantId}: message limit reached (${usage.plan_type})`,
        );

        throw new ForbiddenException({
          error: {
            code: 'MESSAGE_LIMIT_EXCEEDED',
            message: errorMessage,
            details: {
              current_count:
                usage.plan_type === 'trial'
                  ? usage.messages_total
                  : usage.messages_this_month,
              max_messages: usage.plan_type === 'trial' ? 50 : 1000,
              plan_type: usage.plan_type,
              reset_date:
                usage.plan_type === 'premium' ? usage.usage_reset_date : null,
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
        `Failed to check message limit for tenant ${tenantId}`,
        error instanceof Error ? error.stack : error,
      );
      throw new ForbiddenException('Failed to verify message limit');
    }
  }
}
