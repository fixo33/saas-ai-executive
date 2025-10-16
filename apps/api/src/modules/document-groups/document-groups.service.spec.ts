import { Test, TestingModule } from '@nestjs/testing';
import { DocumentGroupsService } from './document-groups.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException, ForbiddenException } from '@nestjs/common';

describe('DocumentGroupsService', () => {
  let service: DocumentGroupsService;
  let prisma: PrismaService;

  const mockTenantId = 'tenant-uuid';
  const mockOtherTenantId = 'other-tenant-uuid';
  const mockGroupId = 'group-uuid';
  const mockDocumentId = 'document-uuid';

  const mockGroup = {
    id: mockGroupId,
    tenantId: mockTenantId,
    name: 'Marketing',
    description: 'Marketing materials',
    color: '#3B82F6',
    icon: 'megaphone',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockDocument = {
    id: mockDocumentId,
    tenantId: mockTenantId,
    filename: 'test.pdf',
    fileType: 'pdf',
    filePath: '/uploads/test.pdf',
    fileSizeBytes: 1024,
    processingStatus: 'completed',
    uploadDate: new Date(),
    updatedAt: new Date(),
  };

  const mockPrismaService = {
    documentGroup: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    document: {
      findUnique: jest.fn(),
    },
    documentGroupMembership: {
      createMany: jest.fn(),
      deleteMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentGroupsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<DocumentGroupsService>(DocumentGroupsService);
    prisma = module.get<PrismaService>(PrismaService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a document group', async () => {
      const createData = {
        name: 'Marketing',
        description: 'Marketing materials',
        color: '#3B82F6',
        icon: 'megaphone',
      };

      mockPrismaService.documentGroup.create.mockResolvedValue(
        mockGroup as any,
      );

      const result = await service.create(createData, mockTenantId);

      expect(result).toEqual(mockGroup);
      expect(prisma.documentGroup.create).toHaveBeenCalledWith({
        data: { ...createData, tenantId: mockTenantId },
      });
    });
  });

  describe('findAll', () => {
    it('should return groups with document count', async () => {
      const mockGroupsWithCount = [
        {
          ...mockGroup,
          _count: { memberships: 5 },
        },
      ];

      mockPrismaService.documentGroup.findMany.mockResolvedValue(
        mockGroupsWithCount as any,
      );

      const result = await service.findAll(mockTenantId);

      expect(prisma.documentGroup.findMany).toHaveBeenCalledWith({
        where: { tenantId: mockTenantId },
        include: {
          _count: {
            select: { memberships: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      expect(result).toEqual([
        {
          id: mockGroup.id,
          tenant_id: mockGroup.tenantId,
          name: mockGroup.name,
          description: mockGroup.description,
          color: mockGroup.color,
          icon: mockGroup.icon,
          document_count: 5,
          created_at: mockGroup.createdAt,
          updated_at: mockGroup.updatedAt,
        },
      ]);
    });
  });

  describe('findOne', () => {
    it('should return group if found and tenant matches', async () => {
      mockPrismaService.documentGroup.findUnique.mockResolvedValue(
        mockGroup as any,
      );

      const result = await service.findOne(mockGroupId, mockTenantId);

      expect(result).toEqual(mockGroup);
      expect(prisma.documentGroup.findUnique).toHaveBeenCalledWith({
        where: { id: mockGroupId },
      });
    });

    it('should throw NotFoundException if group not found', async () => {
      mockPrismaService.documentGroup.findUnique.mockResolvedValue(null);

      await expect(service.findOne(mockGroupId, mockTenantId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if tenant mismatch', async () => {
      const otherTenantGroup = { ...mockGroup, tenantId: mockOtherTenantId };
      mockPrismaService.documentGroup.findUnique.mockResolvedValue(
        otherTenantGroup as any,
      );

      await expect(service.findOne(mockGroupId, mockTenantId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('update', () => {
    const updateData = {
      name: 'Updated Marketing',
      color: '#10B981',
    };

    it('should update group after verifying ownership', async () => {
      const updatedGroup = { ...mockGroup, ...updateData };
      mockPrismaService.documentGroup.findUnique.mockResolvedValue(
        mockGroup as any,
      );
      mockPrismaService.documentGroup.update.mockResolvedValue(
        updatedGroup as any,
      );

      const result = await service.update(
        mockGroupId,
        updateData,
        mockTenantId,
      );

      expect(result).toEqual(updatedGroup);
      expect(prisma.documentGroup.update).toHaveBeenCalledWith({
        where: { id: mockGroupId },
        data: updateData,
      });
    });

    it('should throw NotFoundException if group not found', async () => {
      mockPrismaService.documentGroup.findUnique.mockResolvedValue(null);

      await expect(
        service.update(mockGroupId, updateData, mockTenantId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if tenant mismatch', async () => {
      const otherTenantGroup = { ...mockGroup, tenantId: mockOtherTenantId };
      mockPrismaService.documentGroup.findUnique.mockResolvedValue(
        otherTenantGroup as any,
      );

      await expect(
        service.update(mockGroupId, updateData, mockTenantId),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('remove', () => {
    it('should delete group after verifying ownership', async () => {
      mockPrismaService.documentGroup.findUnique.mockResolvedValue(
        mockGroup as any,
      );
      mockPrismaService.documentGroup.delete.mockResolvedValue(
        mockGroup as any,
      );

      await service.remove(mockGroupId, mockTenantId);

      expect(prisma.documentGroup.delete).toHaveBeenCalledWith({
        where: { id: mockGroupId },
      });
    });

    it('should throw NotFoundException if group not found', async () => {
      mockPrismaService.documentGroup.findUnique.mockResolvedValue(null);

      await expect(service.remove(mockGroupId, mockTenantId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if tenant mismatch', async () => {
      const otherTenantGroup = { ...mockGroup, tenantId: mockOtherTenantId };
      mockPrismaService.documentGroup.findUnique.mockResolvedValue(
        otherTenantGroup as any,
      );

      await expect(service.remove(mockGroupId, mockTenantId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('assignDocumentToGroups', () => {
    const groupIds = [mockGroupId, 'group-2-uuid'];
    const mockGroups = [
      mockGroup,
      { id: 'group-2-uuid', tenantId: mockTenantId, name: 'Finance' },
    ];

    it('should assign document to groups', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(
        mockDocument as any,
      );
      mockPrismaService.documentGroup.findMany.mockResolvedValue(
        mockGroups as any,
      );
      mockPrismaService.documentGroupMembership.createMany.mockResolvedValue({
        count: 2,
      } as any);

      const result = await service.assignDocumentToGroups(
        mockDocumentId,
        groupIds,
        mockTenantId,
      );

      expect(prisma.document.findUnique).toHaveBeenCalledWith({
        where: { id: mockDocumentId },
        select: { id: true, tenantId: true },
      });

      expect(prisma.documentGroup.findMany).toHaveBeenCalledWith({
        where: { id: { in: groupIds }, tenantId: mockTenantId },
        select: { id: true, name: true },
      });

      expect(prisma.documentGroupMembership.createMany).toHaveBeenCalledWith({
        data: groupIds.map((groupId) => ({
          documentId: mockDocumentId,
          groupId,
        })),
        skipDuplicates: true,
      });

      expect(result).toEqual({
        document_id: mockDocumentId,
        groups_assigned: 2,
        groups: mockGroups,
      });
    });

    it('should throw NotFoundException if document not found', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(null);

      await expect(
        service.assignDocumentToGroups(mockDocumentId, groupIds, mockTenantId),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if document belongs to other tenant', async () => {
      const otherTenantDocument = {
        ...mockDocument,
        tenantId: mockOtherTenantId,
      };
      mockPrismaService.document.findUnique.mockResolvedValue(
        otherTenantDocument as any,
      );

      await expect(
        service.assignDocumentToGroups(mockDocumentId, groupIds, mockTenantId),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw NotFoundException if groups not found', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(
        mockDocument as any,
      );
      mockPrismaService.documentGroup.findMany.mockResolvedValue([
        mockGroup,
      ] as any); // Only 1 group found instead of 2

      await expect(
        service.assignDocumentToGroups(mockDocumentId, groupIds, mockTenantId),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('removeDocumentFromGroup', () => {
    it('should remove document from group', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(
        mockDocument as any,
      );
      mockPrismaService.documentGroup.findUnique.mockResolvedValue(
        mockGroup as any,
      );
      mockPrismaService.documentGroupMembership.deleteMany.mockResolvedValue({
        count: 1,
      } as any);

      await service.removeDocumentFromGroup(
        mockDocumentId,
        mockGroupId,
        mockTenantId,
      );

      expect(prisma.documentGroupMembership.deleteMany).toHaveBeenCalledWith({
        where: { documentId: mockDocumentId, groupId: mockGroupId },
      });
    });

    it('should throw NotFoundException if document not found', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(null);

      await expect(
        service.removeDocumentFromGroup(
          mockDocumentId,
          mockGroupId,
          mockTenantId,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if group not found', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(
        mockDocument as any,
      );
      mockPrismaService.documentGroup.findUnique.mockResolvedValue(null);

      await expect(
        service.removeDocumentFromGroup(
          mockDocumentId,
          mockGroupId,
          mockTenantId,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if membership does not exist', async () => {
      mockPrismaService.document.findUnique.mockResolvedValue(
        mockDocument as any,
      );
      mockPrismaService.documentGroup.findUnique.mockResolvedValue(
        mockGroup as any,
      );
      mockPrismaService.documentGroupMembership.deleteMany.mockResolvedValue({
        count: 0,
      } as any);

      await expect(
        service.removeDocumentFromGroup(
          mockDocumentId,
          mockGroupId,
          mockTenantId,
        ),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
