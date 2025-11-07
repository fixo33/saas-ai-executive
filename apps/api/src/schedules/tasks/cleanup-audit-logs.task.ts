import { Injectable, Logger } from '@nestjs/common'
import { Cron, CronExpression } from '@nestjs/schedule'
import { AuditLogService } from '../../common/services/audit-log.service'

/**
 * Cleanup Audit Logs Task
 *
 * Scheduled task to delete audit logs older than retention period (90 days)
 * Runs daily at 2:00 AM
 */
@Injectable()
export class CleanupAuditLogsTask {
  private readonly logger = new Logger(CleanupAuditLogsTask.name)

  constructor(private readonly auditLogService: AuditLogService) {}

  /**
   * Cleanup old audit logs
   * Runs daily at 2:00 AM
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async handleCleanup() {
    this.logger.log('Starting audit logs cleanup task...')

    try {
      const deletedCount = await this.auditLogService.cleanupOldLogs(90)

      this.logger.log(
        `Audit logs cleanup completed. Deleted ${deletedCount} logs older than 90 days.`,
      )
    } catch (error) {
      this.logger.error(
        `Audit logs cleanup failed: ${error.message}`,
        error.stack,
      )
    }
  }
}
