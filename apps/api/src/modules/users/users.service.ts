import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findById(userId: string, tenantId: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        id: userId,
        tenantId: tenantId,
      },
      select: {
        id: true,
        email: true,
        name: true,
        tenantId: true,
        subscriptionStatus: true,
        subscriptionExpiresAt: true,
        languagePreference: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  }
}
