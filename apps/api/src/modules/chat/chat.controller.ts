import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import type { UserFromJwt } from '../../modules/auth/strategies/jwt.strategy';
import { ChatService } from './chat.service';
import { CreateSessionDto } from './dto/create-session.dto';
import { CreateMessageDto } from './dto/create-message.dto';
import { ChatSessionResponseDto, ChatMessageResponseDto, GetMessagesResponseDto, GetSessionsResponseDto } from './dto/chat-response.dto';

@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('sessions')
  @HttpCode(HttpStatus.CREATED)
  async createSession(
    @CurrentTenant() tenantId: string,
    @CurrentUser() user: UserFromJwt,
    @Body() dto: CreateSessionDto,
  ): Promise<ChatSessionResponseDto> {
    return this.chatService.createSession(tenantId, user.userId, dto);
  }

  @Get('sessions')
  async getSessions(
    @CurrentTenant() tenantId: string,
    @CurrentUser() user: UserFromJwt,
  ): Promise<ChatSessionResponseDto[]> {
    return this.chatService.getSessions(tenantId, user.userId);
  }

  @Post('messages')
  @HttpCode(HttpStatus.CREATED)
  async createMessage(
    @CurrentTenant() tenantId: string,
    @Body() dto: CreateMessageDto,
  ): Promise<ChatMessageResponseDto> {
    return this.chatService.createMessage(dto.session_id, tenantId, dto);
  }

  @Get('sessions/:id/messages')
  async getMessages(
    @Param('id') sessionId: string,
    @CurrentTenant() tenantId: string,
  ): Promise<GetMessagesResponseDto> {
    return this.chatService.getMessages(sessionId, tenantId);
  }
}