import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ALL_ENTITIES } from './entities';
import { SQLJS_WASM_BASE64 } from './sqljs-wasm.generated';

/**
 * sql.js carga su WebAssembly en runtime y Vercel no lo incluye al empaquetar.
 * `scripts/generate-sqljs-wasm.js` lo embebe como base64 para que la Function
 * lo tenga siempre, sin depender del rastreador de archivos.
 */
const SQLJS_WASM_BINARY = Buffer.from(SQLJS_WASM_BASE64, 'base64');

/**
 * Configuración de base de datos.
 *
 * - Con `DATABASE_URL` usa PostgreSQL (cualquier proveedor gestionado).
 * - Sin `DATABASE_URL` usa SQLite embebido (`sql.js`), que es la base de la demo.
 *
 * En Vercel no hay disco persistente: solo se puede escribir en `/tmp`, que es
 * efímero y por instancia. La demo usa SQLite ahí y vuelve a sembrar planes y
 * cuentas demo en cada arranque. Si más adelante configurás `DATABASE_URL`, los
 * datos pasan a persistir en PostgreSQL sin cambiar código.
 */
function sqliteOptions(
  env: NodeJS.ProcessEnv,
  location: string,
  synchronize: boolean,
): TypeOrmModuleOptions {
  return {
    type: 'sqljs',
    location,
    autoSave: true,
    entities: ALL_ENTITIES,
    synchronize,
    sqlJsConfig: { wasmBinary: SQLJS_WASM_BINARY },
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
    // `/tmp` es el único path escribible en una Function. Es efímero, pero la
    // demo se siembra sola en cada arranque (DatabaseSeeder).
    return sqliteOptions(env, env.SQLITE_PATH ?? '/tmp/chambaya.sqlite', synchronize);
  }

  return sqliteOptions(env, env.SQLITE_PATH ?? './chambaya.sqlite', synchronize);
}
