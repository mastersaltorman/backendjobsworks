/**
 * Interpreta variables de entorno tipo flag ("true"/"false", "1"/"0", etc.).
 *
 * En Vercel los valores pueden llegar con espacios, mayúsculas o vacíos; la
 * validación estricta de Joi tumbaba el arranque. Normalizamos acá.
 */
export function isEnvEnabled(value: string | undefined, fallback = true): boolean {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (!normalized) return fallback;
  return !['false', '0', 'no', 'off'].includes(normalized);
}
