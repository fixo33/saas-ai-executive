import { Controller, Get, UseGuards, NotFoundException } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { UserFromJwt } from '../auth/strategies/jwt.strategy';
import { UsersService } from './users.service';

@Controller('user')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('profile')
  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  async getProfile(@CurrentUser() user: UserFromJwt) {
    const profile = await this.usersService.findById(user.userId, user.tenantId);

    if (!profile) {
      throw new NotFoundException('User not found');
    }

    return profile;
  }
}
