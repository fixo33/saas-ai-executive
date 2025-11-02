import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateLanguagePreferenceDto } from './dto/update-language-preference.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findById(userId: string, tenantId: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        tenantId: tenantId,
      },
      include: {
        tenant: {
          select: {
            companyName: true,
          },
        },
      },
    });

    if (!user) {
      return null;
    }

    // Return sanitized user with company_name (exclude password_hash)
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      tenant_id: user.tenantId,
      company_name: user.tenant.companyName,
      subscription_status: user.subscriptionStatus,
      subscription_expires_at: user.subscriptionExpiresAt,
      language_preference: user.languagePreference,
      created_at: user.createdAt,
    };
  }

  async updateUserProfile(
    userId: string,
    tenantId: string,
    updateUserDto: UpdateUserDto,
  ) {
    // Verify user exists and belongs to tenant
    const existingUser = await this.prisma.user.findFirst({
      where: { id: userId, tenantId },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found');
    }

    // Update only the name field (email and tenant_id are immutable)
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { name: updateUserDto.name },
      include: {
        tenant: {
          select: {
            companyName: true,
          },
        },
      },
    });

    // Return sanitized user with company_name
    return {
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      tenant_id: updatedUser.tenantId,
      company_name: updatedUser.tenant.companyName,
      subscription_status: updatedUser.subscriptionStatus,
      subscription_expires_at: updatedUser.subscriptionExpiresAt,
      language_preference: updatedUser.languagePreference,
      created_at: updatedUser.createdAt,
    };
  }

  async updateLanguagePreference(
    userId: string,
    tenantId: string,
    updateLanguagePreferenceDto: UpdateLanguagePreferenceDto,
  ) {
    // Verify user exists and belongs to tenant
    const existingUser = await this.prisma.user.findFirst({
      where: { id: userId, tenantId },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found');
    }

    // Update language preference
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: { languagePreference: updateLanguagePreferenceDto.language },
      include: {
        tenant: {
          select: {
            companyName: true,
          },
        },
      },
    });

    // Return sanitized user with company_name
    return {
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      tenant_id: updatedUser.tenantId,
      company_name: updatedUser.tenant.companyName,
      subscription_status: updatedUser.subscriptionStatus,
      subscription_expires_at: updatedUser.subscriptionExpiresAt,
      language_preference: updatedUser.languagePreference,
      created_at: updatedUser.createdAt,
    };
  }
}
