import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SubscriptionStatus, UserRole } from '../../common/enums';
import { haversineMeters } from '../../common/geo';
import { paginate } from '../../common/pagination.dto';
import { Plan, Skill, Subscription, User } from '../../database/entities';
import { CandidateSearchDto, SubscribeDto } from './dto/business.dto';

@Injectable()
export class BusinessService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Skill) private readonly skills: Repository<Skill>,
    @InjectRepository(Plan) private readonly planRepo: Repository<Plan>,
    @InjectRepository(Subscription) private readonly subscriptions: Repository<Subscription>,
  ) {}

  async searchCandidates(query: CandidateSearchDto) {
    const qb = this.users
      .createQueryBuilder('u')
      .where('u.deletedAt IS NULL')
      .andWhere('u.available = true')
      .andWhere('u.role IN (:...roles)', {
        roles: [UserRole.CANDIDATE, UserRole.DELIVERY],
      });

    if (query.q) {
      qb.andWhere('(u.name LIKE :q OR u.title LIKE :q OR u.location LIKE :q)', {
        q: `%${query.q}%`,
      });
    }
    if (query.skill) {
      qb.andWhere(
        'EXISTS (SELECT 1 FROM skills s WHERE s.user_id = u.id AND s.name LIKE :skill)',
        { skill: `%${query.skill}%` },
      );
    }

    const useGeo = query.lat != null && query.lng != null;
    const radiusM = (query.radius ?? 10) * 1000;
    const rows = await qb.orderBy('u.experienceYears', 'DESC').getMany();

    const distances = new Map<string, number>();
    let items = rows;
    if (useGeo) {
      items = rows
        .filter((user) => user.lat != null && user.lng != null)
        .map((user) => ({
          user,
          distance: haversineMeters(query.lat, query.lng, user.lat, user.lng),
        }))
        .filter(({ distance }) => distance <= radiusM)
        .sort((a, b) => a.distance - b.distance)
        .map(({ user, distance }) => {
          distances.set(user.id, distance);
          return user;
        });
    }

    const total = items.length;
    const page = items.slice((query.page - 1) * query.limit, query.page * query.limit);
    const ids = page.map((u) => u.id);
    const skillRows = ids.length
      ? await this.skills
          .createQueryBuilder('s')
          .select(['s.userId', 's.name'])
          .where('s.userId IN (:...ids)', { ids })
          .getMany()
      : [];

    return paginate(
      page.map((u) => ({
        id: u.id,
        name: u.name,
        title: u.title,
        location: u.location,
        role: u.role,
        vehicle_type: u.vehicleType,
        avatar_url: u.avatarUrl,
        lat: u.lat == null ? null : Number(u.lat.toFixed(3)),
        lng: u.lng == null ? null : Number(u.lng.toFixed(3)),
        distance_m: useGeo ? distances.get(u.id) ?? null : null,
        experience_years: u.experienceYears,
        skills: skillRows.filter((s) => s.userId === u.id).map((s) => s.name),
        available: u.available,
      })),
      query.page,
      query.limit,
      total,
    );
  }

  async plans() {
    const rows = await this.planRepo.find({ where: { isActive: true }, order: { name: 'ASC' } });
    return rows.map((p) => ({
      id: p.id,
      name: p.name,
      // El precio todavía no está definido; la app muestra "A convenir".
      price: null,
      price_label: 'A convenir',
      currency: p.currency.trim(),
      max_publications: p.maxPublications,
      features: p.features,
    }));
  }

  async subscribe(userId: string, dto: SubscribeDto) {
    const plan = await this.planRepo.findOne({ where: { id: dto.plan_id, isActive: true } });
    if (!plan) throw new NotFoundException('Plan no encontrado');

    const current = await this.subscriptions.findOne({
      where: { userId, status: SubscriptionStatus.ACTIVE },
      order: { createdAt: 'DESC' },
    });
    if (current) await this.subscriptions.update(current.id, { status: SubscriptionStatus.CANCELED });

    const provider = dto.provider ?? 'manual';
    const subscription = await this.subscriptions.save(
      this.subscriptions.create({
        userId,
        planId: plan.id,
        provider,
        providerRef: provider === 'manual' ? `manual-${userId}-${Date.now()}` : null,
        currentPeriodEnd: new Date(Date.now() + 30 * 86_400_000),
      }),
    );

    return {
      id: subscription.id,
      user_id: subscription.userId,
      plan_id: subscription.planId,
      status: subscription.status,
      provider: subscription.provider,
      current_period_end: subscription.currentPeriodEnd?.toISOString() ?? null,
    };
  }

  async mySubscriptions(userId: string) {
    const rows = await this.subscriptions.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
    return rows.map((s) => ({
      id: s.id,
      plan_id: s.planId,
      status: s.status,
      provider: s.provider,
      current_period_end: s.currentPeriodEnd?.toISOString() ?? null,
    }));
  }
}
