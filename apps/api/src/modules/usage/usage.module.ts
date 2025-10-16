import { Module } from '@nestjs/common';
import { UsageController } from './usage.controller';
import { UsageService } from './usage.service';
import { UsageResetService } from './usage-reset.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [UsageController],
  providers: [UsageService, UsageResetService],
  exports: [UsageService, UsageResetService],
})
export class UsageModule {}
