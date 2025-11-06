import { Injectable } from '@nestjs/common'
import { AuthGuard } from '@nestjs/passport'

/**
 * Guard that validates JWT tokens in Authorization header
 * Uses Passport's JWT strategy for token validation
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
