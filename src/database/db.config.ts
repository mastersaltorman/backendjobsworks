import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ALL_ENTITIES } from './entities';

/**
 * Configuración de base de datos.
 *
 * - Con `DATABASE_URL` usa PostgreSQL (Neon, Supabase, RDS, etc.).
 * - Sin `DATABASE_URL` usa SQLite embebido (`sql.js`), el modo local.
 *
 * El modo local no necesita servicios externos. Vercel sí requiere una base
 * persistente porque el filesystem de las Functions es efímero.
 */
export function buildDataSourceOptions(env: NodeJS.ProcessEnv = process.env): TypeOrmModuleOptions {
  const databaseUrl = env.DATABASE_URL?.trim();
  const synchronize = env.DB_SYNCHRONIZE !== 'false';

  if (databaseUrl) {
    return {
      type: 'postgres',
      url: databaseUrl,
      // Neon y la mayoría de Postgres gestionados usan TLS. DB_SSL=false para Postgres local.
      ssl: env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
      // Neon soporta gen_random_uuid() sin depender de uuid-ossp.
      uuidExtension: 'pgcrypto',
      entities: ALL_ENTITIES,
      synchronize,
      retryAttempts: 3,
      retryDelay: 1000,
      extra: {
        // Pool pequeño: cada instancia serverless abre su propia conexión.
        max: Number(env.DB_POOL_MAX ?? 3),
        idleTimeoutMillis: 10_000,
        connectionTimeoutMillis: Number(env.DB_CONNECT_TIMEOUT_MS ?? 10_000),
      },
    };
  }

  if (env.VERCEL) {
    throw new Error(
      'DATABASE_URL es obligatoria en Vercel: SQLite local no persiste en el filesystem serverless. ' +
        'Configurá una base PostgreSQL (por ejemplo Neon) en las variables de entorno del proyecto.',
    );
  }

  return {
    type: 'sqljs',
    location: env.SQLITE_PATH ?? './chambaya.sqlite',
    autoSave: true,
    entities: ALL_ENTITIES,
    synchronize,
  };
}
