import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { UserRole } from '../../common/enums';
import { User } from '../../database/entities';

export interface JwtPayload {
  sub: string;
  role: UserRole;
}

export interface AuthenticatedUser extends JwtPayload {
  id: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET'),
    });
  }

  /**
   * Un JWT firmado no alcanza: el usuario tiene que existir en ESTA base.
   * En Vercel cada instancia tiene su propio SQLite efímero y, si el token
   * viene de otra instancia, `sub` no existe aquí. Devolver 401 hace que la
   * app limpie la sesión y vuelva a iniciar sesión, en vez de mostrar
   * "Usuario no encontrado" en el perfil.
   */
  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    if (!payload?.sub) throw new UnauthorizedException('Sesión inválida');

    // findOne excluye por defecto los usuarios con deletedAt.
    const user = await this.users.findOne({ where: { id: payload.sub } });
    if (!user) throw new UnauthorizedException('Sesión inválida');

    return { id: user.id, sub: user.id, role: user.role };
  }
}
