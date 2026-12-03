import * as argon2 from 'argon2';
import { DataSource } from 'typeorm';
import { UserRole, VehicleType } from '../common/enums';
import { Plan, User } from './entities';

const PLANS = [
  {
    name: 'Básico',
    price: 0,
    currency: 'USD',
    maxPublications: 1,
    features: ['1 publicación activa', 'Chat básico'],
  },
  {
    name: 'Premium',
    price: 19.99,
    currency: 'USD',
    maxPublications: 10,
    features: ['10 publicaciones activas', 'Destacado 7 días', 'Búsqueda de candidatos'],
  },
  {
    name: 'Enterprise',
    price: 79.99,
    currency: 'USD',
    maxPublications: 100,
    features: ['Publicaciones ilimitadas', 'IA reclutador', 'Soporte prioritario'],
  },
];

/** Contraseña de las cuentas demo. Se puede cambiar con DEMO_PASSWORD. */
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? 'Chamba123!';

/** Una cuenta por tipo de cuenta de la app (prototipo sin registro público). */
export const DEMO_USERS = [
  {
    name: 'Candidato Demo',
    email: 'candidato@chambaya.com',
    role: UserRole.CANDIDATE,
    title: 'Candidato',
    location: 'Caracas',
    bio: 'Cuenta de demostración para el rol candidato.',
  },
  {
    name: 'Comercio Demo',
    email: 'comercio@chambaya.com',
    role: UserRole.BUSINESS,
    title: 'Comercio',
    location: 'Caracas',
    bio: 'Cuenta de demostración para el rol comercio.',
  },
  {
    name: 'Repartidor Demo',
    email: 'repartidor@chambaya.com',
    role: UserRole.DELIVERY,
    vehicleType: VehicleType.MOTORCYCLE,
    vehiclePlate: 'DEMO01',
    title: 'Repartidor',
    location: 'Caracas',
    bio: 'Cuenta de demostración para el rol repartidor.',
  },
];

/** Siembra idempotente de planes. Se usa en local y en el bootstrap de producción. */
export async function seedPlans(dataSource: DataSource): Promise<void> {
  const plans = dataSource.getRepository(Plan);
  for (const item of PLANS) {
    const existing = await plans.findOne({ where: { name: item.name } });
    if (!existing) await plans.save(plans.create({ ...item, isActive: true }));
  }
}

/**
 * Crea las cuentas demo que falten. No borra usuarios existentes.
 * Es idempotente y corre en el bootstrap (también en Vercel).
 */
export async function seedDemoUsers(dataSource: DataSource): Promise<number> {
  const users = dataSource.getRepository(User);
  let created = 0;
  let passwordHash: string | undefined;

  for (const demo of DEMO_USERS) {
    const email = demo.email.toLowerCase();
    const existing = await users.findOne({ where: { email } });
    if (existing) continue;

    passwordHash ??= await argon2.hash(DEMO_PASSWORD);

    try {
      await users.save(
        users.create({
          ...demo,
          email,
          passwordHash,
          emailVerifiedAt: new Date(),
          available: true,
        }),
      );
      created += 1;
    } catch (error) {
      // Carrera entre dos cold starts: si otro ya la creó, seguimos.
      const message = error instanceof Error ? error.message : String(error);
      if (!/duplicate|unique/i.test(message)) throw error;
    }
  }

  return created;
}
