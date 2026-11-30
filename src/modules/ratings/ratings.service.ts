import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApplicationStatus, NotificationType } from '../../common/enums';
import { paginate } from '../../common/pagination.dto';
import { Application, ChatThread, Job, Rating, User } from '../../database/entities';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateRatingDto, RatingsQueryDto } from './dto/ratings.dto';

@Injectable()
export class RatingsService {
  constructor(
    @InjectRepository(Rating) private readonly ratings: Repository<Rating>,
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
    @InjectRepository(Application) private readonly applications: Repository<Application>,
    @InjectRepository(ChatThread) private readonly threads: Repository<ChatThread>,
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly notifications: NotificationsService,
  ) {}

  async create(raterId: string, dto: CreateRatingDto) {
    if (raterId === dto.rated_id) throw new BadRequestException('No puedes calificarte a ti mismo');

    if (!(await this.users.exists({ where: { id: dto.rated_id } }))) {
      throw new NotFoundException('Usuario calificado no encontrado');
    }

    if (dto.job_id) {
      const job = await this.jobs.findOne({ where: { id: dto.job_id } });
      if (!job) throw new NotFoundException('Empleo no encontrado');
      if (job.ownerId !== raterId && job.ownerId !== dto.rated_id) {
        throw new ForbiddenException('No participaste en este empleo');
      }

      const participated =
        (await this.applications.exists({
          where: { jobId: job.id, userId: dto.rated_id, status: ApplicationStatus.ACCEPTED },
        })) ||
        (await this.threads.exist({
          where: { jobId: job.id, candidateId: dto.rated_id, companyId: job.ownerId },
        }));
      if (!participated) throw new ForbiddenException('No hay relación con este empleo');
    }

    const duplicate = dto.job_id
      ? await this.ratings.exists({
          where: { raterId, ratedId: dto.rated_id, jobId: dto.job_id },
        })
      : false;
    if (duplicate) throw new ConflictException('Ya calificaste esta relación');

    const saved = await this.ratings.save(
      this.ratings.create({
        raterId,
        ratedId: dto.rated_id,
        jobId: dto.job_id,
        score: dto.score,
        comment: dto.comment,
      }),
    );

    await this.notifications.create(
      dto.rated_id,
      NotificationType.RATING,
      'Nueva calificación',
      `Recibiste ${dto.score}/5`,
      { rating_id: saved.id },
    );

    return this.serialize(saved);
  }

  async listForUser(userId: string, query: RatingsQueryDto) {
    const qb = this.ratings
      .createQueryBuilder('r')
      .where('r.ratedId = :userId', { userId })
      .orderBy('r.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    if (query.score) qb.andWhere('r.score = :score', { score: query.score });

    const [items, total] = await qb.getManyAndCount();
    return paginate(items.map((r) => this.serialize(r)), query.page, query.limit, total);
  }

  private serialize(r: Rating) {
    return {
      id: r.id,
      rater_id: r.raterId,
      rated_id: r.ratedId,
      job_id: r.jobId,
      score: Number(r.score),
      comment: r.comment,
      created_at: r.createdAt.toISOString(),
    };
  }
}
