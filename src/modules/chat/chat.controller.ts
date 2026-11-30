import { Body, Controller, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ChatService } from './chat.service';
import { QueryMessagesDto, SendMessageDto } from './dto/chat.dto';

@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get('threads')
  threads(@CurrentUser('id') userId: string, @Query() query: QueryMessagesDto) {
    return this.chat.getThreads(userId, query);
  }

  @Get('threads/:id/messages')
  messages(
    @CurrentUser('id') userId: string,
    @Param('id') threadId: string,
    @Query() query: QueryMessagesDto,
  ) {
    return this.chat.getMessages(userId, threadId, query);
  }

  @Post('threads/:id/messages')
  @HttpCode(201)
  send(
    @CurrentUser('id') userId: string,
    @Param('id') threadId: string,
    @Body() dto: SendMessageDto,
  ) {
    return this.chat.sendMessage(userId, threadId, dto.text);
  }

  @Post('threads/:id/read')
  @HttpCode(200)
  read(@CurrentUser('id') userId: string, @Param('id') threadId: string) {
    return this.chat.markRead(userId, threadId);
  }
}
