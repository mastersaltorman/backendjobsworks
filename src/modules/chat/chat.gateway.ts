import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { IsString } from 'class-validator';
import { apiPrefix } from '../../common/api-prefix';
import { corsCredentials, corsOriginOption } from '../../common/cors';
import { ChatService } from './chat.service';

class SocketMessageDto {
  @IsString() thread_id: string;
  @IsString() text: string;
}

class SocketJoinDto {
  @IsString() thread_id: string;
}

const socketOrigin = corsOriginOption();

@WebSocketGateway({
  namespace: `/${apiPrefix()}/ws/chat`,
  cors: {
    origin: socketOrigin,
    credentials: corsCredentials(socketOrigin),
  },
})
export class ChatGateway implements OnGatewayConnection {
  @WebSocketServer() server: Server;

  constructor(
    private readonly chat: ChatService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const header = client.handshake.headers.authorization;
      const token = client.handshake.auth?.token ?? header?.replace(/^Bearer\s+/i, '');
      if (!token) throw new Error('token ausente');

      const payload = this.jwt.verify<{ sub: string; role: string }>(token, {
        secret: this.config.get<string>('JWT_SECRET'),
      });
      client.data.userId = payload.sub;
      client.join(`user:${payload.sub}`);
      client.emit('ready', { user_id: payload.sub });
    } catch {
      client.emit('unauthorized', { message: 'Token inválido' });
      client.disconnect(true);
    }
  }

  @SubscribeMessage('thread:join')
  async joinThread(client: Socket, payload: SocketJoinDto) {
    const userId = client.data.userId as string;
    if (!(await this.chat.isParticipant(userId, payload.thread_id))) {
      return { ok: false, error: 'forbidden' };
    }
    await client.join(`thread:${payload.thread_id}`);
    return { ok: true };
  }

  @SubscribeMessage('message:send')
  async sendMessage(client: Socket, payload: SocketMessageDto) {
    const userId = client.data.userId as string;
    const message = await this.chat.sendMessage(userId, payload.thread_id, payload.text);
    this.server.to(`thread:${payload.thread_id}`).emit('message:new', message);
    client.emit('message:ack', { id: message.id, thread_id: message.thread_id });
    return message;
  }

  @SubscribeMessage('message:read')
  async readMessages(client: Socket, payload: SocketJoinDto) {
    const userId = client.data.userId as string;
    const result = await this.chat.markRead(userId, payload.thread_id);
    this.server.to(`thread:${payload.thread_id}`).emit('message:read', {
      thread_id: payload.thread_id,
      user_id: userId,
    });
    return result;
  }

  @SubscribeMessage('typing')
  typing(client: Socket, payload: SocketJoinDto & { typing: boolean }) {
    const userId = client.data.userId as string;
    client.to(`thread:${payload.thread_id}`).emit('typing', {
      thread_id: payload.thread_id,
      user_id: userId,
      typing: Boolean(payload.typing),
    });
    return { ok: true };
  }
}
