import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { isEnvEnabled } from '../../common/env-flags';
import { ChatThread, Job, Message, ThreadParticipant, User } from '../../database/entities';
import { NotificationsModule } from '../notifications/notifications.module';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';

// En Vercel Functions no corre el adapter de Socket.IO de Nest. Ahí se usa REST
// (polling) con ENABLE_WEBSOCKETS=false; en local o en un servidor Node queda activo.
const realtimeEnabled = isEnvEnabled(process.env.ENABLE_WEBSOCKETS);

@Module({
  imports: [
    TypeOrmModule.forFeature([ChatThread, ThreadParticipant, Message, User, Job]),
    JwtModule.register({}),
    NotificationsModule,
  ],
  controllers: [ChatController],
  providers: [ChatService, ...(realtimeEnabled ? [ChatGateway] : [])],
  exports: [ChatService],
})
export class ChatModule {}
