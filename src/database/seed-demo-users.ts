import 'dotenv/config';
import * as argon2 from 'argon2';
import { DataSource, DataSourceOptions } from 'typeorm';
import { UserRole, VehicleType } from '../common/enums';
import { buildDataSourceOptions } from './db.config';
import { Plan, User } from './entities';

/**
 * Resetea los usuarios (y los datos asociados) y crea una cuenta demo por cada
 * tipo de cuenta de la app. Pensado para el prototipo: el registro público quedó
 * deshabilitado en la app, así que estas son las cuentas de acceso.
 *
 * Uso:
 *   npm run seed:demo
 *   DEMO_PASSWORD=OtraClave123 npm run seed:demo
 *
 * Contra producción/Vercel exige `--force` de forma explícita.
 */

const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? 'Chamba123!';

const DEMO_USERS = [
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

async function run(): Promise<void> {
  const isDeployed = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  if (isDeployed && !process.argv.includes('--force')) {
    throw new Error(
      'Esto borra usuarios y datos asociados. Contra producción ejecutá con --force si es intencional.',
    );
  }

  const dataSource = new DataSource({
    ...buildDataSourceOptions(),
    synchronize: true,
  } as DataSourceOptions);

  await dataSource.initialize();
  try {
    // Borra todo excepto los planes: usuarios, jobs, postulaciones, chats, etc.
    for (const meta of dataSource.entityMetadatas) {
      if (meta.target === Plan) continue;
      await dataSource.getRepository(meta.target).clear();
    }

    const users = dataSource.getRepository(User);
    const passwordHash = await argon2.hash(DEMO_PASSWORD);

    for (const demo of DEMO_USERS) {
      await users.save(
        users.create({
          ...demo,
          email: demo.email.toLowerCase(),
          passwordHash,
          emailVerifiedAt: new Date(),
          available: true,
        }),
      );
    }

    console.log(`\nBase ${dataSource.options.type} lista. Usuarios demo:\n`);
    for (const demo of DEMO_USERS) {
      console.log(`  ${demo.role.padEnd(10)} ${demo.email.padEnd(26)} ${DEMO_PASSWORD}`);
    }
    console.log('');
  } finally {
    await dataSource.destroy();
  }
}

run().catch((error) => {
  console.error('Error creando usuarios demo:', error);
  process.exitCode = 1;
});
