import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ALL_ENTITIES } from './entities';

/**
 * Configuración de base de datos.
 *
 * - Con `DATABASE_URL` usa PostgreSQL (cualquier proveedor gestionado).
 * - Sin `DATABASE_URL` usa SQLite nativo (`better-sqlite3`), que es la base de
 *   la demo. En local el archivo es `./chambaya.sqlite`; en Vercel va a `/tmp`
 *   (único directorio escribible en una Function) y se siembra en cada arranque.
 */
function sqliteOptions(location: string, synchronize: boolean): TypeOrmModuleOptions {
  return {
    type: 'better-sqlite3',
    database: location,
    entities: ALL_ENTITIES,
    synchronize,
  };
}

export function buildDataSourceOptions(env: NodeJS.ProcessEnv = process.env): TypeOrmModuleOptions {
  const databaseUrl = env.DATABASE_URL?.trim();
  const synchronize = env.DB_SYNCHRONIZE !== 'false';

  if (databaseUrl) {
    return {
      type: 'postgres',
      url: databaseUrl,
      // La mayoría de Postgres gestionados usan TLS. DB_SSL=false para Postgres local.
      ssl: env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
      // Postgres moderno soporta gen_random_uuid() sin depender de uuid-ossp.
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
    return sqliteOptions(env.SQLITE_PATH ?? '/tmp/chambaya.sqlite', synchronize);
  }

  return sqliteOptions(env.SQLITE_PATH ?? './chambaya.sqlite', synchronize);
}
