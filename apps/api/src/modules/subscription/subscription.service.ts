import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';

export type SubscriptionStatus = 'trial' | 'active' | 'inactive';

export interface SubscriptionInfo {
  status: SubscriptionStatus;
  expiresAt: Date | null;
  isExpired: boolean;
  daysRemaining: number | null;
}

@Injectable()
export class SubscriptionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Get trial duration in days from configuration
   */
  getTrialDurationDays(): number {
    return this.configService.get<number>('TRIAL_DURATION_DAYS') || 7;
  }

  /**
   * Calculate trial expiration date from a start date
   */
  calculateTrialExpiration(startDate: Date = new Date()): Date {
    const trialDuration = this.getTrialDurationDays();
    const expirationDate = new Date(startDate);
    expirationDate.setDate(expirationDate.getDate() + trialDuration);
    return expirationDate;
  }

  /**
   * Get subscription information for a user
   */
  async getUserSubscription(
    userId: string,
    tenantId: string,
  ): Promise<SubscriptionInfo | null> {
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        tenantId: tenantId,
      },
      select: {
        subscriptionStatus: true,
        subscriptionExpiresAt: true,
      },
    });

    if (!user) {
      return null;
    }

    return this.analyzeSubscriptionStatus(
      user.subscriptionStatus,
      user.subscriptionExpiresAt,
    );
  }

  /**
   * Analyze subscription status and determine if it's expired
   */
  analyzeSubscriptionStatus(
    status: string,
    expiresAt: Date | null,
  ): SubscriptionInfo {
    const now = new Date();
    const subscriptionStatus = status as SubscriptionStatus;

    // Active subscriptions don't expire
    if (subscriptionStatus === 'active') {
      return {
        status: subscriptionStatus,
        expiresAt: null,
        isExpired: false,
        daysRemaining: null,
      };
    }

    // Inactive subscriptions are always expired
    if (subscriptionStatus === 'inactive') {
      return {
        status: subscriptionStatus,
        expiresAt,
        isExpired: true,
        daysRemaining: 0,
      };
    }

    // Trial subscriptions may expire
    if (subscriptionStatus === 'trial' && expiresAt) {
      const isExpired = expiresAt < now;
      const daysRemaining = isExpired
        ? 0
        : Math.ceil(
            (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
          );

      return {
        status: subscriptionStatus,
        expiresAt,
        isExpired,
        daysRemaining,
      };
    }

    // Fallback for trial without expiration date
    return {
      status: subscriptionStatus,
      expiresAt,
      isExpired: false,
      daysRemaining: null,
    };
  }

  /**
   * Check if a user has an active subscription (not expired)
   */
  async isUserSubscriptionActive(
    userId: string,
    tenantId: string,
  ): Promise<boolean> {
    const subscription = await this.getUserSubscription(userId, tenantId);
    if (!subscription) {
      return false;
    }

    return !subscription.isExpired;
  }

  /**
   * Set up trial subscription for a new user
   */
  setupTrialSubscription(): {
    subscriptionStatus: SubscriptionStatus;
    subscriptionExpiresAt: Date;
  } {
    const trialExpiration = this.calculateTrialExpiration();

    return {
      subscriptionStatus: 'trial',
      subscriptionExpiresAt: trialExpiration,
    };
  }

  /**
   * Update subscription status for a user
   */
  async updateUserSubscription(
    userId: string,
    tenantId: string,
    status: SubscriptionStatus,
    expiresAt: Date | null = null,
  ): Promise<void> {
    await this.prisma.user.updateMany({
      where: {
        id: userId,
        tenantId: tenantId,
      },
      data: {
        subscriptionStatus: status,
        subscriptionExpiresAt: expiresAt,
      },
    });
  }
}
