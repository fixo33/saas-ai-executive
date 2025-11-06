import { Module } from '@nestjs/common'
import { TenantContextService } from './services/tenant-context.service'
import { TenantContextController } from './controllers/tenant-context.controller'
import { PrismaModule } from '../../prisma/prisma.module'

@Module({
  imports: [PrismaModule],
  providers: [TenantContextService],
  controllers: [TenantContextController],
  exports: [TenantContextService],
})
export class TenantModule {}
