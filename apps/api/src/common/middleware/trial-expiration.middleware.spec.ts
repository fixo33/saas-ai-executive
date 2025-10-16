import { Test, TestingModule } from '@nestjs/testing';
import { TrialExpirationMiddleware } from './trial-expiration.middleware';
import { PrismaService } from '../../prisma/prisma.service';
import { Logger } from '@nestjs/common';

describe('TrialExpirationMiddleware', () => {
  let middleware: TrialExpirationMiddleware;
  let prismaService: PrismaService;
  let mockRequest: any;
  let mockResponse: any;
  let mockNext: any;

  beforeEach(async () => {
    const prismaMock = {
      user: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrialExpirationMiddleware,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    middleware = module.get<TrialExpirationMiddleware>(
      TrialExpirationMiddleware,
    );
    prismaService = module.get<PrismaService>(PrismaService);

    mockRequest = {
      user: {
        userId: 'test-user-id',
        tenantId: 'test-tenant-id',
        email: 'test@example.com',
      },
    };
    mockResponse = {};
    mockNext = jest.fn();
  });

  it('should be defined', () => {
    expect(middleware).toBeDefined();
  });

  it('should skip if user is not authenticated', async () => {
    mockRequest.user = null;

    await middleware.use(mockRequest, mockResponse, mockNext);

    expect(prismaService.user.findUnique).not.toHaveBeenCalled();
    expect(mockNext).toHaveBeenCalled();
  });

  it('should skip if user has no userId', async () => {
    mockRequest.user = { tenantId: 'test-tenant-id' };

    await middleware.use(mockRequest, mockResponse, mockNext);

    expect(prismaService.user.findUnique).not.toHaveBeenCalled();
    expect(mockNext).toHaveBeenCalled();
  });

  it('should skip if user is not found in database', async () => {
    jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(null);

    await middleware.use(mockRequest, mockResponse, mockNext);

    expect(prismaService.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'test-user-id' },
      select: {
        id: true,
        email: true,
        subscriptionStatus: true,
        subscriptionExpiresAt: true,
      },
    });
    expect(mockNext).toHaveBeenCalled();
  });

  it('should skip if user is not on trial subscription', async () => {
    const activeUser = {
      id: 'test-user-id',
      email: 'test@example.com',
      subscriptionStatus: 'active',
      subscriptionExpiresAt: null,
    };

    jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(activeUser);

    await middleware.use(mockRequest, mockResponse, mockNext);

    expect(prismaService.user.update).not.toHaveBeenCalled();
    expect(mockNext).toHaveBeenCalled();
  });

  it('should skip if trial has not expired', async () => {
    const trialUser = {
      id: 'test-user-id',
      email: 'test@example.com',
      subscriptionStatus: 'trial',
      subscriptionExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
    };

    jest.spyOn(prismaService.user, 'findUnique').mockResolvedValue(trialUser);

    await middleware.use(mockRequest, mockResponse, mockNext);

    expect(prismaService.user.update).not.toHaveBeenCalled();
    expect(mockNext).toHaveBeenCalled();
  });

  it('should deactivate user if trial has expired', async () => {
    const expiredTrialUser = {
      id: 'test-user-id',
      email: 'test@example.com',
      subscriptionStatus: 'trial',
      subscriptionExpiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
    };

    jest
      .spyOn(prismaService.user, 'findUnique')
      .mockResolvedValue(expiredTrialUser);
    jest.spyOn(prismaService.user, 'update').mockResolvedValue({
      ...expiredTrialUser,
      subscriptionStatus: 'inactive',
    });

    await middleware.use(mockRequest, mockResponse, mockNext);

    expect(prismaService.user.update).toHaveBeenCalledWith({
      where: { id: 'test-user-id' },
      data: {
        subscriptionStatus: 'inactive',
        updatedAt: expect.any(Date),
      },
    });
    expect(mockNext).toHaveBeenCalled();
  });

  it('should handle database errors gracefully', async () => {
    jest
      .spyOn(prismaService.user, 'findUnique')
      .mockRejectedValue(new Error('Database error'));

    await middleware.use(mockRequest, mockResponse, mockNext);

    expect(mockNext).toHaveBeenCalled();
  });

  it('should handle trial with no expiration date', async () => {
    const trialUserNoExpiration = {
      id: 'test-user-id',
      email: 'test@example.com',
      subscriptionStatus: 'trial',
      subscriptionExpiresAt: null,
    };

    jest
      .spyOn(prismaService.user, 'findUnique')
      .mockResolvedValue(trialUserNoExpiration);

    await middleware.use(mockRequest, mockResponse, mockNext);

    expect(prismaService.user.update).not.toHaveBeenCalled();
    expect(mockNext).toHaveBeenCalled();
  });
});
