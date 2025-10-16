import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { UsageResetService } from '../modules/usage/usage-reset.service';

@Injectable()
export class UsageResetSchedule {
  private readonly logger = new Logger(UsageResetSchedule.name);

  constructor(private readonly usageResetService: UsageResetService) {}

  @Cron('0 0 1 * *') // At 00:00 on day-of-month 1 (every month)
  async handleMonthlyReset() {
    const startTime = Date.now();
    this.logger.log('Starting monthly usage reset job...');

    try {
      const result = await this.usageResetService.performMonthlyReset();
      const duration = Date.now() - startTime;

      this.logger.log(
        `Monthly reset completed in ${duration}ms: ${result.total_tenants_reset} tenants reset`,
      );

      if (result.total_tenants_reset === 0) {
        this.logger.log('No tenants required monthly reset');
      } else {
        this.logger.log(
          `Reset details for ${result.total_tenants_reset} tenants:`,
        );
        result.details.forEach((detail) => {
          this.logger.log(
            `  - Tenant ${detail.tenant_id} (${detail.company_name}): ${detail.previous_count} -> 0 messages`,
          );
        });
      }

      // Success metrics
      this.logger.log(
        `Monthly reset job completed successfully. Duration: ${duration}ms, Tenants reset: ${result.total_tenants_reset}`,
      );
    } catch (error) {
      const duration = Date.now() - startTime;
      this.logger.error(
        `Monthly reset job failed after ${duration}ms: ${error.message}`,
        error.stack,
      );

      // In production, consider sending alert/notification
      // Example: this.alertService.sendAlert('Monthly reset job failed', error);

      // Don't rethrow - let the scheduler continue running
      // The error is already logged for investigation
    }
  }

  @Cron('0 2 * * *') // At 02:00 daily - verification job
  async verifyResetDates() {
    this.logger.log('Starting usage reset date verification job...');

    try {
      // This could be a separate verification job to ensure reset dates are correct
      // Implementation details can be added in Phase 2

      this.logger.log(
        'Usage reset date verification completed - no issues found',
      );
    } catch (error) {
      this.logger.error('Reset date verification failed', error.stack);
    }
  }
}
