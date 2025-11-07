import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  UseGuards,
  HttpCode,
  BadRequestException,
  Query,
  Param,
} from '@nestjs/common'
import { Throttle } from '@nestjs/throttler'
import { TenantContextService } from '../services/tenant-context.service'
import {
  CompanyContextDto,
  CompanyContextResponseDto,
  UpdateCompanyContextFieldDto,
} from '../dto/company-context.dto'
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard'
import { TenantOwnershipGuard } from '../../../common/guards/tenant-ownership.guard'
import { CsrfGuard } from '../../../common/guards/csrf.guard'
import { ContextRateLimitGuard } from '../../../common/guards/context-rate-limit.guard'
import { CurrentUser } from '../../auth/decorators/current-user.decorator'
import { CompanyContextValidationPipe } from '../../../common/pipes/company-context-validation.pipe'

/**
 * Controller for managing company context endpoints
 * All endpoints require JWT authentication and tenant ownership validation
 */
@Controller('api/tenant/context')
@UseGuards(JwtAuthGuard, TenantOwnershipGuard)
export class TenantContextController {
  constructor(private readonly contextService: TenantContextService) {}

  /**
   * GET /api/tenant/context
   * Retrieve company context for the authenticated user's tenant
   * @returns Company context object
   */
  @Get()
  async getContext(
    @CurrentUser() user: any,
  ): Promise<CompanyContextResponseDto> {
    return this.contextService.getContext(user.tenantId)
  }

  /**
   * POST /api/tenant/context
   * Create or update company context for the authenticated user's tenant
   * Rate limited: 10 updates per hour per tenant
   * @param contextData - The company context data to store
   * @returns Updated company context
   */
  @Post()
  @UseGuards(CsrfGuard, ContextRateLimitGuard)
  @Throttle({ 'context-update': { ttl: 3600000, limit: 10 } })
  async createOrUpdateContext(
    @Body(CompanyContextValidationPipe)
    contextData: CompanyContextDto,
    @CurrentUser() user: any,
  ): Promise<CompanyContextResponseDto> {
    return this.contextService.updateContext(user.tenantId, contextData)
  }

  /**
   * PATCH /api/tenant/context/:field
   * Update a single field in company context atomically
   * Rate limited: 10 updates per hour per tenant
   * @param field - The field name to update
   * @param value - The new value for the field
   * @returns Updated company context
   */
  @Patch(':field')
  @UseGuards(CsrfGuard, ContextRateLimitGuard)
  @Throttle({ 'context-update': { ttl: 3600000, limit: 10 } })
  async updateContextField(
    @CurrentUser() user: any,
    @Body() updateDto: UpdateCompanyContextFieldDto,
  ): Promise<CompanyContextResponseDto> {
    if (!updateDto.field || updateDto.value === undefined) {
      throw new BadRequestException(
        'Request body must contain "field" and "value" properties',
      )
    }

    return this.contextService.updateContextField(
      user.tenantId,
      updateDto.field,
      updateDto.value,
    )
  }

  /**
   * DELETE /api/tenant/context
   * Reset company context to empty object
   * Rate limited: 10 updates per hour per tenant
   * @returns 204 No Content on success
   */
  @Delete()
  @HttpCode(204)
  @UseGuards(CsrfGuard, ContextRateLimitGuard)
  @Throttle({ 'context-update': { ttl: 3600000, limit: 10 } })
  async resetContext(@CurrentUser() user: any): Promise<void> {
    await this.contextService.resetContext(user.tenantId)
  }

  /**
   * GET /api/tenant/context/history
   * Retrieve context change history for the authenticated user's tenant
   * @param limit - Maximum number of versions to return (default: 5)
   * @param offset - Pagination offset (default: 0)
   * @returns Paginated list of context versions with changes
   */
  @Get('history')
  async getContextHistory(
    @CurrentUser() user: any,
    @Query('limit') limit = 5,
    @Query('offset') offset = 0,
  ): Promise<any> {
    return this.contextService.getContextHistory(user.tenantId, Number(limit), Number(offset))
  }

  /**
   * POST /api/tenant/context/revert/:version
   * Revert company context to a previous version
   * Rate limited: 10 updates per hour per tenant
   * @param version - Version number to revert to
   * @returns Updated company context
   */
  @Post('revert/:version')
  @UseGuards(CsrfGuard, ContextRateLimitGuard)
  @Throttle({ 'context-update': { ttl: 3600000, limit: 10 } })
  async revertContext(
    @CurrentUser() user: any,
    @Param('version') version: string,
  ): Promise<CompanyContextResponseDto> {
    const versionNumber = Number(version)
    if (isNaN(versionNumber) || versionNumber < 1) {
      throw new BadRequestException('Invalid version number')
    }
    return this.contextService.revertContext(user.tenantId, versionNumber)
  }
}
