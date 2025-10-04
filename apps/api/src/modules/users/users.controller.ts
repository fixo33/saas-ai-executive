import {
  Controller,
  Get,
  Put,
  Body,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { UserFromJwt } from '../auth/strategies/jwt.strategy';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Controller('user')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('profile')
  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  async getProfile(@CurrentUser() user: UserFromJwt) {
    const profile = await this.usersService.findById(
      user.userId,
      user.tenantId,
    );

    if (!profile) {
      throw new NotFoundException('User not found');
    }

    return profile;
  }

  @Put('profile')
  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  async updateProfile(
    @CurrentUser() user: UserFromJwt,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.usersService.updateUserProfile(
      user.userId,
      user.tenantId,
      updateUserDto,
    );
  }
}
