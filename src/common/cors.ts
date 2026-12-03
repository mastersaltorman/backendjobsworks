/** Orígenes permitidos, tal como vienen en `CORS_ORIGIN` (lista separada por comas). */
export function corsOrigins(value = process.env.CORS_ORIGIN ?? ''): string[] {
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function isDevelopment(): boolean {
  return (process.env.NODE_ENV ?? 'development') !== 'production';
}

/**
 * Opción `origin` para CORS HTTP y Socket.IO.
 *
 * - En desarrollo, sin lista o con `*`, refleja cualquier Origin.
 * - En producción, `*` se traduce a `*` (sin credenciales) o a la lista exacta.
 */
export function corsOriginOption(): true | string | string[] {
  const origins = corsOrigins();
  const hasWildcard = origins.includes('*');

  if (isDevelopment() && (origins.length === 0 || hasWildcard)) return true;
  if (hasWildcard) return '*';
  return origins;
}

/** `credentials` solo se habilita cuando no se usa el comodín `*`. */
export function corsCredentials(origin: true | string | string[]): boolean {
  return origin !== '*';
}
