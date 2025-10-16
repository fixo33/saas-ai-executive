import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { UsageResetSchedule } from './usage-reset.schedule';
import { UsageModule } from '../modules/usage/usage.module';

@Module({
  imports: [ScheduleModule.forRoot(), UsageModule],
  providers: [UsageResetSchedule],
})
export class SchedulesModule {}
