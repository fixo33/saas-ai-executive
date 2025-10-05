import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

export interface JwtPayload {
  sub: string;
  tenant_id: string;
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
    // CRITICAL SECURITY: Validate tenant_id exists in JWT payload
    // Without this check, tokens without tenant_id would be accepted, breaking tenant isolation
    if (!payload.tenant_id) {
      throw new UnauthorizedException(
        'JWT payload missing required tenant_id claim',
      );
    }

    return {
      userId: payload.sub,
      tenantId: payload.tenant_id,
      email: payload.email,
    };
  }
}
