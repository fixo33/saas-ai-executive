import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import {
  SubscriptionService,
  SubscriptionStatus,
} from '../subscription/subscription.service';
import {
  AdminActionResponseDto,
  UserResponseDto,
} from './dto/admin-action-response.dto';
import { AdminAuthInfo } from '../../common/guards/admin-auth.guard';
import { getNextMonthFirstDay } from '../../common/utils/date.utils';
import { UsageResetService } from '../usage/usage-reset.service';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptionService: SubscriptionService,
    private readonly usageResetService: UsageResetService,
  ) {}

  /**
   * Activate user subscription (premium access)
   */
  async activateUserSubscription(
    userId: string,
    adminAuth: AdminAuthInfo,
  ): Promise<AdminActionResponseDto> {
    // Find the user first
    const user = await this.findUserById(userId);
    if (!user) {
      throw new NotFoundException({
        error: {
          code: 'USER_NOT_FOUND',
          message: `User with ID '${userId}' not found`,
          timestamp: new Date().toISOString(),
        },
      });
    }

    try {
      // Update subscription and tenant limits/usage in a transaction
      await this.prisma.$transaction(async (prisma) => {
        // Update user subscription to active with no expiration
        await this.subscriptionService.updateUserSubscription(
          userId,
          user.tenantId,
          'active',
          null, // No expiration for active subscriptions
        );

        // Update or create TenantLimits with premium values
        await prisma.tenantLimits.upsert({
          where: { tenantId: user.tenantId },
          update: {
            planType: 'premium',
            maxDocuments: 100,
            maxMessagesPerMonth: 1000,
            trialDurationDays: 0,
          },
          create: {
            tenantId: user.tenantId,
            planType: 'premium',
            maxDocuments: 100,
            maxMessagesPerMonth: 1000,
            trialDurationDays: 0,
          },
        });

        // Update TenantUsage with reset date for monthly counter
        await prisma.tenantUsage.upsert({
          where: { tenantId: user.tenantId },
          update: {
            usageResetDate: getNextMonthFirstDay(),
          },
          create: {
            tenantId: user.tenantId,
            documentsCount: 0,
            messagesThisMonth: 0,
            messagesTotal: 0,
            usageResetDate: getNextMonthFirstDay(),
          },
        });
      });

      // Log the admin action
      this.logAdminAction('ACTIVATE_SUBSCRIPTION', userId, adminAuth, {
        previousStatus: user.subscriptionStatus,
        newStatus: 'active',
        tenantId: user.tenantId,
        newLimits: {
          planType: 'premium',
          maxDocuments: 100,
          maxMessagesPerMonth: 1000,
        },
      });

      // Get updated user data
      const updatedUser = await this.findUserById(userId);

      return {
        user: this.mapUserToResponseDto(updatedUser!),
        message: 'User subscription activated successfully with premium limits',
      };
    } catch (error) {
      this.logger.error(
        `Failed to activate user subscription: ${error.message}`,
        error,
      );
      throw new Error('Failed to activate user subscription');
    }
  }

  /**
   * Deactivate user subscription
   */
  async deactivateUserSubscription(
    userId: string,
    adminAuth: AdminAuthInfo,
  ): Promise<AdminActionResponseDto> {
    // Find the user first
    const user = await this.findUserById(userId);
    if (!user) {
      throw new NotFoundException({
        error: {
          code: 'USER_NOT_FOUND',
          message: `User with ID '${userId}' not found`,
          timestamp: new Date().toISOString(),
        },
      });
    }

    // Update subscription to inactive
    await this.subscriptionService.updateUserSubscription(
      userId,
      user.tenantId,
      'inactive',
      null, // No expiration needed for inactive
    );

    // Log the admin action
    this.logAdminAction('DEACTIVATE_SUBSCRIPTION', userId, adminAuth, {
      previousStatus: user.subscriptionStatus,
      newStatus: 'inactive',
    });

    // Get updated user data
    const updatedUser = await this.findUserById(userId);

    return {
      user: this.mapUserToResponseDto(updatedUser!),
      message: 'User subscription deactivated successfully',
    };
  }

  /**
   * Set user to trial period
   */
  async setUserTrial(
    userId: string,
    adminAuth: AdminAuthInfo,
  ): Promise<AdminActionResponseDto> {
    // Find the user first
    const user = await this.findUserById(userId);
    if (!user) {
      throw new NotFoundException({
        error: {
          code: 'USER_NOT_FOUND',
          message: `User with ID '${userId}' not found`,
          timestamp: new Date().toISOString(),
        },
      });
    }

    // Calculate trial expiration (7 days from now)
    const trialExpiration = this.subscriptionService.calculateTrialExpiration();

    // Update subscription to trial
    await this.subscriptionService.updateUserSubscription(
      userId,
      user.tenantId,
      'trial',
      trialExpiration,
    );

    // Log the admin action
    this.logAdminAction('SET_TRIAL', userId, adminAuth, {
      previousStatus: user.subscriptionStatus,
      newStatus: 'trial',
      trialExpiresAt: trialExpiration.toISOString(),
    });

    // Get updated user data
    const updatedUser = await this.findUserById(userId);

    return {
      user: this.mapUserToResponseDto(updatedUser!),
      message: 'User trial period set successfully',
    };
  }

  /**
   * Find user by ID
   */
  private async findUserById(userId: string) {
    return await this.prisma.user.findUnique({
      where: { id: userId },
    });
  }

  /**
   * Map user entity to response DTO (excluding sensitive fields)
   */
  private mapUserToResponseDto(user: any): UserResponseDto {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      tenant_id: user.tenantId,
      subscription_status: user.subscriptionStatus as SubscriptionStatus,
      subscription_expires_at: user.subscriptionExpiresAt,
      language_preference: user.languagePreference,
      created_at: user.createdAt,
      updated_at: user.updatedAt,
    };
  }

  /**
   * Reset tenant usage counters
   */
  async resetTenantUsage(
    tenantId: string,
    adminAuth: AdminAuthInfo,
  ): Promise<any> {
    const performedBy =
      adminAuth.type === 'jwt' ? adminAuth.adminId! : 'API_KEY';

    try {
      const result = await this.usageResetService.resetTenantUsage(
        tenantId,
        performedBy,
      );

      // Log the admin action
      this.logAdminAction('RESET_TENANT_USAGE', tenantId, adminAuth, {
        tenantId,
        previousCount: result.previous_count,
        resetDate: result.reset_date,
      });

      return result;
    } catch (error) {
      this.logger.error(
        `Failed to reset tenant usage: ${error.message}`,
        error,
      );
      throw new Error('Failed to reset tenant usage');
    }
  }

  /**
   * Log admin actions for audit trail
   */
  private logAdminAction(
    action: string,
    userId: string,
    adminAuth: AdminAuthInfo,
    metadata?: any,
  ): void {
    const performedBy =
      adminAuth.type === 'jwt' ? adminAuth.adminId : 'API_KEY';

    this.logger.log({
      level: 'info',
      message: 'Admin action performed',
      action,
      userId,
      performedBy,
      timestamp: new Date().toISOString(),
      metadata: metadata || {},
    });
  }
}
