import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { NotificationType } from '../../common/enums';
import { paginate } from '../../common/pagination.dto';
import { ChatThread, Job, Message, ThreadParticipant, User } from '../../database/entities';
import { NotificationsService } from '../notifications/notifications.service';
import { QueryMessagesDto } from './dto/chat.dto';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(ChatThread) private readonly threads: Repository<ChatThread>,
    @InjectRepository(ThreadParticipant) private readonly participants: Repository<ThreadParticipant>,
    @InjectRepository(Message) private readonly messages: Repository<Message>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
    private readonly notifications: NotificationsService,
  ) {}

  async getThreads(userId: string, query: { page: number; limit: number }) {
    const qb = this.threads
      .createQueryBuilder('t')
      .innerJoinAndSelect(
        ThreadParticipant,
        'p',
        'p.threadId = t.id AND p.userId = :userId',
        { userId },
      )
      .addSelect('p.unreadCount', 'unread_count')
      .orderBy('t.updatedAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);

    const { entities, raw } = await qb.getRawAndEntities();
    const total = await qb.getCount();

    const otherIds = entities.map((t) => (t.candidateId === userId ? t.companyId : t.candidateId));
    const jobIds = entities.map((t) => t.jobId).filter((id): id is string => !!id);
    const [users, jobs] = await Promise.all([
      otherIds.length ? this.users.findBy({ id: In(otherIds) }) : Promise.resolve([]),
      jobIds.length ? this.jobs.findBy({ id: In(jobIds) }) : Promise.resolve([]),
    ]);
    const usersById = new Map(users.map((u) => [u.id, u]));
    const jobsById = new Map(jobs.map((j) => [j.id, j]));

    return paginate(
      entities.map((t, i) => {
        const otherId = t.candidateId === userId ? t.companyId : t.candidateId;
        const other = usersById.get(otherId);
        const job = t.jobId ? jobsById.get(t.jobId) : undefined;
        return {
          id: t.id,
          job_id: t.jobId,
          candidate_id: t.candidateId,
          company_id: t.companyId,
          other_id: otherId,
          name: other?.name ?? 'Conversación',
          role: job?.company ?? other?.title ?? (other?.role === 'business' ? 'Empresa' : 'Candidato'),
          avatar_url: other?.avatarUrl ?? null,
          last_message: t.lastMessage,
          unread_count: Number(raw[i]?.unread_count ?? 0),
          updated_at: t.updatedAt.toISOString(),
        };
      }),
      query.page,
      query.limit,
      total,
    );
  }

  async getMessages(userId: string, threadId: string, query: QueryMessagesDto) {
    await this.assertParticipant(userId, threadId);

    const qb = this.messages
      .createQueryBuilder('m')
      .where('m.threadId = :threadId', { threadId })
      .andWhere('m.deletedAt IS NULL')
      .orderBy('m.createdAt', 'DESC')
      .take(query.limit);
    if (query.before) qb.andWhere('m.createdAt < :before', { before: query.before });

    const items = await qb.getMany();
    return paginate(
      items.reverse().map((m) => this.serializeMessage(m, userId)),
      query.page,
      query.limit,
      items.length,
    );
  }

  async sendMessage(userId: string, threadId: string, text: string) {
    await this.assertParticipant(userId, threadId);
    const trimmed = text.trim();
    if (!trimmed) throw new ForbiddenException('El mensaje no puede estar vacío');

    const message = await this.messages.save(
      this.messages.create({ threadId, senderId: userId, text: trimmed }),
    );

    await this.threads.update(threadId, { lastMessage: trimmed, updatedAt: new Date() });
    await this.participants
      .createQueryBuilder()
      .update(ThreadParticipant)
      .set({ unreadCount: () => 'unread_count + 1' })
      .where('threadId = :threadId AND userId <> :userId', { threadId, userId })
      .execute();

    const thread = await this.threads.findOne({ where: { id: threadId } });
    if (thread) {
      const recipient = thread.candidateId === userId ? thread.companyId : thread.candidateId;
      await this.notifications.create(
        recipient,
        NotificationType.NEW_MESSAGE,
        'Nuevo mensaje',
        trimmed.slice(0, 120),
        { thread_id: threadId, message_id: message.id },
      );
    }

    return this.serializeMessage(message, userId);
  }

  async markRead(userId: string, threadId: string): Promise<{ read: boolean }> {
    await this.assertParticipant(userId, threadId);
    const now = new Date();
    await this.participants.update(
      { threadId, userId },
      { unreadCount: 0, lastReadAt: now },
    );
    await this.messages
      .createQueryBuilder()
      .update(Message)
      .set({ readAt: now })
      .where('threadId = :threadId AND senderId <> :userId AND readAt IS NULL', {
        threadId,
        userId,
      })
      .execute();
    return { read: true };
  }

  async isParticipant(userId: string, threadId: string): Promise<boolean> {
    return (await this.participants.exist({ where: { threadId, userId } }));
  }

  async ensureThread(
    jobId: string,
    candidateId: string,
    companyId: string,
  ): Promise<ChatThread> {
    let thread = await this.threads.findOne({
      where: { jobId, candidateId, companyId },
    });
    if (!thread) {
      thread = await this.threads.save(
        this.threads.create({ jobId, candidateId, companyId }),
      );
      await this.participants.save([
        this.participants.create({ threadId: thread.id, userId: candidateId }),
        this.participants.create({ threadId: thread.id, userId: companyId }),
      ]);
    }
    return thread;
  }

  private async assertParticipant(userId: string, threadId: string): Promise<void> {
    const thread = await this.threads.findOne({ where: { id: threadId } });
    if (!thread) throw new NotFoundException('Hilo no encontrado');
    if (thread.candidateId !== userId && thread.companyId !== userId) {
      throw new ForbiddenException('No participas en este hilo');
    }
  }

  private serializeMessage(m: Message, userId?: string) {
    return {
      id: m.id,
      thread_id: m.threadId,
      sender_id: m.senderId,
      mine: userId != null ? m.senderId === userId : undefined,
      text: m.text,
      read_at: m.readAt?.toISOString() ?? null,
      created_at: m.createdAt.toISOString(),
    };
  }
}
