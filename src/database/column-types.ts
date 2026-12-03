import { usesPostgres } from './db-driver';

/**
 * Tipo de columna para fechas.
 *
 * - SQLite (`better-sqlite3`) usa `datetime`.
 * - PostgreSQL no reconoce `datetime`; usa `timestamptz`.
 *
 * Debe usar exactamente la misma decisión que `db.config.ts`
 * (`usesPostgres`), no la mera presencia de `DATABASE_URL`: si no, con una
 * URL ignorada las entidades generarían tipos de Postgres sobre SQLite.
 *
 * El valor se resuelve al importar las entidades. En Vercel las variables de
 * entorno ya están definidas; en local `main.ts` carga `.env` antes de importar
 * `AppModule`, y `migrate.ts` hace lo mismo con `dotenv/config`.
 */
export const TIMESTAMP_COLUMN_TYPE: 'datetime' | 'timestamptz' = usesPostgres()
  ? 'timestamptz'
  : 'datetime';
