import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as argon2 from 'argon2';
import { createHash, randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { UserRole } from '../../common/enums';
import {
  AuditLog,
  OauthAccount,
  PasswordResetToken,
  RefreshSession,
  User,
} from '../../database/entities';
import {
  ForgotPasswordDto,
  LoginDto,
  OAuthDto,
  RegisterDto,
  RefreshDto,
  ResetPasswordDto,
} from './dto/auth.dto';

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
}

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(RefreshSession) private readonly sessions: Repository<RefreshSession>,
    @InjectRepository(OauthAccount) private readonly oauthAccounts: Repository<OauthAccount>,
    @InjectRepository(PasswordResetToken) private readonly resets: Repository<PasswordResetToken>,
    @InjectRepository(AuditLog) private readonly audit: Repository<AuditLog>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto, ip?: string): Promise<TokenPair> {
    if (dto.role === UserRole.DELIVERY && !dto.vehicle_type) {
      throw new BadRequestException('delivery requiere vehicle_type');
    }
    if (dto.role === UserRole.ADMIN) {
      throw new BadRequestException('El rol admin no se asigna desde el registro');
    }

    const email = dto.email.toLowerCase().trim();
    if (await this.users.exist({ where: { email } })) {
      throw new ConflictException('El correo ya está registrado');
    }

    const user = await this.users.save(
      this.users.create({
        name: dto.name,
        email,
        phone: dto.phone,
        passwordHash: await argon2.hash(dto.password),
        role: dto.role,
        vehicleType: dto.vehicle_type,
        vehiclePlate: dto.vehicle_plate,
      }),
    );

    await this.writeAudit(user.id, 'auth.register', 'users', user.id, ip);
    return this.issueTokens(user.id, user.role, randomUUID());
  }

  async login(dto: LoginDto, ip?: string): Promise<TokenPair> {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('LOWER(u.email) = :email', { email: dto.email.toLowerCase().trim() })
      .andWhere('u.deletedAt IS NULL')
      .getOne();

    if (!user?.passwordHash || !(await argon2.verify(user.passwordHash, dto.password))) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    await this.writeAudit(user.id, 'auth.login', 'users', user.id, ip);
    return this.issueTokens(user.id, user.role, randomUUID());
  }

  async refresh(dto: RefreshDto): Promise<TokenPair> {
    const tokenHash = this.hash(dto.refresh_token);
    const session = await this.sessions.findOne({ where: { tokenHash } });

    if (!session) throw new UnauthorizedException('Refresh token inválido');

    if (session.revokedAt || session.expiresAt.getTime() < Date.now()) {
      // Reuso de un token rotado: se invalida toda la familia.
      await this.sessions.update(
        { familyId: session.familyId },
        { revokedAt: new Date() },
      );
      throw new UnauthorizedException('Refresh token reutilizado; sesión revocada');
    }

    const user = await this.users.findOne({ where: { id: session.userId } });
    if (!user || user.deletedAt) throw new UnauthorizedException('Usuario no disponible');

    const newId = randomUUID();
    await this.sessions.update(
      { id: session.id },
      { revokedAt: new Date(), replacedBy: newId },
    );

    return this.issueTokens(user.id, user.role, session.familyId, newId);
  }

  async logout(dto: RefreshDto): Promise<{ revoked: boolean }> {
    const result = await this.sessions.update(
      { tokenHash: this.hash(dto.refresh_token), revokedAt: null as unknown as Date },
      { revokedAt: new Date() },
    );
    return { revoked: (result.affected ?? 0) > 0 };
  }

  async loginWithOAuth(dto: OAuthDto): Promise<TokenPair> {
    const account = await this.oauthAccounts.findOne({
      where: { provider: dto.provider, providerId: dto.provider_id },
    });

    let user: User;
    if (account) {
      user = await this.users.findOneOrFail({ where: { id: account.userId } });
    } else {
      const email = dto.email.toLowerCase().trim();
      user =
        (await this.users.findOne({ where: { email } })) ??
        (await this.users.save(
          this.users.create({
            name: dto.name ?? email.split('@')[0],
            email,
            role: UserRole.CANDIDATE,
          }),
        ));
      await this.oauthAccounts.save(
        this.oauthAccounts.create({
          provider: dto.provider,
          providerId: dto.provider_id,
          userId: user.id,
          email,
        }),
      );
    }

    return this.issueTokens(user.id, user.role, randomUUID());
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ accepted: boolean }> {
    const user = await this.users.findOne({
      where: { email: dto.email.toLowerCase().trim() },
    });
    if (user) {
      const token = `${randomUUID()}${randomUUID()}`;
      const ttlMinutes = Number(this.config.get('JWT_RESET_TTL')?.replace(/\D/g, '') ?? 30);
      await this.resets.save(
        this.resets.create({
          userId: user.id,
          tokenHash: this.hash(token),
          expiresAt: new Date(Date.now() + ttlMinutes * 60_000),
        }),
      );
      // TODO: enviar `token` por SMTP/FCM de acuerdo al canal verificado.
    }
    return { accepted: true }; // no revelar si el correo existe
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ updated: boolean }> {
    const record = await this.resets.findOne({
      where: { tokenHash: this.hash(dto.token), usedAt: null as unknown as Date },
    });
    if (!record || record.expiresAt.getTime() < Date.now()) {
      throw new BadRequestException('Token inválido o expirado');
    }

    await this.users.update(record.userId, {
      passwordHash: await argon2.hash(dto.password),
    });
    await this.resets.update(record.id, { usedAt: new Date() });
    await this.sessions.update({ userId: record.userId }, { revokedAt: new Date() });
    return { updated: true };
  }

  private async issueTokens(
    userId: string,
    role: UserRole,
    familyId: string,
    forcedId?: string,
  ): Promise<TokenPair> {
    const accessToken = this.jwt.sign(
      { sub: userId, role },
      {
        secret: this.config.get<string>('JWT_SECRET'),
        expiresIn: this.config.get<string>('JWT_ACCESS_TTL') as any,
      },
    );

    const refreshToken = `${randomUUID()}${randomUUID()}`;
    const sessionId = forcedId ?? randomUUID();
    const ttl = this.config.get<string>('JWT_REFRESH_TTL') ?? '7d';
    const days = Number(ttl.replace(/\D/g, '')) || 7;

    await this.sessions.save(
      this.sessions.create({
        id: sessionId,
        userId,
        familyId,
        tokenHash: this.hash(refreshToken),
        expiresAt: new Date(Date.now() + days * 86_400_000),
      }),
    );

    return { access_token: accessToken, refresh_token: refreshToken, token_type: 'Bearer' };
  }

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async writeAudit(
    actorId: string,
    action: string,
    targetType: string,
    targetId: string,
    ip?: string,
  ): Promise<void> {
    await this.audit.save(
      this.audit.create({ actorId, action, targetType, targetId, meta: {}, ip: ip ?? null }),
    );
  }
}
