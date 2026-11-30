import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotificationsQueryDto, RegisterPushTokenDto } from './dto/notifications.dto';
import { NotificationsService } from './notifications.service';

@UseGuards(JwtAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(@CurrentUser('id') userId: string, @Query() query: NotificationsQueryDto) {
    return this.notifications.list(userId, query);
  }

  @Patch('read-all')
  @HttpCode(200)
  readAll(@CurrentUser('id') userId: string) {
    return this.notifications.markAll(userId);
  }

  @Patch(':id/read')
  @HttpCode(200)
  read(@CurrentUser('id') userId: string, @Param('id') id: string) {
    return this.notifications.markRead(userId, id);
  }

  @Post('push-token')
  @HttpCode(201)
  token(@CurrentUser('id') userId: string, @Body() dto: RegisterPushTokenDto) {
    return this.notifications.registerToken(userId, dto);
  }
}
