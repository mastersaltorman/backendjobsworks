import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { haversineMeters } from '../../common/geo';
import { paginate } from '../../common/pagination.dto';
import { JobStatus, SubscriptionStatus } from '../../common/enums';
import {
  Job,
  JobSkill,
  JobTag,
  Plan,
  SearchOutbox,
  Skill,
  Subscription,
  User,
} from '../../database/entities';
import { CreateJobDto, QueryJobsDto } from './dto/jobs.dto';

@Injectable()
export class JobsService {
  constructor(
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
    @InjectRepository(JobTag) private readonly tags: Repository<JobTag>,
    @InjectRepository(JobSkill) private readonly jobSkills: Repository<JobSkill>,
    @InjectRepository(Skill) private readonly skills: Repository<Skill>,
    @InjectRepository(SearchOutbox) private readonly outbox: Repository<SearchOutbox>,
    @InjectRepository(Subscription) private readonly subscriptions: Repository<Subscription>,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async create(ownerId: string, dto: CreateJobDto): Promise<Record<string, unknown>> {
    await this.assertPublicationQuota(ownerId);

    // Si el negocio no adjunta una foto para la vacante, usamos su foto de
    // perfil. Así toda publicación muestra la imagen del comercio.
    const owner = await this.users.findOne({ where: { id: ownerId } });
    const ownerAvatar = owner?.avatarUrl?.trim() || undefined;

    const job = await this.jobs.save(
      this.jobs.create({
        ownerId,
        title: dto.title,
        company: dto.company,
        location: dto.location,
        lat: dto.lat,
        lng: dto.lng,
        salaryMin: dto.salary_min,
        salaryMax: dto.salary_max,
        currency: dto.currency ?? 'USD',
        type: dto.type,
        category: dto.category,
        description: dto.description,
        requirements: dto.requirements ?? [],
        benefits: dto.benefits ?? [],
        urgent: dto.urgent ?? false,
        imageUrl: dto.image_url?.trim() || ownerAvatar,
        companyLogoUrl: dto.company_logo_url?.trim() || ownerAvatar,
        isFeatured: dto.is_featured ?? false,
      }),
    );

    await this.replaceTags(job.id, dto.tags ?? []);
    await this.replaceSkills(job.id, ownerId, dto.skills ?? []);
    await this.enqueueSearchSync(job.id, 'upsert');
    return this.findOne(job.id);
  }

  async findAll(query: QueryJobsDto) {
    const qb = this.jobs.createQueryBuilder('j').where('j.deletedAt IS NULL');

    if (query.q) {
      qb.andWhere('(j.title LIKE :q OR j.company LIKE :q OR j.category LIKE :q)', {
        q: `%${query.q}%`,
      });
    }
    if (query.category) qb.andWhere('j.category = :category', { category: query.category });
    if (query.type) qb.andWhere('j.type = :type', { type: query.type });
    if (query.status) qb.andWhere('j.status = :status', { status: query.status });
    else qb.andWhere('j.status = :active', { active: JobStatus.ACTIVE });
    if (query.urgent !== undefined) qb.andWhere('j.urgent = :urgent', { urgent: query.urgent });

    const useGeo = query.lat != null && query.lng != null;
    const radiusM = (query.radius ?? 10) * 1000;
    const rows = await qb.orderBy('j.createdAt', 'DESC').getMany();

    const distances = new Map<string, number>();
    let items = rows;
    if (useGeo) {
      items = rows
        .filter((job) => job.lat != null && job.lng != null)
        .map((job) => ({
          job,
          distance: haversineMeters(query.lat, query.lng, job.lat, job.lng),
        }))
        .filter(({ distance }) => distance <= radiusM)
        .sort((a, b) => a.distance - b.distance)
        .map(({ job, distance }) => {
          distances.set(job.id, distance);
          return job;
        });
    }

    const total = items.length;
    const page = items.slice((query.page - 1) * query.limit, query.page * query.limit);
    const extras = await this.loadExtras(page.map((job) => job.id));

    return paginate(
      page.map((job) =>
        this.serialize(job, extras, useGeo ? distances.get(job.id) ?? null : null),
      ),
      query.page,
      query.limit,
      total,
    );
  }

  async findOne(id: string): Promise<Record<string, unknown>> {
    const job = await this.jobs.findOne({ where: { id, deletedAt: null } });
    if (!job) throw new NotFoundException('Empleo no encontrado');
    return this.serialize(job, await this.loadExtras([job.id]), null);
  }

  /** Vacantes publicadas por una cuenta (sin filtrar por status; sin borrados). */
  async findMine(ownerId: string): Promise<Array<Record<string, unknown>>> {
    const jobs = await this.jobs.find({
      where: { ownerId, deletedAt: null },
      order: { createdAt: 'DESC' },
    });
    const extras = await this.loadExtras(jobs.map((job) => job.id));
    return jobs.map((job) => this.serialize(job, extras, null));
  }

  async update(id: string, ownerId: string, dto: CreateJobDto): Promise<Record<string, unknown>> {
    const job = await this.ownedJob(id, ownerId);
    const patch: Partial<Job> = {};
    const fields: Array<[keyof CreateJobDto, keyof Job]> = [
      ['title', 'title'],
      ['company', 'company'],
      ['location', 'location'],
      ['lat', 'lat'],
      ['lng', 'lng'],
      ['salary_min', 'salaryMin'],
      ['salary_max', 'salaryMax'],
      ['currency', 'currency'],
      ['type', 'type'],
      ['category', 'category'],
      ['description', 'description'],
      ['requirements', 'requirements'],
      ['benefits', 'benefits'],
      ['urgent', 'urgent'],
      ['image_url', 'imageUrl'],
      ['company_logo_url', 'companyLogoUrl'],
      ['is_featured', 'isFeatured'],
    ];
    for (const [from, to] of fields) {
      if (dto[from] !== undefined) (patch as Record<string, unknown>)[to] = dto[from];
    }
    if (Object.keys(patch).length) await this.jobs.update(id, patch);
    if (dto.tags) await this.replaceTags(id, dto.tags);
    if (dto.skills) await this.replaceSkills(id, ownerId, dto.skills);
    await this.enqueueSearchSync(id, 'upsert');
    return this.findOne(id);
  }

  async remove(id: string, ownerId: string): Promise<{ deleted: boolean }> {
    await this.ownedJob(id, ownerId);
    await this.jobs.softDelete(id);
    await this.enqueueSearchSync(id, 'delete');
    return { deleted: true };
  }

  async suggest(q: string): Promise<Array<{ id: string; title: string; company: string }>> {
    const rows = await this.jobs
      .createQueryBuilder('j')
      .select(['j.id', 'j.title', 'j.company'])
      .where('j.deletedAt IS NULL')
      .andWhere('(j.title LIKE :q OR j.company LIKE :q)', { q: `%${q}%` })
      .orderBy('j.createdAt', 'DESC')
      .limit(8)
      .getMany();
    return rows.map((r) => ({ id: r.id, title: r.title, company: r.company }));
  }

  private async ownedJob(id: string, ownerId: string): Promise<Job> {
    const job = await this.jobs.findOne({ where: { id, deletedAt: null } });
    if (!job) throw new NotFoundException('Empleo no encontrado');
    if (job.ownerId !== ownerId) throw new ForbiddenException('No eres el dueño de este empleo');
    return job;
  }

  private async assertPublicationQuota(ownerId: string): Promise<void> {
    const sub = await this.subscriptions
      .createQueryBuilder('s')
      .innerJoin(Plan, 'p', 'p.id = s.planId')
      .select('p.max_publications', 'max_publications')
      .where('s.userId = :ownerId', { ownerId })
      .andWhere('s.status = :status', { status: SubscriptionStatus.ACTIVE })
      .orderBy('s.createdAt', 'DESC')
      .getRawOne<{ max_publications: string }>();

    // Sin suscripción: se permite 1 publicación de prueba.
    const max = sub ? Number(sub.max_publications) : 1;
    const active = await this.jobs.count({
      where: { ownerId, status: JobStatus.ACTIVE },
    });
    if (active >= max) {
      throw new ConflictException('Límite de publicaciones alcanzado; contrata un plan');
    }
  }

  private async replaceTags(jobId: string, names: string[]): Promise<void> {
    await this.tags.delete({ jobId });
    const unique = [...new Set(names.map((n) => n.trim()).filter(Boolean))].slice(0, 20);
    if (unique.length) {
      await this.tags.save(unique.map((tag) => this.tags.create({ jobId, tag })));
    }
  }

  private async replaceSkills(jobId: string, ownerId: string, names: string[]): Promise<void> {
    await this.jobSkills.delete({ jobId });
    const unique = [...new Set(names.map((n) => n.trim()).filter(Boolean))].slice(0, 20);
    for (const name of unique) {
      let skill = await this.skills.findOne({ where: { userId: ownerId, name } });
      if (!skill) skill = await this.skills.save(this.skills.create({ userId: ownerId, name }));
      await this.jobSkills.save(this.jobSkills.create({ jobId, skillId: skill.id }));
    }
  }

  private async loadExtras(ids: string[]): Promise<{
    tags: Map<string, string[]>;
    skills: Map<string, string[]>;
  }> {
    const tags = new Map<string, string[]>();
    const skills = new Map<string, string[]>();
    if (!ids.length) return { tags, skills };

    const tagRows = await this.tags
      .createQueryBuilder('t')
      .select(['t.jobId', 't.tag'])
      .where('t.jobId IN (:...ids)', { ids })
      .getMany();
    for (const row of tagRows) {
      tags.set(row.jobId, [...(tags.get(row.jobId) ?? []), row.tag]);
    }

    const skillRows = await this.jobSkills
      .createQueryBuilder('js')
      .innerJoin(Skill, 's', 's.id = js.skillId')
      .select('js.jobId', 'jobId')
      .addSelect('s.name', 'name')
      .where('js.jobId IN (:...ids)', { ids })
      .getRawMany<{ jobId: string; name: string }>();
    for (const row of skillRows) {
      skills.set(row.jobId, [...(skills.get(row.jobId) ?? []), row.name]);
    }
    return { tags, skills };
  }

  private serialize(
    job: Job,
    extras: { tags: Map<string, string[]>; skills: Map<string, string[]> },
    distance: number | null,
  ): Record<string, unknown> {
    return {
      id: job.id,
      owner_id: job.ownerId,
      title: job.title,
      company: job.company,
      company_logo_url: job.companyLogoUrl,
      location: job.location,
      lat: job.lat == null ? null : Number(job.lat.toFixed(3)),
      lng: job.lng == null ? null : Number(job.lng.toFixed(3)),
      distance_m: distance,
      salary_min: job.salaryMin == null ? null : Number(job.salaryMin),
      salary_max: job.salaryMax == null ? null : Number(job.salaryMax),
      currency: job.currency.trim(),
      type: job.type,
      category: job.category,
      description: job.description,
      requirements: job.requirements,
      benefits: job.benefits,
      tags: extras.tags.get(job.id) ?? [],
      skills: extras.skills.get(job.id) ?? [],
      urgent: job.urgent,
      status: job.status,
      image_url: job.imageUrl,
      is_featured: job.isFeatured,
      rating: Number(job.ratingCache),
      posted_at: job.createdAt.toISOString(),
      updated_at: job.updatedAt.toISOString(),
    };
  }

  private async enqueueSearchSync(entityId: string, op: 'upsert' | 'delete'): Promise<void> {
    await this.outbox.save(
      this.outbox.create({ entity: 'job', entityId, op }),
    );
  }
}
