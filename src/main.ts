import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import type { IncomingMessage, ServerResponse } from 'http';
import helmet from 'helmet';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { SWAGGER_ASSETS } from './swagger-assets.generated';
import { AppModule } from './app.module';
import { apiPrefix } from './common/api-prefix';
import { corsCredentials, corsOriginOption } from './common/cors';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { isServerlessRuntime } from './common/runtime';
import { LANDING_BOOTSTRAP_SCRIPT, LANDING_HTML } from './landing/landing-page';

type RequestHandler = (req: IncomingMessage, res: ServerResponse) => void;

/**
 * Crea la aplicación Nest con toda la configuración, sin escuchar.
 *
 * El preset de NestJS de Vercel detecta el entrypoint por el import directo de
 * `@nestjs/core` en este archivo, por eso la creación vive acá.
 */
async function createApi(): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Detrás del proxy de Vercel (y de cualquier reverse proxy) para IPs y rate limit.
  app.set('trust proxy', 1);

  app.use(
    helmet({
      // Los archivos públicos/firmados se consumen desde otros origins (Flutter web).
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          // Bootstrap CSS incluye `sourceMappingURL`; permitir que DevTools lea
          // el mapa desde jsDelivr sin abrir otras conexiones externas.
          connectSrc: ["'self'", 'https://cdn.jsdelivr.net'],
        },
      },
    }),
  );

  const origin = corsOriginOption();
  app.enableCors({
    // En dev refleja cualquier Origin; en prod solo los configurados.
    origin,
    // '*' con credentials=true es inválido en navegadores.
    credentials: corsCredentials(origin),
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept', 'X-Requested-With'],
    exposedHeaders: ['Content-Disposition'],
    optionsSuccessStatus: 204,
  });

  const prefix = apiPrefix();
  // Página principal del deployment (fuera de /v1) para que la raíz no devuelva 404.
  const express = app.getHttpAdapter().getInstance();
  express.get('/', (_req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60');
    res.end(LANDING_HTML);
  });
  express.get('/landing-bootstrap.js', (_req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60');
    res.end(LANDING_BOOTSTRAP_SCRIPT);
  });
  app.setGlobalPrefix(prefix);
  // Servir Swagger UI con assets embebidos: en Vercel node_modules/swagger-ui-dist no entra al bundle.
  for (const [file, asset] of Object.entries(SWAGGER_ASSETS)) {
    app.use(`${prefix}/docs/${file}`, (_req, res) => {
      res.setHeader('Content-Type', asset.contentType);
      res.send(Buffer.from(asset.base64, 'base64'));
    });
  }
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('ChambaYa API')
    .setDescription(
      'Contrato v1. Fuente de verdad: BACKEND.md → /v1/docs/contract. ' +
        'Brief para el agente de Flutter: HANDOFF.md → /v1/docs/handoff. ' +
        'Todas las respuestas usan snake_case.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', in: 'header' },
      'access-token',
    )
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(`${prefix}/docs`, app, document, {
    jsonDocumentUrl: `${prefix}/docs-json`,
    customSiteTitle: 'ChambaYa API — Docs',
  });
  // Alias estilo FastAPI: /docs y /openapi.json (independientes del prefijo).
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'openapi.json',
    customSiteTitle: 'ChambaYa API — Docs',
  });

  return app;
}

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
