import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  UseGuards,
  NotFoundException,
  Param,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { UserFromJwt } from '../auth/strategies/jwt.strategy';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateLanguagePreferenceDto } from './dto/update-language-preference.dto';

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

@Controller('users')
export class UsersPreferenceController {
  constructor(private usersService: UsersService) {}

  @Post(':userId/language-preference')
  @SkipThrottle()
  @UseGuards(JwtAuthGuard)
  async updateLanguagePreference(
    @Param('userId') userId: string,
    @CurrentUser() user: UserFromJwt,
    @Body() updateLanguagePreferenceDto: UpdateLanguagePreferenceDto,
  ) {
    // Validate that the authenticated user can only update their own preference
    if (user.userId !== userId) {
      throw new NotFoundException('User not found');
    }

    return this.usersService.updateLanguagePreference(
      userId,
      user.tenantId,
      updateLanguagePreferenceDto,
    );
  }
}
