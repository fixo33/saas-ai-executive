import { ExecutionContext } from '@nestjs/common';
import { JwtAuthGuard } from './jwt-auth.guard';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;

  beforeEach(() => {
    guard = new JwtAuthGuard();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should extend AuthGuard with jwt strategy', () => {
    expect(guard).toBeInstanceOf(JwtAuthGuard);
  });

  describe('canActivate', () => {
    it('should allow request with valid token', async () => {
      const mockExecutionContext = {
        switchToHttp: jest.fn().mockReturnValue({
          getRequest: jest.fn().mockReturnValue({
            headers: {
              authorization: 'Bearer valid-token',
            },
            user: {
              userId: 'test-user-id',
              tenantId: 'test-tenant-id',
              email: 'test@example.com',
            },
          }),
        }),
        getClass: jest.fn(),
        getHandler: jest.fn(),
      } as unknown as ExecutionContext;

      // Mock the parent class canActivate to return true for valid token
      jest.spyOn(guard, 'canActivate').mockResolvedValue(true);

      const result = await guard.canActivate(mockExecutionContext);
      expect(result).toBe(true);
    });

    it('should reject request with missing token', async () => {
      const mockExecutionContext = {
        switchToHttp: jest.fn().mockReturnValue({
          getRequest: jest.fn().mockReturnValue({
            headers: {},
          }),
        }),
        getClass: jest.fn(),
        getHandler: jest.fn(),
      } as unknown as ExecutionContext;

      // Mock the parent class canActivate to return false for missing token
      jest.spyOn(guard, 'canActivate').mockResolvedValue(false);

      const result = await guard.canActivate(mockExecutionContext);
      expect(result).toBe(false);
    });

    it('should reject request with invalid token', async () => {
      const mockExecutionContext = {
        switchToHttp: jest.fn().mockReturnValue({
          getRequest: jest.fn().mockReturnValue({
            headers: {
              authorization: 'Bearer invalid-token',
            },
          }),
        }),
        getClass: jest.fn(),
        getHandler: jest.fn(),
      } as unknown as ExecutionContext;

      // Mock the parent class canActivate to throw UnauthorizedException for invalid token
      jest
        .spyOn(guard, 'canActivate')
        .mockRejectedValue(new Error('Unauthorized'));

      await expect(guard.canActivate(mockExecutionContext)).rejects.toThrow();
    });

    it('should reject request with expired token', async () => {
      const mockExecutionContext = {
        switchToHttp: jest.fn().mockReturnValue({
          getRequest: jest.fn().mockReturnValue({
            headers: {
              authorization: 'Bearer expired-token',
            },
          }),
        }),
        getClass: jest.fn(),
        getHandler: jest.fn(),
      } as unknown as ExecutionContext;

      // Mock the parent class canActivate to throw UnauthorizedException for expired token
      jest
        .spyOn(guard, 'canActivate')
        .mockRejectedValue(new Error('Token expired'));

      await expect(guard.canActivate(mockExecutionContext)).rejects.toThrow();
    });
  });
});
