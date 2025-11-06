import { Module } from '@nestjs/common'
import { TenantContextService } from './services/tenant-context.service'
import { TenantContextController } from './controllers/tenant-context.controller'
import { PrismaModule } from '../../prisma/prisma.module'
import { CacheService } from '../../common/services/cache.service'
import { CacheMetricsService } from '../../common/services/cache-metrics.service'

@Module({
  imports: [PrismaModule],
  providers: [TenantContextService, CacheService, CacheMetricsService],
  controllers: [TenantContextController],
  exports: [TenantContextService, CacheService, CacheMetricsService],
})
export class TenantModule {}
