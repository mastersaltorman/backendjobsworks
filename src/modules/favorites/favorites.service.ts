import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { paginate, PaginationDto } from '../../common/pagination.dto';
import { Favorite, Job } from '../../database/entities';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite) private readonly favorites: Repository<Favorite>,
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
  ) {}

  async add(userId: string, jobId: string): Promise<{ saved: boolean }> {
    await this.assertJob(jobId);
    await this.favorites.upsert(
      { userId, jobId },
      { conflictPaths: ['userId', 'jobId'], skipUpdateIfNoValuesChanged: true },
    );
    return { saved: true };
  }

  async remove(userId: string, jobId: string): Promise<{ removed: boolean }> {
    const result = await this.favorites.delete({ userId, jobId });
    return { removed: (result.affected ?? 0) > 0 };
  }

  async list(userId: string, query: PaginationDto) {
    // Paginamos primero los favoritos y después traemos los jobs. Antes se
    // hacía un join con `orderBy('f.createdAt')` + `skip/take`, y TypeORM
    // generaba un subquery DISTINCT con el alias `f_created_at` que SQLite no
    // reconoce (500: no such column: distinctAlias.f_created_at).
    const [favorites, total] = await this.favorites.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });

    const ids = favorites.map((favorite) => favorite.jobId);
    if (!ids.length) return paginate([], query.page, query.limit, total);

    const jobs = await this.jobs.find({ where: { id: In(ids) } });
    const byId = new Map(jobs.map((job) => [job.id, job]));

    const items = favorites
      .map((favorite) => byId.get(favorite.jobId))
      .filter((job): job is Job => Boolean(job))
      .map((j) => ({
        id: j.id,
        title: j.title,
        company: j.company,
        company_logo_url: j.companyLogoUrl,
        location: j.location,
        type: j.type,
        category: j.category,
        salary_min: j.salaryMin == null ? null : Number(j.salaryMin),
        salary_max: j.salaryMax == null ? null : Number(j.salaryMax),
        currency: j.currency.trim(),
        urgent: j.urgent,
        rating: Number(j.ratingCache),
        posted_at: j.createdAt.toISOString(),
      }));

    return paginate(items, query.page, query.limit, total);
  }

  private async assertJob(jobId: string): Promise<void> {
    const job = await this.jobs.findOne({ where: { id: jobId, deletedAt: null } });
    if (!job) throw new NotFoundException('Empleo no encontrado');
  }
}
