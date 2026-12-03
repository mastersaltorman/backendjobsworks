import 'dotenv/config';
import { DataSource, DataSourceOptions } from 'typeorm';
import { buildDataSourceOptions } from './db.config';
import { seedPlans } from './seed';

/**
 * Migración idempotente: crea/actualiza el esquema y siembra los planes.
 *
 * - Local: escribe en `SQLITE_PATH` (por defecto `./chambaya.sqlite`).
 * - Con `DATABASE_URL`: aplica el esquema en PostgreSQL (útil para una base remota
 *   antes del primer deploy: `npm run migrate`).
 */
async function run(): Promise<void> {
  const base = buildDataSourceOptions();
  const dataSource = new DataSource({
    ...base,
    synchronize: true,
    migrationsRun: false,
  } as DataSourceOptions);

  await dataSource.initialize();
  try {
    await seedPlans(dataSource);
    const type = dataSource.options.type;
    const target =
      type === 'postgres'
        ? 'PostgreSQL (DATABASE_URL)'
        : (dataSource.options as { database?: string }).database;
    console.log(`Base ${type} lista: ${target}`);
  } finally {
    await dataSource.destroy();
  }
}

run().catch((error) => {
  console.error('Error aplicando migración:', error);
  process.exitCode = 1;
});
