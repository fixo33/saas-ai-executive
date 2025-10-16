import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { SubscriptionService } from '../../modules/subscription/subscription.service';

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(private readonly subscriptionService: SubscriptionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // If no user, deny access (should be handled by JwtAuthGuard first)
    if (!user || !user.userId || !user.tenantId) {
      throw new ForbiddenException('Authentication required');
    }

    // Check if user has active subscription
    const isActive = await this.subscriptionService.isUserSubscriptionActive(
      user.userId,
      user.tenantId,
    );

    if (!isActive) {
      throw new ForbiddenException(
        'Your subscription has expired. Please upgrade your plan to continue using the service.',
      );
    }

    return true;
  }
}
