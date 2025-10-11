import {
  Controller,
  Post,
  Param,
  Request,
  UseGuards,
  HttpCode,
  HttpStatus,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminAuthGuard } from '../../common/guards/admin-auth.guard';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { AdminActionResponseDto } from './dto/admin-action-response.dto';

@Controller('admin/users')
@UseGuards(JwtAuthGuard, AdminAuthGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post(':userId/activate')
  @HttpCode(HttpStatus.OK)
  async activateUser(
    @Param('userId') userId: string,
    @Request() req: any,
  ): Promise<AdminActionResponseDto> {
    return await this.adminService.activateUserSubscription(userId, req.adminAuth);
  }

  @Post(':userId/deactivate')
  @HttpCode(HttpStatus.OK)
  async deactivateUser(
    @Param('userId') userId: string,
    @Request() req: any,
  ): Promise<AdminActionResponseDto> {
    return await this.adminService.deactivateUserSubscription(userId, req.adminAuth);
  }

  @Post(':userId/set-trial')
  @HttpCode(HttpStatus.OK)
  async setUserTrial(
    @Param('userId') userId: string,
    @Request() req: any,
  ): Promise<AdminActionResponseDto> {
    return await this.adminService.setUserTrial(userId, req.adminAuth);
  }
}