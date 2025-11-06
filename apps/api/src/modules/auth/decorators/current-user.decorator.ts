import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import { UserFromJwt } from '../strategies/jwt.strategy'

/**
 * Decorator to extract the current authenticated user from the request
 * Returns the UserFromJwt object validated by JwtStrategy
 */
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): UserFromJwt => {
    const request = ctx.switchToHttp().getRequest()
    return request.user
  },
)
