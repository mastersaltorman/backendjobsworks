import { mkdirSync } from 'fs';
import { dirname, resolve } from 'path';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { isEnvEnabled } from '../common/env-flags';
import { isPathWritable, isServerlessRuntime } from '../common/runtime';
import { usesPostgres } from './db-driver';
import { ALL_ENTITIES } from './entities';

/**
 * Configuración de base de datos.
 *
 * - Con `DB_DRIVER=postgres` + `DATABASE_URL` válida usa PostgreSQL.
 * - En cualquier otro caso usa SQLite nativo (`better-sqlite3`), que es la base
 *   de la demo. En local el archivo es `./chambaya.sqlite`; en una Function de
 *   Vercel va a `/tmp` (único directorio escribible) y se siembra en cada
 *   arranque.
 */
function sqliteOptions(location: string, synchronize: boolean): TypeOrmModuleOptions {
  // better-sqlite3 no crea la carpeta destino; en `/tmp` ya existe, pero un
  // SQLITE_PATH propio puede apuntar a una subcarpeta.
  try {
    mkdirSync(dirname(resolve(location)), { recursive: true });
  } catch {
    // Si no se puede crear, better-sqlite3 devolverá el error real.
  }

  return {
    type: 'better-sqlite3',
    database: location,
    entities: ALL_ENTITIES,
    synchronize,
  };
}

/**
 * Elige una ruta de SQLite que se pueda escribir.
 *
 * Clave para Vercel: el cwd es `/var/task` (solo lectura), así que
 * `./chambaya.sqlite` falla con "unable to open database file". Si el path
 * configurado no es escribible y estamos en serverless, usamos `/tmp`.
 */
export function resolveSqlitePath(env: NodeJS.ProcessEnv = process.env): string {
  const explicit = env.SQLITE_PATH?.trim();
  if (explicit && isPathWritable(explicit)) {
    return explicit;
  }

  if (isServerlessRuntime(env)) {
    return '/tmp/chambaya.sqlite';
  }

  return explicit || './chambaya.sqlite';
}

export function buildDataSourceOptions(env: NodeJS.ProcessEnv = process.env): TypeOrmModuleOptions {
  const databaseUrl = env.DATABASE_URL?.trim();
  const synchronize = isEnvEnabled(env.DB_SYNCHRONIZE);
  const usePostgres = usesPostgres(env);

  // Postgres es opt-in: una DATABASE_URL vieja o mal copiada (por ejemplo el
  // placeholder "base" de la documentación) no debe tumbar la demo.
  if (usePostgres) {
    const parsed = new URL(databaseUrl);
    console.log(`[DB] PostgreSQL host=${parsed.hostname} db=${parsed.pathname.replace(/^\//, '')}`);
    return {
      type: 'postgres',
      url: databaseUrl,
      // La mayoría de Postgres gestionados usan TLS. DB_SSL=false para Postgres local.
      ssl: isEnvEnabled(env.DB_SSL) ? { rejectUnauthorized: false } : false,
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

  if (databaseUrl) {
    console.warn(
      '[DB] DATABASE_URL presente pero deshabilitada. Definí DB_DRIVER=postgres para usarla. Se usa SQLite.',
    );
  }

  const location = resolveSqlitePath(env);
  console.log(`[DB] SQLite en ${location}`);
  return sqliteOptions(location, synchronize);
}

