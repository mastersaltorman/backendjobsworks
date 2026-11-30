import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { UserRole } from './enums';

export const ROLES_KEY = 'roles';

/** Restringe el endpoint a los roles indicados. Requiere RolesGuard + JwtAuthGuard. */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

/** Inyecta el usuario del JWT (o un campo concreto, p. ej. @CurrentUser('id')). */
export const CurrentUser = createParamDecorator(
  (field: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<{ user?: Record<string, unknown> }>();
    const user = request.user;
    return field ? user?.[field] : user;
  },
);
