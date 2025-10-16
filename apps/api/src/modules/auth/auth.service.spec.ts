import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { SubscriptionService } from '../subscription/subscription.service';
import {
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;
  let prismaService: jest.Mocked<PrismaService>;
  let jwtService: jest.Mocked<JwtService>;
  let subscriptionService: jest.Mocked<SubscriptionService>;

  const mockPrismaService = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    tenant: {
      create: jest.fn(),
    },
    tenantLimits: {
      create: jest.fn(),
    },
    tenantUsage: {
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const mockJwtService = {
    sign: jest.fn(),
  };

  const mockSubscriptionService = {
    setupTrialSubscription: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: JwtService,
          useValue: mockJwtService,
        },
        {
          provide: SubscriptionService,
          useValue: mockSubscriptionService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prismaService = module.get(PrismaService);
    jwtService = module.get(JwtService);
    subscriptionService = module.get(SubscriptionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    const registerDto = {
      email: 'test@example.com',
      password: 'Test123!',
      name: 'Test User',
      company_name: 'Test Company',
      language_preference: 'en',
    };

    it('should create TenantLimits with trial defaults on registration', async () => {
      // Arrange
      const hashedPassword = 'hashedPassword';
      const trialSubscription = {
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      };

      mockPrismaService.user.findUnique.mockResolvedValue(null);
      jest.spyOn(bcrypt, 'hash').mockResolvedValue(hashedPassword);
      mockSubscriptionService.setupTrialSubscription.mockReturnValue(
        trialSubscription,
      );
      mockJwtService.sign.mockReturnValue('jwt-token');

      const mockTenant = { id: 'tenant-123', companyName: 'Test Company' };
      const mockUser = {
        id: 'user-123',
        tenantId: 'tenant-123',
        email: 'test@example.com',
        passwordHash: hashedPassword,
        name: 'Test User',
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: trialSubscription.subscriptionExpiresAt,
        languagePreference: 'en',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });

      mockPrismaService.tenant.create.mockResolvedValue(mockTenant);
      mockPrismaService.user.create.mockResolvedValue(mockUser);
      mockPrismaService.tenantLimits.create.mockResolvedValue({
        id: 'limits-123',
      });
      mockPrismaService.tenantUsage.create.mockResolvedValue({
        id: 'usage-123',
      });

      // Act
      const result = await service.register(registerDto);

      // Assert
      expect(mockPrismaService.tenantLimits.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-123',
          planType: 'trial',
          maxDocuments: 15,
          maxMessagesPerMonth: 50,
          trialDurationDays: 7,
        },
      });

      expect(result.user.email).toBe('test@example.com');
      expect(result.access_token).toBe('jwt-token');
    });

    it('should create TenantUsage with zero counters on registration', async () => {
      // Arrange
      const hashedPassword = 'hashedPassword';
      const trialSubscription = {
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      };

      mockPrismaService.user.findUnique.mockResolvedValue(null);
      jest.spyOn(bcrypt, 'hash').mockResolvedValue(hashedPassword);
      mockSubscriptionService.setupTrialSubscription.mockReturnValue(
        trialSubscription,
      );
      mockJwtService.sign.mockReturnValue('jwt-token');

      const mockTenant = { id: 'tenant-123', companyName: 'Test Company' };
      const mockUser = {
        id: 'user-123',
        tenantId: 'tenant-123',
        email: 'test@example.com',
        passwordHash: hashedPassword,
        name: 'Test User',
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: trialSubscription.subscriptionExpiresAt,
        languagePreference: 'en',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });

      mockPrismaService.tenant.create.mockResolvedValue(mockTenant);
      mockPrismaService.user.create.mockResolvedValue(mockUser);
      mockPrismaService.tenantLimits.create.mockResolvedValue({
        id: 'limits-123',
      });
      mockPrismaService.tenantUsage.create.mockResolvedValue({
        id: 'usage-123',
      });

      // Act
      const result = await service.register(registerDto);

      // Assert
      expect(mockPrismaService.tenantUsage.create).toHaveBeenCalledWith({
        data: {
          tenantId: 'tenant-123',
          documentsCount: 0,
          messagesThisMonth: 0,
          messagesTotal: 0,
          usageResetDate: expect.any(Date),
        },
      });

      expect(result.user.email).toBe('test@example.com');
    });

    it('should create all records in transaction and rollback on failure', async () => {
      // Arrange
      const hashedPassword = 'hashedPassword';
      const trialSubscription = {
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      };

      mockPrismaService.user.findUnique.mockResolvedValue(null);
      jest.spyOn(bcrypt, 'hash').mockResolvedValue(hashedPassword);
      mockSubscriptionService.setupTrialSubscription.mockReturnValue(
        trialSubscription,
      );

      const mockTenant = { id: 'tenant-123', companyName: 'Test Company' };

      // Simulate database error during tenant usage creation
      mockPrismaService.$transaction.mockRejectedValue(
        new Error('Database error'),
      );

      mockPrismaService.tenant.create.mockResolvedValue(mockTenant);
      mockPrismaService.user.create.mockResolvedValue({ id: 'user-123' });
      mockPrismaService.tenantLimits.create.mockResolvedValue({
        id: 'limits-123',
      });
      mockPrismaService.tenantUsage.create.mockRejectedValue(
        new Error('Database error'),
      );

      // Act & Assert
      await expect(service.register(registerDto)).rejects.toThrow(
        InternalServerErrorException,
      );

      // Verify that transaction was attempted
      expect(mockPrismaService.$transaction).toHaveBeenCalled();
    });

    it('should throw ConflictException if email already exists', async () => {
      // Arrange
      const existingUser = {
        id: 'existing-user',
        email: 'test@example.com',
      };
      mockPrismaService.user.findUnique.mockResolvedValue(existingUser);

      // Act & Assert
      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );

      // Verify no records were created
      expect(mockPrismaService.tenant.create).not.toHaveBeenCalled();
      expect(mockPrismaService.user.create).not.toHaveBeenCalled();
      expect(mockPrismaService.tenantLimits.create).not.toHaveBeenCalled();
      expect(mockPrismaService.tenantUsage.create).not.toHaveBeenCalled();
    });

    it('should use default language preference when not provided', async () => {
      // Arrange
      const registerDtoNoLang = {
        ...registerDto,
        language_preference: undefined,
      };

      const hashedPassword = 'hashedPassword';
      const trialSubscription = {
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      };

      mockPrismaService.user.findUnique.mockResolvedValue(null);
      jest.spyOn(bcrypt, 'hash').mockResolvedValue(hashedPassword);
      mockSubscriptionService.setupTrialSubscription.mockReturnValue(
        trialSubscription,
      );
      mockJwtService.sign.mockReturnValue('jwt-token');

      const mockTenant = { id: 'tenant-123', companyName: 'Test Company' };
      const mockUser = {
        id: 'user-123',
        tenantId: 'tenant-123',
        email: 'test@example.com',
        passwordHash: hashedPassword,
        name: 'Test User',
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: trialSubscription.subscriptionExpiresAt,
        languagePreference: 'es', // Default should be 'es'
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaService.$transaction.mockImplementation(async (callback) => {
        return await callback(mockPrismaService);
      });

      mockPrismaService.tenant.create.mockResolvedValue(mockTenant);
      mockPrismaService.user.create.mockResolvedValue(mockUser);
      mockPrismaService.tenantLimits.create.mockResolvedValue({
        id: 'limits-123',
      });
      mockPrismaService.tenantUsage.create.mockResolvedValue({
        id: 'usage-123',
      });

      // Act
      const result = await service.register(registerDtoNoLang);

      // Assert
      expect(mockPrismaService.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            languagePreference: 'es', // Default value
          }),
        }),
      );

      expect(result.user.language_preference).toBe('es');
    });
  });
});
