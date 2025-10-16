import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';

export interface AdminAuthInfo {
  type: 'api_key' | 'jwt';
  adminId?: string;
}

@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(
    private readonly configService: ConfigService,
    private readonly reflector: Reflector,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const adminApiKey = this.configService.get<string>('ADMIN_API_KEY');

    // Check 1: Admin API Key in header
    const apiKey = request.headers['x-admin-api-key'];
    if (apiKey && adminApiKey && apiKey === adminApiKey) {
      request.adminAuth = { type: 'api_key' } as AdminAuthInfo;
      return true;
    }

    // Check 2: Admin role in JWT (requires JwtAuthGuard first)
    const user = request.user;
    if (user?.role === 'admin') {
      request.adminAuth = {
        type: 'jwt',
        adminId: user.userId || user.id,
      } as AdminAuthInfo;
      return true;
    }

    throw new ForbiddenException({
      error: {
        code: 'ADMIN_ACCESS_REQUIRED',
        message: 'Administrative access required for this operation',
        timestamp: new Date().toISOString(),
      },
    });
  }
}
