import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

export interface JwtPayload {
  sub: string;
  tenant_id?: string;  // Optional for backward compatibility
  tenantId?: string;   // Support both formats
  email: string;
}

export interface UserFromJwt {
  userId: string;
  tenantId: string;
  email: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private configService: ConfigService) {
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload): Promise<UserFromJwt> {
    // CRITICAL SECURITY: Validate tenant identifier exists in JWT payload
    // Support both tenant_id (snake_case) and tenantId (camelCase) for backward compatibility
    const tenantIdentifier = payload.tenant_id || payload.tenantId;

    if (!tenantIdentifier) {
      throw new UnauthorizedException(
        'JWT payload missing required tenant identifier (tenant_id or tenantId)',
      );
    }

    return {
      userId: payload.sub,
      tenantId: tenantIdentifier,
      email: payload.email,
    };
  }
}
