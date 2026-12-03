/** Prefijo global de la API, normalizado sin barras al inicio ni al final. */
export function apiPrefix(): string {
  const raw = process.env.API_PREFIX ?? 'v1';
  return raw.replace(/^\/+|\/+$/g, '') || 'v1';
}
