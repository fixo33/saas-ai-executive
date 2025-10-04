import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: PrismaService;

  const mockUser = {
    id: 'user-123',
    email: 'test@example.com',
    name: 'Test User',
    passwordHash: 'hashedpassword',
    tenantId: 'tenant-123',
    subscriptionStatus: 'trial' as const,
    subscriptionExpiresAt: null,
    languagePreference: 'es' as const,
    createdAt: new Date('2025-01-15'),
    updatedAt: new Date('2025-01-15'),
    tenant: {
      companyName: 'Test Company',
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: {
            user: {
              findFirst: jest.fn(),
              update: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  describe('findById', () => {
    it('should return user with company_name from joined Tenant', async () => {
      jest.spyOn(prisma.user, 'findFirst').mockResolvedValue(mockUser as any);

      const result = await service.findById('user-123', 'tenant-123');

      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: { id: 'user-123', tenantId: 'tenant-123' },
        include: {
          tenant: {
            select: {
              companyName: true,
            },
          },
        },
      });

      expect(result).toEqual({
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        tenant_id: 'tenant-123',
        company_name: 'Test Company',
        subscription_status: 'trial',
        subscription_expires_at: null,
        language_preference: 'es',
        created_at: mockUser.createdAt,
      });

      // Ensure password_hash is excluded
      expect(result).not.toHaveProperty('passwordHash');
      expect(result).not.toHaveProperty('password_hash');
    });

    it('should return null when user is not found', async () => {
      jest.spyOn(prisma.user, 'findFirst').mockResolvedValue(null);

      const result = await service.findById('nonexistent', 'tenant-123');

      expect(result).toBeNull();
    });

    it('should filter by tenant_id for tenant isolation', async () => {
      jest.spyOn(prisma.user, 'findFirst').mockResolvedValue(mockUser as any);

      await service.findById('user-123', 'tenant-123');

      expect(prisma.user.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            tenantId: 'tenant-123',
          }),
        }),
      );
    });
  });

  describe('updateUserProfile', () => {
    const updateDto: UpdateUserDto = {
      name: 'Updated Name',
    };

    it('should update name field successfully', async () => {
      jest.spyOn(prisma.user, 'findFirst').mockResolvedValue(mockUser as any);
      jest.spyOn(prisma.user, 'update').mockResolvedValue({
        ...mockUser,
        name: 'Updated Name',
      } as any);

      const result = await service.updateUserProfile(
        'user-123',
        'tenant-123',
        updateDto,
      );

      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: { id: 'user-123', tenantId: 'tenant-123' },
      });

      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { id: 'user-123' },
        data: { name: 'Updated Name' },
        include: {
          tenant: {
            select: {
              companyName: true,
            },
          },
        },
      });

      expect(result.name).toBe('Updated Name');
      expect(result.company_name).toBe('Test Company');
      expect(result).not.toHaveProperty('passwordHash');
    });

    it('should reject empty name with NotFoundException', async () => {
      jest.spyOn(prisma.user, 'findFirst').mockResolvedValue(null);

      await expect(
        service.updateUserProfile('user-123', 'tenant-123', updateDto),
      ).rejects.toThrow(NotFoundException);

      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('should verify tenant_id before update for isolation', async () => {
      jest.spyOn(prisma.user, 'findFirst').mockResolvedValue(null);

      await expect(
        service.updateUserProfile('user-123', 'wrong-tenant', updateDto),
      ).rejects.toThrow(NotFoundException);

      expect(prisma.user.findFirst).toHaveBeenCalledWith({
        where: { id: 'user-123', tenantId: 'wrong-tenant' },
      });

      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it('should return sanitized user with company_name after update', async () => {
      const updatedUser = {
        ...mockUser,
        name: 'Updated Name',
      };

      jest.spyOn(prisma.user, 'findFirst').mockResolvedValue(mockUser as any);
      jest.spyOn(prisma.user, 'update').mockResolvedValue(updatedUser as any);

      const result = await service.updateUserProfile(
        'user-123',
        'tenant-123',
        updateDto,
      );

      expect(result).toHaveProperty('company_name', 'Test Company');
      expect(result).toHaveProperty('tenant_id', 'tenant-123');
      expect(result).not.toHaveProperty('passwordHash');
      expect(result).not.toHaveProperty('password_hash');
    });
  });
});
