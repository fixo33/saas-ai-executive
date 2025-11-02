import { Module } from '@nestjs/common';
import { UsersController, UsersPreferenceController } from './users.controller';
import { UsersService } from './users.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [UsersController, UsersPreferenceController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
