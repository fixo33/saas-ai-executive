import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { PrismaService } from '../../prisma/prisma.service';

interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    tenantId: string;
    email: string;
    role: string;
  };
}

@Injectable()
export class TrialExpirationMiddleware implements NestMiddleware {
  private readonly logger = new Logger(TrialExpirationMiddleware.name);

  constructor(private readonly prisma: PrismaService) {}

  async use(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      // Skip if user is not authenticated
      if (!req.user || !req.user.userId) {
        return next();
      }

      // Fetch user subscription data with minimal fields needed
      const user = await this.prisma.user.findUnique({
        where: { id: req.user.userId },
        select: {
          id: true,
          email: true,
          subscriptionStatus: true,
          subscriptionExpiresAt: true,
        },
      });

      if (!user) {
        return next();
      }

      // Skip non-trial users for performance (active and inactive users don't need expiration checks)
      if (user.subscriptionStatus !== 'trial') {
        return next();
      }

      // Check if trial has expired
      const isTrialExpired =
        user.subscriptionExpiresAt && user.subscriptionExpiresAt < new Date();

      if (isTrialExpired) {
        // Update subscription status to inactive
        await this.prisma.user.update({
          where: { id: user.id },
          data: {
            subscriptionStatus: 'inactive',
            updatedAt: new Date(),
          },
        });

        // Log deactivation event
        this.logger.warn(
          `Trial expired and user deactivated: ${user.email} (ID: ${user.id}) - Expiration: ${user.subscriptionExpiresAt?.toISOString() || 'unknown'}`,
        );
      }

      next();
    } catch (error) {
      // Log error but don't block request (fail-open behavior)
      this.logger.error('Trial expiration check failed', error);
      next();
    }
  }
}
