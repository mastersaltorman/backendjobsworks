import { accessSync, constants } from 'fs';
import { dirname } from 'path';

/**
 * Detecta si corremos dentro de una Function serverless (Vercel/Lambda).
 *
 * No alcanza con `VERCEL`: Vercel no garantiza esa variable en todos los
 * contextos de ejecución. En una Function el directorio de trabajo (`/var/task`)
 * es de solo lectura, así que la prueba de escritura es el dato más confiable.
 */
export function isServerlessRuntime(env: NodeJS.ProcessEnv = process.env): boolean {
  if (
    env.VERCEL ||
    env.VERCEL_ENV ||
    env.AWS_LAMBDA_FUNCTION_NAME ||
    env.AWS_EXECUTION_ENV ||
    env.LAMBDA_TASK_ROOT
  ) {
    return true;
  }

  try {
    accessSync(process.cwd(), constants.W_OK);
    return false;
  } catch {
    return true;
  }
}

/** Indica si se puede escribir en el archivo (o en su carpeta si no existe). */
export function isPathWritable(target: string): boolean {
  const probe = target.endsWith('.sqlite') ? dirname(target) : target;
  try {
    accessSync(probe, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}
