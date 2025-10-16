import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateDocumentGroupDto } from './dto/create-document-group.dto';
import { UpdateDocumentGroupDto } from './dto/update-document-group.dto';

@Injectable()
export class DocumentGroupsService {
  private readonly logger = new Logger(DocumentGroupsService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * Create a new document group for a tenant
   */
  async create(data: CreateDocumentGroupDto, tenantId: string) {
    try {
      this.logger.log(
        `Creating document group "${data.name}" for tenant ${tenantId}`,
      );

      const group = await this.prisma.documentGroup.create({
        data: {
          ...data,
          tenantId,
        },
      });

      this.logger.log(`Document group created: ${group.id}`);
      return group;
    } catch (error) {
      this.logger.error('Failed to create document group', error);
      throw error;
    }
  }

  /**
   * Get all document groups for a tenant with document count
   */
  async findAll(tenantId: string) {
    try {
      this.logger.log(`Fetching document groups for tenant ${tenantId}`);

      const groups = await this.prisma.documentGroup.findMany({
        where: { tenantId },
        include: {
          _count: {
            select: { memberships: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      // Transform to match API specification
      return groups.map((group) => ({
        id: group.id,
        tenant_id: group.tenantId,
        name: group.name,
        description: group.description,
        color: group.color,
        icon: group.icon,
        document_count: group._count.memberships,
        created_at: group.createdAt,
        updated_at: group.updatedAt,
      }));
    } catch (error) {
      this.logger.error('Failed to fetch document groups', error);
      throw error;
    }
  }

  /**
   * Find a specific document group by ID and verify tenant ownership
   */
  async findOne(groupId: string, tenantId: string) {
    const group = await this.prisma.documentGroup.findUnique({
      where: { id: groupId },
    });

    if (!group) {
      throw new NotFoundException('Document group not found');
    }

    if (group.tenantId !== tenantId) {
      throw new ForbiddenException('Access denied');
    }

    return group;
  }

  /**
   * Update a document group
   */
  async update(
    groupId: string,
    data: UpdateDocumentGroupDto,
    tenantId: string,
  ) {
    // Verify ownership first
    await this.findOne(groupId, tenantId);

    try {
      this.logger.log(`Updating document group ${groupId}`);

      const updatedGroup = await this.prisma.documentGroup.update({
        where: { id: groupId },
        data,
      });

      this.logger.log(`Document group updated: ${groupId}`);
      return updatedGroup;
    } catch (error) {
      this.logger.error(`Failed to update document group ${groupId}`, error);
      throw error;
    }
  }

  /**
   * Delete a document group ( CASCADE will delete memberships )
   */
  async remove(groupId: string, tenantId: string) {
    // Verify ownership first
    await this.findOne(groupId, tenantId);

    try {
      this.logger.log(`Deleting document group ${groupId}`);

      await this.prisma.documentGroup.delete({
        where: { id: groupId },
      });

      this.logger.log(`Document group deleted: ${groupId}`);
    } catch (error) {
      this.logger.error(`Failed to delete document group ${groupId}`, error);
      throw error;
    }
  }

  /**
   * Assign a document to one or more groups
   */
  async assignDocumentToGroups(
    documentId: string,
    groupIds: string[],
    tenantId: string,
  ) {
    try {
      this.logger.log(
        `Assigning document ${documentId} to groups ${groupIds.join(', ')} for tenant ${tenantId}`,
      );

      // Verify document belongs to tenant
      const document = await this.prisma.document.findUnique({
        where: { id: documentId },
        select: { id: true, tenantId: true },
      });

      if (!document) {
        throw new NotFoundException('Document not found');
      }

      if (document.tenantId !== tenantId) {
        throw new ForbiddenException('Access denied to document');
      }

      // Verify all groups belong to tenant
      const groups = await this.prisma.documentGroup.findMany({
        where: {
          id: { in: groupIds },
          tenantId,
        },
        select: { id: true, name: true },
      });

      if (groups.length !== groupIds.length) {
        throw new NotFoundException('One or more groups not found');
      }

      // Create memberships (idempotent with skipDuplicates)
      await this.prisma.documentGroupMembership.createMany({
        data: groupIds.map((groupId) => ({
          documentId,
          groupId,
        })),
        skipDuplicates: true,
      });

      this.logger.log(
        `Document ${documentId} assigned to ${groupIds.length} groups`,
      );

      return {
        document_id: documentId,
        groups_assigned: groupIds.length,
        groups,
      };
    } catch (error) {
      this.logger.error(
        `Failed to assign document ${documentId} to groups`,
        error,
      );
      throw error;
    }
  }

  /**
   * Remove a document from a specific group
   */
  async removeDocumentFromGroup(
    documentId: string,
    groupId: string,
    tenantId: string,
  ) {
    try {
      this.logger.log(
        `Removing document ${documentId} from group ${groupId} for tenant ${tenantId}`,
      );

      // Verify document belongs to tenant
      const document = await this.prisma.document.findUnique({
        where: { id: documentId },
        select: { id: true, tenantId: true },
      });

      if (!document || document.tenantId !== tenantId) {
        throw new NotFoundException('Document not found or access denied');
      }

      // Verify group belongs to tenant
      const group = await this.prisma.documentGroup.findUnique({
        where: { id: groupId },
        select: { id: true, tenantId: true },
      });

      if (!group || group.tenantId !== tenantId) {
        throw new NotFoundException('Group not found or access denied');
      }

      // Delete the membership
      const deleted = await this.prisma.documentGroupMembership.deleteMany({
        where: {
          documentId,
          groupId,
        },
      });

      if (deleted.count === 0) {
        throw new NotFoundException('Document is not assigned to this group');
      }

      this.logger.log(`Document ${documentId} removed from group ${groupId}`);
    } catch (error) {
      this.logger.error(
        `Failed to remove document ${documentId} from group ${groupId}`,
        error,
      );
      throw error;
    }
  }
}
