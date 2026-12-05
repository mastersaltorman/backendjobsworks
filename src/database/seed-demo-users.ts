import 'dotenv/config';
import { DataSource, DataSourceOptions } from 'typeorm';
import { buildDataSourceOptions } from './db.config';
import { Plan } from './entities';
import {
  DEMO_PASSWORD,
  DEMO_USERS,
  seedDemoApplications,
  seedDemoChat,
  seedDemoJobs,
  seedDemoSkills,
  seedDemoSubscription,
  seedDemoUsers,
  seedPlans,
} from './seed';

/**
 * Resetea los usuarios (y los datos asociados) y crea una cuenta demo por cada
 * tipo de cuenta de la app. Es el comando manual para volver al estado limpio;
 * en Vercel las cuentas se crean solas en el bootstrap (DatabaseSeeder).
 *
 * Uso:
 *   npm run seed:demo
 *   DEMO_PASSWORD=OtraClave123 npm run seed:demo
 *
 * Contra producción/Vercel exige `--force` de forma explícita.
 */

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

    await seedPlans(dataSource);
    await seedDemoUsers(dataSource);
    await seedDemoSkills(dataSource);
    await seedDemoJobs(dataSource);
    await seedDemoSubscription(dataSource);
    await seedDemoApplications(dataSource);
    await seedDemoChat(dataSource);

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
