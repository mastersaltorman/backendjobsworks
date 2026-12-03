import 'dotenv/config';
import type { IncomingMessage, ServerResponse } from 'http';
import { createApi } from './bootstrap';
import { apiPrefix } from './common/api-prefix';
import { isServerlessRuntime } from './common/runtime';

type RequestHandler = (req: IncomingMessage, res: ServerResponse) => void;

let cachedHandler: Promise<RequestHandler> | null = null;

/**
 * Vercel invoca este handler en cada request. Inicializamos Nest una sola vez
 * (se reutiliza mientras la instancia esté caliente), sin `listen`.
 */
function getHandler(): Promise<RequestHandler> {
  if (!cachedHandler) {
    cachedHandler = (async () => {
      const app = await createApi();
      await app.init();
      return app.getHttpAdapter().getInstance() as RequestHandler;
    })();
  }
  return cachedHandler;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const expressHandler = await getHandler();
    expressHandler(req, res);
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error('Fallo al arrancar la API:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(
      JSON.stringify({
        error: 'bootstrap_failed',
        message: err.message,
        stack: (err.stack ?? '').split('\n').slice(0, 8),
      }),
    );
  }
}

if (!isServerlessRuntime()) {
  void (async () => {
    try {
      const app = await createApi();
      const port = Number(process.env.PORT ?? 3001);
      await app.listen(port);
      const baseUrl = process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : `http://localhost:${port}`;
      console.log(`ChambaYa API escuchando en ${baseUrl}/${apiPrefix()}`);
    } catch (error) {
      console.error('Fallo al arrancar la API:', error);
      process.exitCode = 1;
    }
  })();
}
