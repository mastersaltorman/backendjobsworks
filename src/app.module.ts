import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import * as Joi from 'joi';

import { ApplicationsModule } from './modules/applications/applications.module';
import { AuthModule } from './modules/auth/auth.module';
import { BusinessModule } from './modules/business/business.module';
import { ChatModule } from './modules/chat/chat.module';
import { FavoritesModule } from './modules/favorites/favorites.module';
import { FilesModule } from './modules/files/files.module';
import { JobsModule } from './modules/jobs/jobs.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { RatingsModule } from './modules/ratings/ratings.module';
import { UsersModule } from './modules/users/users.module';
import { HealthController } from './health/health.controller';
import { DocsModule } from './docs/docs.module';
import { buildDataSourceOptions } from './database/db.config';
import { DatabaseSeeder } from './database/database.seeder';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
        PORT: Joi.number().default(3001),
        API_PREFIX: Joi.string().default('v1'),
        SQLITE_PATH: Joi.string().default('./chambaya.sqlite'),
        // Postgres es opt-in: requiere DB_DRIVER=postgres además de DATABASE_URL.
        DB_DRIVER: Joi.string().optional(),
        // Con DATABASE_URL + DB_DRIVER=postgres: PostgreSQL. Si no: SQLite.
        DATABASE_URL: Joi.string().allow('').optional(),
        DB_SSL: Joi.string().default('true'),
        DB_SYNCHRONIZE: Joi.string().default('true'),
        DB_POOL_MAX: Joi.number().min(1).default(3),
        DB_CONNECT_TIMEOUT_MS: Joi.number().min(1000).default(10_000),
        JWT_SECRET: Joi.string().min(16).default('dev_access_secret_change_me'),
        JWT_REFRESH_SECRET: Joi.string().min(16).default('dev_refresh_secret_change_me'),
        // En Vercel el SQLite es efímero: si el refresh token se guardó en
        // otra instancia, el refresh falla. Un access token más largo (con
        // IDs demo fijos) evita que la sesión se caiga al abrir la app.
        JWT_ACCESS_TTL: Joi.string().default('12h'),
        JWT_REFRESH_TTL: Joi.string().default('7d'),
        JWT_RESET_TTL: Joi.string().default('30m'),
        LOCAL_STORAGE_PATH: Joi.string().default('./storage'),
        STORAGE_DRIVER: Joi.string().optional(),
        BLOB_READ_WRITE_TOKEN: Joi.string().allow('').optional(),
        BLOB_ACCESS: Joi.string().default('private'),
        UPLOAD_MAX_MB: Joi.number().min(1).max(50).default(10),
        SIGNED_URL_TTL_SECONDS: Joi.number().min(30).default(300),
        CORS_ORIGIN: Joi.string().default('*'),
        ENABLE_WEBSOCKETS: Joi.string().default('true'),
      }),
    }),
    TypeOrmModule.forRootAsync({
      useFactory: () => buildDataSourceOptions(),
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    DocsModule,
    AuthModule,
    UsersModule,
    JobsModule,
    ApplicationsModule,
    FavoritesModule,
    ChatModule,
    RatingsModule,
    BusinessModule,
    NotificationsModule,
    FilesModule,
  ],
  controllers: [HealthController],
  providers: [DatabaseSeeder, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
