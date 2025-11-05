import {
  Injectable,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface UsageDashboard {
  tenant_id: string;
  plan_type: 'trial' | 'premium' | 'enterprise';
  documents: {
    current: number;
    limit: number;
    percentage: number;
  };
  messages: {
    current: number;
    limit: number;
    percentage: number;
  };
  subscription_status: 'trial' | 'active' | 'inactive';
  days_until_trial_expiry: number | null;
  usage_reset_date: Date | null;
}

@Injectable()
export class UsageService {
  private readonly logger = new Logger(UsageService.name);

  constructor(private prisma: PrismaService) {}

  async incrementDocumentCount(tenantId: string): Promise<void> {
    try {
      await this.prisma.tenantUsage.update({
        where: { tenantId },
        data: {
          documentsCount: { increment: 1 },
        },
      });

      this.logger.log(`Document count incremented for tenant ${tenantId}`);
    } catch (error) {
      this.logger.error(
        `Failed to increment document count for tenant ${tenantId}`,
        error,
      );
      throw new InternalServerErrorException('Failed to update usage counter');
    }
  }

  async incrementMessageCounters(
    tenantId: string,
    planType: 'trial' | 'active',
  ): Promise<void> {
    try {
      const updateData: any = {
        messagesTotal: { increment: 1 },
        lastMessageAt: new Date(),
      };

      // For premium users, also increment monthly counter
      if (planType === 'active') {
        updateData.messagesThisMonth = { increment: 1 };
      }

      await this.prisma.tenantUsage.update({
        where: { tenantId },
        data: updateData,
      });

      const countersUpdated =
        planType === 'active'
          ? 'messagesTotal and messagesThisMonth'
          : 'messagesTotal';

      this.logger.log(
        `${countersUpdated} incremented for ${planType} tenant ${tenantId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to increment message counters for tenant ${tenantId}`,
        error,
      );
      throw new InternalServerErrorException('Failed to update usage counters');
    }
  }

  async getCurrentUsage(tenantId: string): Promise<any> {
    try {
      // Fetch tenant usage and limits in parallel
      const [usage, limits] = await Promise.all([
        this.prisma.tenantUsage.findUnique({
          where: { tenantId },
        }),
        this.prisma.tenantLimits.findUnique({
          where: { tenantId },
        }),
      ]);

      if (!usage || !limits) {
        throw new Error('Usage or limits not found for tenant');
      }

      return {
        documents_count: usage.documentsCount,
        messages_this_month: usage.messagesThisMonth,
        messages_total: usage.messagesTotal,
        limits: {
          max_documents: limits.maxDocuments,
          max_messages_per_month: limits.maxMessagesPerMonth,
        },
        plan_type: limits.planType,
        usage_reset_date: usage.usageResetDate,
        last_message_at: usage.lastMessageAt || undefined,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get current usage for tenant ${tenantId}`,
        error,
      );
      throw new InternalServerErrorException('Failed to retrieve usage data');
    }
  }

  async getDashboardUsage(tenantId: string): Promise<UsageDashboard> {
    try {
      // Fetch tenant usage, limits, and subscription info in parallel
      const [usage, limits, user] = await Promise.all([
        this.prisma.tenantUsage.findUnique({
          where: { tenantId },
        }),
        this.prisma.tenantLimits.findUnique({
          where: { tenantId },
        }),
        this.prisma.user.findFirst({
          where: { tenantId },
          select: {
            subscriptionStatus: true,
            subscriptionExpiresAt: true,
          },
          orderBy: { createdAt: 'asc' }, // Get the first user of the tenant
        }),
      ]);

      if (!usage || !limits) {
        throw new Error('Usage or limits not found for tenant');
      }

      // Get current values
      const documentsCurrent = usage.documentsCount;
      const messagesCurrent = usage.messagesThisMonth;

      // Get limits
      const documentsLimit = limits.maxDocuments;
      const messagesLimit = limits.maxMessagesPerMonth;

      // Calculate percentages
      const documentsPercentage =
        documentsLimit > 0 ? documentsCurrent / documentsLimit : 0;
      const messagesPercentage =
        messagesLimit > 0 ? messagesCurrent / messagesLimit : 0;

      // Calculate days until trial expiry
      let daysUntilTrialExpiry: number | null = null;
      if (user?.subscriptionStatus === 'trial' && user?.subscriptionExpiresAt) {
        const now = new Date();
        const trialEnd = new Date(user.subscriptionExpiresAt);
        const diffTime = trialEnd.getTime() - now.getTime();
        daysUntilTrialExpiry = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (daysUntilTrialExpiry < 0) daysUntilTrialExpiry = 0;
      }

      // Map plan type
      const planType: 'trial' | 'premium' | 'enterprise' =
        limits.planType === 'trial'
          ? 'trial'
          : limits.planType === 'premium'
            ? 'premium'
            : 'enterprise';

      // Map subscription status
      const subscriptionStatus: 'trial' | 'active' | 'inactive' =
        (user?.subscriptionStatus as 'trial' | 'active' | 'inactive') ||
        'trial';

      return {
        tenant_id: tenantId,
        plan_type: planType,
        documents: {
          current: documentsCurrent,
          limit: documentsLimit,
          percentage: documentsPercentage,
        },
        messages: {
          current: messagesCurrent,
          limit: messagesLimit,
          percentage: messagesPercentage,
        },
        subscription_status: subscriptionStatus,
        days_until_trial_expiry: daysUntilTrialExpiry,
        usage_reset_date: usage.usageResetDate,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get dashboard usage for tenant ${tenantId}`,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve dashboard usage data',
      );
    }
  }
}
