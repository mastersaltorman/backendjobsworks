import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.use(
    helmet({
      // Los archivos públicos/firmados se consumen desde otros origins (Flutter web).
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  const isDev = (process.env.NODE_ENV ?? 'development') !== 'production';
  const allowedOrigins = (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const hasWildcard = allowedOrigins.includes('*');
  const reflectAnyOrigin = isDev && (allowedOrigins.length === 0 || hasWildcard);

  app.enableCors({
    // En dev refleja cualquier Origin; en prod solo los configurados.
    origin: reflectAnyOrigin ? true : hasWildcard ? '*' : allowedOrigins,
    // '*' con credentials=true es inválido en navegadores.
    credentials: reflectAnyOrigin || !hasWildcard,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type', 'Accept', 'X-Requested-With'],
    exposedHeaders: ['Content-Disposition'],
    optionsSuccessStatus: 204,
  });

  app.setGlobalPrefix(process.env.API_PREFIX ?? 'v1');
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
  SwaggerModule.setup('v1/docs', app, document, {
    jsonDocumentUrl: 'v1/docs-json',
    customSiteTitle: 'ChambaYa API — Docs',
  });
  // Alias estilo FastAPI: /docs y /openapi.json (independientes del prefijo /v1).
  SwaggerModule.setup('docs', app, document, {
    jsonDocumentUrl: 'openapi.json',
    customSiteTitle: 'ChambaYa API — Docs',
  });

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port);
  console.log(`ChambaYa API escuchando en http://localhost:${port}${process.env.API_PREFIX ?? '/v1'}`);
}

void bootstrap();
