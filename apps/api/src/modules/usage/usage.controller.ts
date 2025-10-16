import {
  Controller,
  Get,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { UsageService } from './usage.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

@Controller('usage')
@UseGuards(JwtAuthGuard)
export class UsageController {
  constructor(private readonly usageService: UsageService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  async getCurrentUsage(@CurrentTenant() tenantId: string) {
    return this.usageService.getCurrentUsage(tenantId);
  }

  @Get('dashboard')
  @HttpCode(HttpStatus.OK)
  async getDashboardUsage(@CurrentTenant() tenantId: string) {
    return this.usageService.getDashboardUsage(tenantId);
  }
}
