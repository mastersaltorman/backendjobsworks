/**
 * Decisión única de motor de base de datos.
 *
 * PostgreSQL es opt-in: requiere `DB_DRIVER=postgres` y una `DATABASE_URL`
 * postgres válida. Cualquier otra combinación usa SQLite. Así una variable
 * vieja o mal copiada no puede tumbar el arranque.
 *
 * La usan tanto TypeORM (`db.config.ts`) como los decoradores de entidades
 * (`column-types.ts`), que deben coincidir o SQLite recibe tipos de Postgres.
 */
export function usesPostgres(env: NodeJS.ProcessEnv = process.env): boolean {
  const driver = String(env.DB_DRIVER ?? '').trim().toLowerCase();
  if (driver !== 'postgres') return false;

  const raw = env.DATABASE_URL?.trim();
  if (!raw) return false;

  try {
    const url = new URL(raw);
    if (url.protocol !== 'postgres:' && url.protocol !== 'postgresql:') return false;
    return Boolean(url.hostname);
  } catch {
    return false;
  }
}
