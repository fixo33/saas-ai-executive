import { Module } from '@nestjs/common';
import { DocumentGroupsController } from './document-groups.controller';
import { DocumentGroupsService } from './document-groups.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [DocumentGroupsController],
  providers: [DocumentGroupsService],
  exports: [DocumentGroupsService],
})
export class DocumentGroupsModule {}
