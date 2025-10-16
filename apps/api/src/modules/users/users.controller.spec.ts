import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { NotFoundException } from '@nestjs/common';

describe('UsersController', () => {
  let controller: UsersController;
  let usersService: jest.Mocked<UsersService>;

  const mockUsersService = {
    findById: jest.fn(),
  };

  const mockUserFromJwt = {
    userId: 'user-123',
    tenantId: 'tenant-123',
    email: 'test@example.com',
    name: 'Test User',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<UsersController>(UsersController);
    usersService = module.get(UsersService);

    jest.clearAllMocks();
  });

  describe('getProfile', () => {
    it('should return user profile with subscription data', async () => {
      // Arrange
      const mockUserProfile = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        tenant_id: 'tenant-123',
        company_name: 'Test Company',
        subscription_status: 'trial',
        subscription_expires_at: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
        language_preference: 'es',
        created_at: new Date('2025-01-01T00:00:00Z'),
      };

      mockUsersService.findById.mockResolvedValue(mockUserProfile as any);

      // Create a mock request object
      const mockRequest = {
        user: mockUserFromJwt,
      };

      // Create a mock execution context
      const mockContext = {
        switchToHttp: () => ({
          getRequest: () => mockRequest,
        }),
      };

      // Act
      const result = await controller.getProfile(mockUserFromJwt);

      // Assert
      expect(usersService.findById).toHaveBeenCalledWith(
        mockUserFromJwt.userId,
        mockUserFromJwt.tenantId,
      );
      expect(result).toEqual(mockUserProfile);
    });

    it('should throw NotFoundException when user not found', async () => {
      // Arrange
      mockUsersService.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(controller.getProfile(mockUserFromJwt)).rejects.toThrow(
        NotFoundException,
      );
      expect(usersService.findById).toHaveBeenCalledWith(
        mockUserFromJwt.userId,
        mockUserFromJwt.tenantId,
      );
    });

    it('should return user profile with active subscription', async () => {
      // Arrange
      const mockUserProfile = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        tenant_id: 'tenant-123',
        company_name: 'Test Company',
        subscription_status: 'active',
        subscription_expires_at: null,
        language_preference: 'en',
        created_at: new Date('2025-01-01T00:00:00Z'),
      };

      mockUsersService.findById.mockResolvedValue(mockUserProfile as any);

      // Act
      const result = await controller.getProfile(mockUserFromJwt);

      // Assert
      expect(usersService.findById).toHaveBeenCalledWith(
        mockUserFromJwt.userId,
        mockUserFromJwt.tenantId,
      );
      expect(result).toEqual(mockUserProfile);
      expect(result.subscription_status).toBe('active');
      expect(result.subscription_expires_at).toBeNull();
    });

    it('should return user profile with expired trial subscription', async () => {
      // Arrange
      const mockUserProfile = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        tenant_id: 'tenant-123',
        company_name: 'Test Company',
        subscription_status: 'trial',
        subscription_expires_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        language_preference: 'es',
        created_at: new Date('2025-01-01T00:00:00Z'),
      };

      mockUsersService.findById.mockResolvedValue(mockUserProfile as any);

      // Act
      const result = await controller.getProfile(mockUserFromJwt);

      // Assert
      expect(usersService.findById).toHaveBeenCalledWith(
        mockUserFromJwt.userId,
        mockUserFromJwt.tenantId,
      );
      expect(result).toEqual(mockUserProfile);
      expect(result.subscription_status).toBe('trial');
      expect(result.subscription_expires_at).toBeInstanceOf(Date);
    });

    it('should return user profile with inactive subscription', async () => {
      // Arrange
      const mockUserProfile = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        tenant_id: 'tenant-123',
        company_name: 'Test Company',
        subscription_status: 'inactive',
        subscription_expires_at: new Date('2025-01-01T00:00:00Z'),
        language_preference: 'es',
        created_at: new Date('2025-01-01T00:00:00Z'),
      };

      mockUsersService.findById.mockResolvedValue(mockUserProfile as any);

      // Act
      const result = await controller.getProfile(mockUserFromJwt);

      // Assert
      expect(usersService.findById).toHaveBeenCalledWith(
        mockUserFromJwt.userId,
        mockUserFromJwt.tenantId,
      );
      expect(result).toEqual(mockUserProfile);
      expect(result.subscription_status).toBe('inactive');
    });

    it('should not expose password_hash in profile response', async () => {
      // Arrange
      const mockUserProfile = {
        id: 'user-123',
        email: 'test@example.com',
        name: 'Test User',
        tenant_id: 'tenant-123',
        company_name: 'Test Company',
        subscription_status: 'trial',
        subscription_expires_at: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        language_preference: 'es',
        created_at: new Date('2025-01-01T00:00:00Z'),
        // Ensure password_hash is not in the response
        password_hash: undefined,
      };

      mockUsersService.findById.mockResolvedValue(mockUserProfile as any);

      // Act
      const result = await controller.getProfile(mockUserFromJwt);

      // Assert
      expect(result).not.toHaveProperty('password_hash');
      expect(result).toHaveProperty('subscription_status');
      expect(result).toHaveProperty('subscription_expires_at');
    });
  });
});
