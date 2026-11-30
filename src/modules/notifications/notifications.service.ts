import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationType } from '../../common/enums';
import { paginate } from '../../common/pagination.dto';
import { Notification, PushToken } from '../../database/entities';
import { NotificationsQueryDto, RegisterPushTokenDto } from './dto/notifications.dto';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(Notification) private readonly notifications: Repository<Notification>,
    @InjectRepository(PushToken) private readonly tokens: Repository<PushToken>,
    private readonly config: ConfigService,
  ) {}

  async create(
    userId: string,
    type: NotificationType,
    title: string,
    body?: string,
    data: Record<string, unknown> = {},
  ): Promise<Notification> {
    const saved = await this.notifications.save(
      this.notifications.create({ userId, type, title, body, data }),
    );
    await this.dispatchPush(userId, title, body, data);
    return saved;
  }

  async list(userId: string, query: NotificationsQueryDto) {
    const qb = this.notifications
      .createQueryBuilder('n')
      .where('n.userId = :userId', { userId })
      .orderBy('n.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    if (query.unread === true) qb.andWhere('n.readAt IS NULL');
    if (query.unread === false) qb.andWhere('n.readAt IS NOT NULL');

    const [items, total] = await qb.getManyAndCount();
    return paginate(
      items.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        data: n.data,
        read_at: n.readAt?.toISOString() ?? null,
        created_at: n.createdAt.toISOString(),
      })),
      query.page,
      query.limit,
      total,
    );
  }

  async markRead(userId: string, id: string): Promise<{ read: boolean }> {
    const notification = await this.notifications.findOne({ where: { id } });
    if (!notification) throw new NotFoundException('Notificación no encontrada');
    if (notification.userId !== userId) {
      throw new ForbiddenException('No puedes modificar esta notificación');
    }
    await this.notifications.update(id, { readAt: new Date() });
    return { read: true };
  }

  async markAll(userId: string): Promise<{ updated: number }> {
    const result = await this.notifications.update(
      { userId, readAt: null as unknown as Date },
      { readAt: new Date() },
    );
    return { updated: result.affected ?? 0 };
  }

  async registerToken(userId: string, dto: RegisterPushTokenDto): Promise<{ registered: boolean }> {
    await this.tokens.upsert(
      { userId, token: dto.token, platform: dto.platform },
      { conflictPaths: ['userId', 'token'] },
    );
    return { registered: true };
  }

  private async dispatchPush(
    userId: string,
    title: string,
    body?: string,
    data?: Record<string, unknown>,
  ): Promise<void> {
    const key = this.config.get<string>('FCM_SERVER_KEY');
    if (!key) return;
    const tokens = await this.tokens.find({ where: { userId }, select: ['token'] });
    if (!tokens.length) return;

    try {
      await fetch('https://fcm.googleapis.com/fcm/send', {
        method: 'POST',
        headers: {
          Authorization: `key=${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          registration_ids: tokens.map((t) => t.token),
          notification: { title, body: body ?? '' },
          data,
        }),
      });
    } catch {
      // Push es best-effort: la notificación in-app ya quedó persistida.
    }
  }
}
