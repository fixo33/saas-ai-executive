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
} from '@nestjs/common'
import { TenantContextService } from '../services/tenant-context.service'
import {
  CompanyContextDto,
  CompanyContextResponseDto,
  UpdateCompanyContextFieldDto,
} from '../dto/company-context.dto'
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard'
import { TenantOwnershipGuard } from '../../../common/guards/tenant-ownership.guard'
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
   * @param contextData - The company context data to store
   * @returns Updated company context
   */
  @Post()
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
   * @param field - The field name to update
   * @param value - The new value for the field
   * @returns Updated company context
   */
  @Patch(':field')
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
   * @returns 204 No Content on success
   */
  @Delete()
  @HttpCode(204)
  async resetContext(@CurrentUser() user: any): Promise<void> {
    await this.contextService.resetContext(user.tenantId)
  }
}
