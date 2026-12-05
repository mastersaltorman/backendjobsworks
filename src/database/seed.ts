import * as argon2 from 'argon2';
import { DataSource } from 'typeorm';
import { JobStatus, JobType, SubscriptionStatus, UserRole, VehicleType } from '../common/enums';
import { Job, Plan, Subscription, User } from './entities';

/**
 * IDs fijos de las cuentas demo.
 *
 * En Vercel cada instancia usa su propio SQLite efímero y siembra su propia
 * base. Si los IDs se generan al azar, un token emitido por una instancia
 * apunta a un usuario que no existe en otra y `/users/me` responde
 * "Usuario no encontrado". Con IDs fijos, todas las instancias reconocen la
 * misma cuenta aunque la base sea efímera.
 */
export const DEMO_USER_IDS = {
  candidate: 'c0a00000-0000-4000-8000-000000000001',
  business: 'c0a00000-0000-4000-8000-000000000002',
  delivery: 'c0a00000-0000-4000-8000-000000000003',
} as const;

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
    id: DEMO_USER_IDS.candidate,
    name: 'Candidato Demo',
    email: 'candidato@chambaya.com',
    role: UserRole.CANDIDATE,
    title: 'Candidato',
    location: 'Caracas',
    bio: 'Cuenta de demostración para el rol candidato.',
  },
  {
    id: DEMO_USER_IDS.business,
    name: 'Comercio Demo',
    email: 'comercio@chambaya.com',
    role: UserRole.BUSINESS,
    title: 'Comercio',
    location: 'Caracas',
    avatarUrl:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=600&q=70',
    bio: 'Cuenta de demostración para el rol comercio.',
  },
  {
    id: DEMO_USER_IDS.delivery,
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

/** Vacantes de ejemplo, con IDs fijos para que existan en toda instancia. */
export const DEMO_JOBS = [
  {
    id: 'c0a00000-0000-4000-8000-000000000101',
    ownerId: DEMO_USER_IDS.business,
    title: 'Asistente de tienda',
    company: 'Comercio Demo',
    location: 'Caracas, DC',
    lat: 10.4806,
    lng: -66.9036,
    type: JobType.ONSITE,
    category: 'Ventas',
    description:
      'Atiende clientes, repone mercancía y apoya el cierre de caja en una tienda de barrio.',
    requirements: ['Buena atención al público', 'Disponibilidad de tarde'],
    benefits: ['Pago semanal', 'Bono por metas'],
    salaryMin: 250,
    salaryMax: 400,
    urgent: true,
    isFeatured: true,
    ratingCache: 4.7,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000102',
    ownerId: DEMO_USER_IDS.business,
    title: 'Repartidor de pedidos',
    company: 'Comercio Demo',
    location: 'Caracas, DC',
    lat: 10.4806,
    lng: -66.9036,
    type: JobType.HOME_SERVICE,
    category: 'Logística',
    description:
      'Entrega pedidos en moto dentro de la ciudad. Se paga por entrega más base diaria.',
    requirements: ['Moto propia', 'Licencia vigente'],
    benefits: ['Combustible pagado', 'Horario flexible'],
    salaryMin: 300,
    salaryMax: 550,
    urgent: false,
    isFeatured: false,
    ratingCache: 4.5,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000103',
    ownerId: DEMO_USER_IDS.business,
    title: 'Atención al cliente (remoto)',
    company: 'Comercio Demo',
    location: 'Remoto',
    type: JobType.REMOTE,
    category: 'Servicio al cliente',
    description:
      'Responde consultas por chat y teléfono. Se trabaja desde casa con turnos rotativos.',
    requirements: ['Internet estable', 'Buena redacción'],
    benefits: ['Trabajo remoto', 'Capacitación pagada'],
    salaryMin: 350,
    salaryMax: 500,
    urgent: false,
    isFeatured: false,
    ratingCache: 4.6,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1556745757-8d76bdb6984b?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1556745757-8d76bdb6984b?auto=format&fit=crop&w=400&q=70',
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
    if (existing) {
      // Completar la foto del comercio demo en bases ya sembradas.
      const avatarUrl = (demo as { avatarUrl?: string }).avatarUrl;
      if (avatarUrl && !existing.avatarUrl) {
        existing.avatarUrl = avatarUrl;
        await users.save(existing);
      }
      continue;
    }

    // Si alguien eliminó la cuenta demo desde la app, quedó con email anónimo
    // y soft-deleted. Se restaura con su ID fijo para no dejar la demo sin rol.
    const deleted = await users.findOne({
      where: { id: demo.id },
      withDeleted: true,
    });
    if (deleted?.deletedAt) {
      await users.restore(demo.id);
      passwordHash ??= await argon2.hash(DEMO_PASSWORD);
      Object.assign(deleted, demo, {
        email,
        passwordHash,
        emailVerifiedAt: new Date(),
        available: true,
        deletedAt: null,
      });
      await users.save(deleted);
      created += 1;
      continue;
    }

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

/**
 * Crea las vacantes de ejemplo que falten. Idempotente.
 *
 * Sirven para que el rol candidato/repartidor vea ofertas desde el primer
 * arranque, incluso cuando Vercel levanta una instancia nueva con SQLite vacío.
 */
export async function seedDemoJobs(dataSource: DataSource): Promise<number> {
  const jobs = dataSource.getRepository(Job);
  let created = 0;

  for (const demo of DEMO_JOBS) {
    const existing = await jobs.findOne({ where: { id: demo.id } });
    if (existing) {
      // Completar imágenes de vacantes demo creadas antes de este cambio.
      let changed = false;
      const demoImage = (demo as { imageUrl?: string }).imageUrl;
      const demoLogo = (demo as { companyLogoUrl?: string }).companyLogoUrl;
      if (demoImage && !existing.imageUrl) {
        existing.imageUrl = demoImage;
        changed = true;
      }
      if (demoLogo && !existing.companyLogoUrl) {
        existing.companyLogoUrl = demoLogo;
        changed = true;
      }
      if (changed) await jobs.save(existing);
      continue;
    }

    try {
      await jobs.save(jobs.create({ ...demo }));
      created += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!/duplicate|unique/i.test(message)) throw error;
    }
  }

  return created;
}

/**
 * Da al comercio demo un plan con varias publicaciones.
 *
 * Las 3 vacantes de ejemplo cuentan como publicaciones activas del comercio.
 * Sin plan, `createJob` permite 1 y el botón "Publicar" fallaría con "límite
 * alcanzado" en una base recién sembrada. La suscripción es idempotente y con
 * ID fijo, igual que las cuentas.
 */
export async function seedDemoSubscription(dataSource: DataSource): Promise<boolean> {
  const subscriptions = dataSource.getRepository(Subscription);
  const plans = dataSource.getRepository(Plan);
  const id = 'c0a00000-0000-4000-8000-000000000201';

  const existing = await subscriptions.findOne({ where: { id } });
  if (existing) return false;

  const plan = await plans.findOne({ where: { name: 'Premium' } });
  if (!plan) return false;

  try {
    await subscriptions.save(
      subscriptions.create({
        id,
        userId: DEMO_USER_IDS.business,
        planId: plan.id,
        status: SubscriptionStatus.ACTIVE,
        provider: 'demo',
        currentPeriodEnd: new Date(Date.now() + 365 * 86_400_000),
      }),
    );
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (/duplicate|unique/i.test(message)) return false;
    throw error;
  }
}
