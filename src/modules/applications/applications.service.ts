import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ApplicationStatus, JobStatus, JobType, NotificationType } from '../../common/enums';
import { paginate } from '../../common/pagination.dto';
import { Application, Job } from '../../database/entities';
import { NotificationsService } from '../notifications/notifications.service';
import { ApplyDto, ApplicationsQueryDto, UpdateStatusDto } from './dto/applications.dto';

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(Application) private readonly applications: Repository<Application>,
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
    private readonly notifications: NotificationsService,
  ) {}

  async apply(userId: string, jobId: string, dto: ApplyDto, role: string) {
    const job = await this.jobs.findOne({ where: { id: jobId, deletedAt: null } });
    if (!job || job.status !== JobStatus.ACTIVE) {
      throw new NotFoundException('Empleo no disponible');
    }
    if (job.ownerId === userId) throw new BadRequestException('No puedes postularte a tu propio empleo');
    if (role === 'delivery' && job.type !== JobType.HOME_SERVICE) {
      throw new ForbiddenException('El rol delivery solo puede postularse a servicios a domicilio');
    }
    if (role === 'business' || role === 'admin') {
      throw new ForbiddenException('Este rol no puede postularse');
    }

    const existing = await this.applications.exists({ where: { jobId, userId } });
    if (existing) throw new ConflictException('Ya te postulaste a este empleo');

    const saved = await this.applications.save(
      this.applications.create({
        jobId,
        userId,
        coverLetter: dto.cover_letter,
        cvUrl: dto.cv_url,
      }),
    );

    await this.notifications.create(
      job.ownerId,
      NotificationType.NEW_APPLICATION,
      'Nueva postulación',
      `${job.title} tiene una nueva postulación`,
      { job_id: jobId, application_id: saved.id },
    );

    return this.serialize(saved);
  }

  async findMine(userId: string, query: ApplicationsQueryDto) {
    const qb = this.applications
      .createQueryBuilder('a')
      .where('a.userId = :userId', { userId })
      .orderBy('a.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    if (query.status) qb.andWhere('a.status = :status', { status: query.status });

    const [items, total] = await qb.getManyAndCount();
    const jobIds = [...new Set(items.map((a) => a.jobId))];
    const jobs = jobIds.length ? await this.jobs.findBy({ id: In(jobIds) }) : [];
    const jobsById = new Map(jobs.map((job) => [job.id, job]));
    return paginate(
      items.map((a) => this.serialize(a, jobsById.get(a.jobId))),
      query.page,
      query.limit,
      total,
    );
  }

  async findForJob(jobId: string, ownerId: string, query: ApplicationsQueryDto) {
    await this.ownedJob(jobId, ownerId);
    const qb = this.applications
      .createQueryBuilder('a')
      .where('a.jobId = :jobId', { jobId })
      .orderBy('a.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    if (query.status) qb.andWhere('a.status = :status', { status: query.status });

    const [items, total] = await qb.getManyAndCount();
    return paginate(items.map((a) => this.serialize(a)), query.page, query.limit, total);
  }

  async updateStatus(id: string, ownerId: string, dto: UpdateStatusDto) {
    const application = await this.applications.findOne({ where: { id } });
    if (!application) throw new NotFoundException('Postulación no encontrada');
    await this.ownedJob(application.jobId, ownerId);

    await this.applications.update(id, { status: dto.status });
    await this.notifications.create(
      application.userId,
      NotificationType.STATUS_CHANGE,
      'Estado de tu postulación',
      `Tu postulación pasó a ${dto.status}`,
      { application_id: id, job_id: application.jobId, status: dto.status },
    );

    return this.serialize({ ...application, status: dto.status });
  }

  private async ownedJob(jobId: string, ownerId: string): Promise<Job> {
    const job = await this.jobs.findOne({ where: { id: jobId, deletedAt: null } });
    if (!job) throw new NotFoundException('Empleo no encontrado');
    if (job.ownerId !== ownerId) throw new ForbiddenException('No eres el dueño de este empleo');
    return job;
  }

  private serialize(a: Application, job?: Job) {
    return {
      id: a.id,
      job_id: a.jobId,
      user_id: a.userId,
      status: a.status,
      cover_letter: a.coverLetter,
      cv_url: a.cvUrl,
      job: job
        ? {
            id: job.id,
            title: job.title,
            company: job.company,
            location: job.location,
          }
        : null,
      created_at: a.createdAt.toISOString(),
      updated_at: a.updatedAt.toISOString(),
    };
  }
}
