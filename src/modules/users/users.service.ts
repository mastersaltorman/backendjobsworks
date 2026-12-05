import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserRole } from '../../common/enums';
import { paginate } from '../../common/pagination.dto';
import { RefreshSession, Rating, Skill, User } from '../../database/entities';
import { DEMO_USER_IDS } from '../../database/seed';
import { RatingsQueryDto, UpdateAvailabilityDto, UpdateUserDto } from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(Skill) private readonly skills: Repository<Skill>,
    @InjectRepository(Rating) private readonly ratings: Repository<Rating>,
    @InjectRepository(RefreshSession) private readonly sessions: Repository<RefreshSession>,
  ) {}

  async me(userId: string): Promise<Record<string, unknown>> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return this.serialize(user, true);
  }

  async updateMe(userId: string, dto: UpdateUserDto): Promise<Record<string, unknown>> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');

    if (dto.vehicle_type && user.role !== UserRole.DELIVERY) {
      throw new BadRequestException('vehicle_type solo aplica al rol delivery');
    }

    const patch: Partial<User> = {};
    if (dto.name !== undefined) patch.name = dto.name;
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.phone !== undefined) patch.phone = dto.phone;
    if (dto.bio !== undefined) patch.bio = dto.bio;
    if (dto.location !== undefined) patch.location = dto.location;
    if (dto.lat !== undefined) patch.lat = dto.lat;
    if (dto.lng !== undefined) patch.lng = dto.lng;
    if (dto.avatar_url !== undefined) patch.avatarUrl = dto.avatar_url;
    if (dto.experience_years !== undefined) patch.experienceYears = dto.experience_years;
    if (dto.vehicle_type !== undefined) patch.vehicleType = dto.vehicle_type;
    if (dto.vehicle_plate !== undefined) patch.vehiclePlate = dto.vehicle_plate;

    if (Object.keys(patch).length) await this.users.update(userId, patch);
    if (dto.skills) await this.replaceSkills(userId, dto.skills);

    return this.me(userId);
  }

  async updateAvailability(userId: string, dto: UpdateAvailabilityDto): Promise<{ available: boolean }> {
    await this.users.update(userId, { available: dto.available });
    return { available: dto.available };
  }

  async findPublic(id: string): Promise<Record<string, unknown>> {
    const user = await this.users.findOne({ where: { id } });
    if (!user || user.deletedAt) throw new NotFoundException('Usuario no encontrado');
    return this.serialize(user, false);
  }

  async findRatings(id: string, query: RatingsQueryDto) {
    const qb = this.ratings
      .createQueryBuilder('r')
      .where('r.ratedId = :id', { id })
      .orderBy('r.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit);
    if (query.score) qb.andWhere('r.score = :score', { score: query.score });

    const [items, total] = await qb.getManyAndCount();
    return paginate(
      items.map((r) => ({
        id: r.id,
        rater_id: r.raterId,
        rated_id: r.ratedId,
        job_id: r.jobId,
        score: Number(r.score),
        comment: r.comment,
        created_at: r.createdAt.toISOString(),
      })),
      query.page,
      query.limit,
      total,
    );
  }

  async softDelete(userId: string): Promise<{ deleted: boolean }> {
    const demoIds: string[] = Object.values(DEMO_USER_IDS);
    if (demoIds.includes(userId)) {
      throw new ForbiddenException('Las cuentas demo no se pueden eliminar.');
    }
    const anon = `usuario-${userId.slice(0, 8)}`;
    await this.users.update(userId, {
      name: anon,
      email: `${anon}@deleted.local`,
      phone: null,
      bio: null,
      avatarUrl: null,
      available: false,
    });
    await this.sessions.update({ userId }, { revokedAt: new Date() });
    await this.users.softDelete(userId);
    return { deleted: true };
  }

  private async replaceSkills(userId: string, names: string[]): Promise<void> {
    const unique = [...new Set(names.map((n) => n.trim()).filter(Boolean))].slice(0, 30);
    await this.skills.delete({ userId });
    if (unique.length) {
      await this.skills.save(
        unique.map((name) => this.skills.create({ userId, name })),
      );
    }
  }

  private async serialize(user: User, includePrivate: boolean): Promise<Record<string, unknown>> {
    const skills = await this.skills.find({ where: { userId: user.id }, select: ['name'] });
    const rating = await this.ratings
      .createQueryBuilder('r')
      .select('COALESCE(AVG(r.score), 0)', 'avg')
      .where('r.ratedId = :id', { id: user.id })
      .getRawOne<{ avg: string }>();

    const base: Record<string, unknown> = {
      id: user.id,
      name: user.name,
      title: user.title,
      bio: user.bio,
      avatar_url: user.avatarUrl,
      location: user.location,
      // La posición ajena se publica con 3 decimales (~100 m).
      lat: user.lat == null ? null : Number(user.lat.toFixed(3)),
      lng: user.lng == null ? null : Number(user.lng.toFixed(3)),
      role: user.role,
      vehicle_type: user.vehicleType,
      skills: skills.map((s) => s.name),
      experience_years: user.experienceYears,
      available: user.available,
      vip: user.vip,
      rating: Number(rating?.avg ?? 0),
      created_at: user.createdAt.toISOString(),
    };

    if (includePrivate) {
      base.email = user.email;
      base.phone = user.phone;
      base.vehicle_plate = user.vehiclePlate;
      base.email_verified_at = user.emailVerifiedAt?.toISOString() ?? null;
    }
    return base;
  }
}
