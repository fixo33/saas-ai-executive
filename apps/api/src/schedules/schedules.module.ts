import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { UsageResetSchedule } from './usage-reset.schedule';
import { CleanupAuditLogsTask } from './tasks/cleanup-audit-logs.task';
import { UsageModule } from '../modules/usage/usage.module';
import { AuditLogService } from '../common/services/audit-log.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [ScheduleModule.forRoot(), UsageModule, PrismaModule],
  providers: [UsageResetSchedule, CleanupAuditLogsTask, AuditLogService],
  exports: [AuditLogService],
})
export class SchedulesModule {}
