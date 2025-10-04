import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtStrategy, JwtPayload } from './jwt.strategy';

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;
  let configService: ConfigService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        {
          provide: ConfigService,
          useValue: {
            get: jest
              .fn()
              .mockReturnValue('test-secret-key-with-32-characters-min'),
          },
        },
      ],
    }).compile();

    strategy = module.get<JwtStrategy>(JwtStrategy);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(strategy).toBeDefined();
  });

  describe('validate', () => {
    it('should return user object with correct structure', async () => {
      const payload: JwtPayload = {
        sub: 'user-uuid-123',
        tenant_id: 'tenant-uuid-456',
        email: 'test@example.com',
      };

      const result = await strategy.validate(payload);

      expect(result).toEqual({
        userId: 'user-uuid-123',
        tenantId: 'tenant-uuid-456',
        email: 'test@example.com',
      });
    });

    it('should map payload.sub to userId', async () => {
      const payload: JwtPayload = {
        sub: 'different-user-id',
        tenant_id: 'tenant-id',
        email: 'user@test.com',
      };

      const result = await strategy.validate(payload);

      expect(result.userId).toBe('different-user-id');
    });

    it('should map payload.tenant_id to tenantId', async () => {
      const payload: JwtPayload = {
        sub: 'user-id',
        tenant_id: 'different-tenant-id',
        email: 'user@test.com',
      };

      const result = await strategy.validate(payload);

      expect(result.tenantId).toBe('different-tenant-id');
    });

    it('should preserve email from payload', async () => {
      const payload: JwtPayload = {
        sub: 'user-id',
        tenant_id: 'tenant-id',
        email: 'different@example.com',
      };

      const result = await strategy.validate(payload);

      expect(result.email).toBe('different@example.com');
    });
  });
});
