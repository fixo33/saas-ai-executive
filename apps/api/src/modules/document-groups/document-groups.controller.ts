import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { DocumentGroupsService } from './document-groups.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { CreateDocumentGroupDto } from './dto/create-document-group.dto';
import { UpdateDocumentGroupDto } from './dto/update-document-group.dto';
import { AssignGroupsDto } from './dto/assign-groups.dto';

@Controller('document-groups')
@UseGuards(JwtAuthGuard)
export class DocumentGroupsController {
  private readonly logger = new Logger(DocumentGroupsController.name);

  constructor(private readonly documentGroupsService: DocumentGroupsService) {}

  /**
   * POST /document-groups
   * Create a new document group
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createDocumentGroup(
    @Body() createDocumentGroupDto: CreateDocumentGroupDto,
    @CurrentTenant() tenantId: string,
  ) {
    this.logger.log(
      `Creating document group "${createDocumentGroupDto.name}" for tenant ${tenantId}`,
    );

    const group = await this.documentGroupsService.create(
      createDocumentGroupDto,
      tenantId,
    );

    return {
      group: {
        id: group.id,
        tenant_id: group.tenantId,
        name: group.name,
        description: group.description,
        color: group.color,
        icon: group.icon,
        created_at: group.createdAt,
        updated_at: group.updatedAt,
      },
    };
  }

  /**
   * GET /document-groups
   * List all document groups for the tenant with document counts
   */
  @Get()
  @HttpCode(HttpStatus.OK)
  async getDocumentGroups(@CurrentTenant() tenantId: string) {
    this.logger.log(`Fetching document groups for tenant ${tenantId}`);

    const groups = await this.documentGroupsService.findAll(tenantId);

    return {
      groups,
    };
  }

  /**
   * PUT /document-groups/:groupId
   * Update a document group
   */
  @Put(':groupId')
  @HttpCode(HttpStatus.OK)
  async updateDocumentGroup(
    @Param('groupId') groupId: string,
    @Body() updateDocumentGroupDto: UpdateDocumentGroupDto,
    @CurrentTenant() tenantId: string,
  ) {
    this.logger.log(
      `Updating document group ${groupId} for tenant ${tenantId}`,
    );

    const group = await this.documentGroupsService.update(
      groupId,
      updateDocumentGroupDto,
      tenantId,
    );

    return {
      group: {
        id: group.id,
        tenant_id: group.tenantId,
        name: group.name,
        description: group.description,
        color: group.color,
        icon: group.icon,
        created_at: group.createdAt,
        updated_at: group.updatedAt,
      },
    };
  }

  /**
   * DELETE /document-groups/:groupId
   * Delete a document group (CASCADE deletes memberships)
   */
  @Delete(':groupId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteDocumentGroup(
    @Param('groupId') groupId: string,
    @CurrentTenant() tenantId: string,
  ) {
    this.logger.log(
      `Deleting document group ${groupId} for tenant ${tenantId}`,
    );

    await this.documentGroupsService.remove(groupId, tenantId);
  }

  /**
   * POST /documents/:documentId/groups
   * Assign a document to one or more groups
   */
  @Post('documents/:documentId/groups')
  @HttpCode(HttpStatus.OK)
  async assignDocumentToGroups(
    @Param('documentId') documentId: string,
    @Body() assignGroupsDto: AssignGroupsDto,
    @CurrentTenant() tenantId: string,
  ) {
    this.logger.log(
      `Assigning document ${documentId} to ${assignGroupsDto.group_ids.length} groups for tenant ${tenantId}`,
    );

    const result = await this.documentGroupsService.assignDocumentToGroups(
      documentId,
      assignGroupsDto.group_ids,
      tenantId,
    );

    return result;
  }

  /**
   * DELETE /documents/:documentId/groups/:groupId
   * Remove a document from a specific group
   */
  @Delete('documents/:documentId/groups/:groupId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removeDocumentFromGroup(
    @Param('documentId') documentId: string,
    @Param('groupId') groupId: string,
    @CurrentTenant() tenantId: string,
  ) {
    this.logger.log(
      `Removing document ${documentId} from group ${groupId} for tenant ${tenantId}`,
    );

    await this.documentGroupsService.removeDocumentFromGroup(
      documentId,
      groupId,
      tenantId,
    );
  }
}
