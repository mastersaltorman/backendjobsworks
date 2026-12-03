import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { createServer } from 'http';
import helmet from 'helmet';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiPrefix } from './common/api-prefix';
import { corsCredentials, corsOriginOption } from './common/cors';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  try {
    // Import dinámico: si TypeORM, better-sqlite3 o argon2 fallan al cargar, lo
    // atrapamos y lo reportamos en vez de dejar la Function sin diagnóstico.
    const { AppModule } = await import('./app.module');
    const app = await NestFactory.create<NestExpressApplication>(AppModule);

    // Detrás del proxy de Vercel (y de cualquier reverse proxy) para IPs y rate limit.
    app.set('trust proxy', 1);

    app.use(
      helmet({
        // Los archivos públicos/firmados se consumen desde otros origins (Flutter web).
        crossOriginResourcePolicy: { policy: 'cross-origin' },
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
    app.setGlobalPrefix(prefix);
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

    const port = Number(process.env.PORT ?? 3001);
    await app.listen(port);
    const baseUrl = process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : `http://localhost:${port}`;
    console.log(`ChambaYa API escuchando en ${baseUrl}/${prefix}`);
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    console.error('Fallo al arrancar la API:', err);

    // En Vercel, sin esto la Function responde "FUNCTION_INVOCATION_FAILED" y
    // el error real solo aparece en los logs. Así queda visible por HTTP.
    if (!process.env.VERCEL) throw err;
    const port = Number(process.env.PORT ?? 3001);
    const detail = {
      error: 'bootstrap_failed',
      message: err.message,
      stack: (err.stack ?? '').split('\n').slice(0, 8),
    };
    createServer((_req, res) => {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(detail));
    }).listen(port);
  }
}

void bootstrap();
