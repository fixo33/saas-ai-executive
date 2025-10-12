import { Injectable, Logger, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface ResetSummary {
  total_tenants_reset: number;
  reset_date: Date;
  details: ResetDetail[];
}

export interface ResetDetail {
  tenant_id: string;
  company_name?: string;
  previous_count: number;
  reset_timestamp: Date;
}

export interface ManualResetResult {
  tenant_id: string;
  reset_performed: boolean;
  previous_count: number;
  new_count: number;
  reset_date: Date;
  logged_at: Date;
  performed_by: string;
}

@Injectable()
export class UsageResetService {
  private readonly logger = new Logger(UsageResetService.name);

  constructor(private readonly prisma: PrismaService) {}

  async performMonthlyReset(): Promise<ResetSummary> {
    const now = new Date();

    this.logger.log('Starting monthly usage reset job...');

    // Find all premium tenants due for reset
    const tenantsToReset = await this.prisma.tenantUsage.findMany({
      where: {
        usage_reset_date: {
          lte: now,
        },
        tenant: {
          tenantLimits: {
            plan_type: 'premium', // Only premium users
          },
        },
      },
      include: {
        tenant: {
          select: {
            id: true,
            company_name: true,
          },
        },
      },
    });

    if (tenantsToReset.length === 0) {
      this.logger.log('No premium tenants require monthly reset');
      return {
        total_tenants_reset: 0,
        reset_date: now,
        details: [],
      };
    }

    const resetDetails: ResetDetail[] = [];

    // Process resets in a transaction for atomicity
    try {
      await this.prisma.$transaction(async (prisma) => {
        for (const tenantUsage of tenantsToReset) {
          const previousCount = tenantUsage.messages_this_month;
          const nextResetDate = this.calculateNextResetDate(now);

          await prisma.tenantUsage.update({
            where: { tenant_id: tenantUsage.tenant_id },
            data: {
              messages_this_month: 0,
              usage_reset_date: nextResetDate,
              last_reset_at: now,
              updated_at: now,
            },
          });

          // Log reset operation
          this.logger.log(
            `Monthly usage reset for tenant ${tenantUsage.tenant_id} (${tenantUsage.tenant.company_name}): ${previousCount} -> 0`
          );

          resetDetails.push({
            tenant_id: tenantUsage.tenant_id,
            company_name: tenantUsage.tenant.company_name,
            previous_count: previousCount,
            reset_timestamp: now,
          });
        }
      });

      this.logger.log(`Monthly reset completed: ${resetDetails.length} tenants reset`);

      return {
        total_tenants_reset: resetDetails.length,
        reset_date: now,
        details: resetDetails,
      };
    } catch (error) {
      this.logger.error('Monthly reset transaction failed', error.stack);
      throw new InternalServerErrorException('Monthly reset operation failed');
    }
  }

  async resetTenantUsage(tenantId: string, adminId: string): Promise<ManualResetResult> {
    if (!tenantId || !adminId) {
      throw new InternalServerErrorException('Tenant ID and Admin ID are required');
    }

    const tenantUsage = await this.prisma.tenantUsage.findUnique({
      where: { tenant_id: tenantId },
      include: {
        tenant: {
          select: {
            id: true,
            company_name: true,
          },
        },
      },
    });

    if (!tenantUsage) {
      throw new NotFoundException(`Tenant usage not found: ${tenantId}`);
    }

    const previousCount = tenantUsage.messages_this_month;
    const now = new Date();
    const nextResetDate = this.calculateNextResetDate(now);

    try {
      const updatedUsage = await this.prisma.tenantUsage.update({
        where: { tenant_id: tenantId },
        data: {
          messages_this_month: 0,
          usage_reset_date: nextResetDate,
          last_reset_at: now,
          updated_at: now,
        },
      });

      // Log admin action for audit trail
      this.logger.log(
        `Manual usage reset by admin ${adminId} for tenant ${tenantId} (${tenantUsage.tenant.company_name}): ${previousCount} -> 0`
      );

      return {
        tenant_id: tenantId,
        reset_performed: true,
        previous_count: previousCount,
        new_count: 0,
        reset_date: nextResetDate,
        logged_at: now,
        performed_by: adminId,
      };
    } catch (error) {
      this.logger.error(`Manual reset failed for tenant ${tenantId} by admin ${adminId}`, error.stack);
      throw new InternalServerErrorException('Manual reset operation failed');
    }
  }

  private calculateNextResetDate(currentDate: Date): Date {
    const nextMonth = new Date(currentDate);
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    nextMonth.setDate(1);
    nextMonth.setHours(0, 0, 0, 0);

    // Handle edge case where setting month might overflow
    // For example, January 31st + 1 month = March 3rd (February has 28/29 days)
    // We always want the 1st of the next month
    if (nextMonth.getMonth() !== ((currentDate.getMonth() + 1) % 12)) {
      nextMonth.setDate(1);
    }

    return nextMonth;
  }
}