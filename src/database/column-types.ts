/**
 * Tipo de columna para fechas.
 *
 * - SQLite (`better-sqlite3`) usa `datetime`.
 * - PostgreSQL no reconoce `datetime`; usa `timestamptz`.
 *
 * El valor se resuelve al importar las entidades. En Vercel las variables de
 * entorno ya están definidas; en local `main.ts` carga `.env` antes de importar
 * `AppModule`, y `migrate.ts` hace lo mismo con `dotenv/config`.
 */
export const TIMESTAMP_COLUMN_TYPE: 'datetime' | 'timestamptz' = process.env.DATABASE_URL
  ? 'timestamptz'
  : 'datetime';
