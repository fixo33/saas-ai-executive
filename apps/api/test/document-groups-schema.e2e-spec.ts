import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../src/prisma/prisma.service';
import { v4 as uuidv4 } from 'uuid';

describe('Document Groups Schema (e2e)', () => {
  let prisma: PrismaService;
  let tenantId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      providers: [PrismaService],
    }).compile();

    prisma = moduleFixture.get<PrismaService>(PrismaService);

    // Create test tenant
    const tenant = await prisma.tenant.create({
      data: { companyName: 'Test Company for Document Groups' },
    });
    tenantId = tenant.id;
  });

  afterAll(async () => {
    // Cleanup
    await prisma.documentGroupMembership.deleteMany({
      where: { group: { tenantId } },
    });
    await prisma.documentGroup.deleteMany({ where: { tenantId } });
    await prisma.document.deleteMany({ where: { tenantId } });
    await prisma.tenant.delete({ where: { id: tenantId } });
    await prisma.$disconnect();
  });

  describe('DocumentGroup Model', () => {
    it('should create a document group', async () => {
      const group = await prisma.documentGroup.create({
        data: {
          tenantId,
          name: 'Marketing',
          description: 'Marketing materials',
          color: '#3B82F6',
          icon: 'megaphone',
        },
      });

      expect(group).toBeDefined();
      expect(group.name).toBe('Marketing');
      expect(group.tenantId).toBe(tenantId);
      expect(group.description).toBe('Marketing materials');
      expect(group.color).toBe('#3B82F6');
      expect(group.icon).toBe('megaphone');
      expect(group.id).toBeDefined();
      expect(group.createdAt).toBeDefined();
      expect(group.updatedAt).toBeDefined();
    });

    it('should create a document group with minimal fields', async () => {
      const group = await prisma.documentGroup.create({
        data: {
          tenantId,
          name: 'Finance',
        },
      });

      expect(group).toBeDefined();
      expect(group.name).toBe('Finance');
      expect(group.tenantId).toBe(tenantId);
      expect(group.description).toBeNull();
      expect(group.color).toBeNull();
      expect(group.icon).toBeNull();
    });

    it('should enforce tenant isolation', async () => {
      // Create another tenant
      const otherTenant = await prisma.tenant.create({
        data: { companyName: 'Other Company' },
      });

      // Create a group for the original tenant
      const group = await prisma.documentGroup.create({
        data: { tenantId, name: 'Legal' },
      });

      // Try to query groups from other tenant - should not return our group
      const otherTenantGroups = await prisma.documentGroup.findMany({
        where: { tenantId: otherTenant.id },
      });

      expect(otherTenantGroups).toHaveLength(0);
      expect(otherTenantGroups.find((g) => g.id === group.id)).toBeUndefined();

      // Cleanup
      await prisma.tenant.delete({ where: { id: otherTenant.id } });
    });
  });

  describe('DocumentGroupMembership Model', () => {
    let group: any;
    let document: any;

    beforeEach(async () => {
      // Create a test group
      group = await prisma.documentGroup.create({
        data: { tenantId, name: 'Test Group' },
      });

      // Create a test document
      document = await prisma.document.create({
        data: {
          tenantId,
          filename: 'test.pdf',
          fileType: 'pdf',
          filePath: '/uploads/test.pdf',
          fileSizeBytes: 1024,
          processingStatus: 'completed',
        },
      });
    });

    afterEach(async () => {
      // Cleanup memberships
      await prisma.documentGroupMembership.deleteMany({
        where: { group: { tenantId } },
      });
      // Cleanup documents and groups
      await prisma.document.deleteMany({ where: { tenantId } });
      await prisma.documentGroup.deleteMany({ where: { tenantId } });
    });

    it('should create a document group membership', async () => {
      const membership = await prisma.documentGroupMembership.create({
        data: {
          documentId: document.id,
          groupId: group.id,
        },
      });

      expect(membership).toBeDefined();
      expect(membership.documentId).toBe(document.id);
      expect(membership.groupId).toBe(group.id);
      expect(membership.id).toBeDefined();
      expect(membership.addedAt).toBeDefined();
    });

    it('should prevent duplicate memberships (UNIQUE constraint)', async () => {
      // Create first membership
      await prisma.documentGroupMembership.create({
        data: { documentId: document.id, groupId: group.id },
      });

      // Attempt duplicate membership - should throw
      await expect(
        prisma.documentGroupMembership.create({
          data: { documentId: document.id, groupId: group.id },
        }),
      ).rejects.toThrow();
    });

    it('should allow same document in different groups', async () => {
      // Create another group
      const group2 = await prisma.documentGroup.create({
        data: { tenantId, name: 'Another Group' },
      });

      // Create membership in first group
      const membership1 = await prisma.documentGroupMembership.create({
        data: { documentId: document.id, groupId: group.id },
      });

      // Create membership in second group - should work
      const membership2 = await prisma.documentGroupMembership.create({
        data: { documentId: document.id, groupId: group2.id },
      });

      expect(membership1.documentId).toBe(document.id);
      expect(membership2.documentId).toBe(document.id);
      expect(membership1.groupId).not.toBe(membership2.groupId);
    });

    it('should allow different documents in same group', async () => {
      // Create another document
      const document2 = await prisma.document.create({
        data: {
          tenantId,
          filename: 'test2.pdf',
          fileType: 'pdf',
          filePath: '/uploads/test2.pdf',
          fileSizeBytes: 2048,
          processingStatus: 'completed',
        },
      });

      // Create membership for first document
      const membership1 = await prisma.documentGroupMembership.create({
        data: { documentId: document.id, groupId: group.id },
      });

      // Create membership for second document - should work
      const membership2 = await prisma.documentGroupMembership.create({
        data: { documentId: document2.id, groupId: group.id },
      });

      expect(membership1.groupId).toBe(group.id);
      expect(membership2.groupId).toBe(group.id);
      expect(membership1.documentId).not.toBe(membership2.documentId);
    });
  });

  describe('CASCADE Delete Behavior', () => {
    it('should delete memberships when group is deleted', async () => {
      // Create group and document
      const group = await prisma.documentGroup.create({
        data: { tenantId, name: 'To Delete' },
      });
      const document = await prisma.document.create({
        data: {
          tenantId,
          filename: 'test.pdf',
          fileType: 'pdf',
          filePath: '/uploads/test.pdf',
          fileSizeBytes: 1024,
          processingStatus: 'completed',
        },
      });

      // Create membership
      const membership = await prisma.documentGroupMembership.create({
        data: { documentId: document.id, groupId: group.id },
      });

      // Delete group
      await prisma.documentGroup.delete({ where: { id: group.id } });

      // Verify membership was deleted
      const deletedMembership = await prisma.documentGroupMembership.findUnique(
        {
          where: { id: membership.id },
        },
      );

      expect(deletedMembership).toBeNull();

      // Cleanup
      await prisma.document.delete({ where: { id: document.id } });
    });

    it('should delete memberships when document is deleted', async () => {
      // Create group and document
      const group = await prisma.documentGroup.create({
        data: { tenantId, name: 'Test Group' },
      });
      const document = await prisma.document.create({
        data: {
          tenantId,
          filename: 'to-delete.pdf',
          fileType: 'pdf',
          filePath: '/uploads/to-delete.pdf',
          fileSizeBytes: 1024,
          processingStatus: 'completed',
        },
      });

      // Create membership
      const membership = await prisma.documentGroupMembership.create({
        data: { documentId: document.id, groupId: group.id },
      });

      // Delete document
      await prisma.document.delete({ where: { id: document.id } });

      // Verify membership was deleted
      const deletedMembership = await prisma.documentGroupMembership.findUnique(
        {
          where: { id: membership.id },
        },
      );

      expect(deletedMembership).toBeNull();

      // Cleanup
      await prisma.documentGroup.delete({ where: { id: group.id } });
    });
  });

  describe('Relationship Queries', () => {
    it('should query groups with tenant relationship', async () => {
      const group = await prisma.documentGroup.create({
        data: { tenantId, name: 'With Tenant' },
      });

      const groupWithTenant = await prisma.documentGroup.findUnique({
        where: { id: group.id },
        include: { tenant: true },
      });

      expect(groupWithTenant).toBeDefined();
      expect(groupWithTenant?.tenant).toBeDefined();
      expect(groupWithTenant?.tenant.id).toBe(tenantId);
      expect(groupWithTenant?.tenant.companyName).toBe(
        'Test Company for Document Groups',
      );

      // Cleanup
      await prisma.documentGroup.delete({ where: { id: group.id } });
    });

    it('should query documents with group memberships', async () => {
      const group = await prisma.documentGroup.create({
        data: { tenantId, name: 'With Document' },
      });
      const document = await prisma.document.create({
        data: {
          tenantId,
          filename: 'related.pdf',
          fileType: 'pdf',
          filePath: '/uploads/related.pdf',
          fileSizeBytes: 1024,
          processingStatus: 'completed',
        },
      });

      await prisma.documentGroupMembership.create({
        data: { documentId: document.id, groupId: group.id },
      });

      const documentWithMemberships = await prisma.document.findUnique({
        where: { id: document.id },
        include: { groupMemberships: true },
      });

      expect(documentWithMemberships).toBeDefined();
      expect(documentWithMemberships?.groupMemberships).toHaveLength(1);
      expect(documentWithMemberships?.groupMemberships[0].groupId).toBe(
        group.id,
      );

      // Cleanup
      await prisma.documentGroupMembership.deleteMany({
        where: { group: { tenantId } },
      });
      await prisma.document.delete({ where: { id: document.id } });
      await prisma.documentGroup.delete({ where: { id: group.id } });
    });
  });
});
