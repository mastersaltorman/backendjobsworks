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
        // Producción: PostgreSQL gestionado (Neon, Supabase, RDS...). Si falta, se usa SQLite local.
        DATABASE_URL: Joi.string().allow('').optional(),
        DB_SSL: Joi.string().valid('true', 'false').default('true'),
        DB_SYNCHRONIZE: Joi.string().valid('true', 'false').default('true'),
        DB_POOL_MAX: Joi.number().min(1).default(3),
        DB_CONNECT_TIMEOUT_MS: Joi.number().min(1000).default(10_000),
        JWT_SECRET: Joi.string().min(16).default('dev_access_secret_change_me'),
        JWT_REFRESH_SECRET: Joi.string().min(16).default('dev_refresh_secret_change_me'),
        JWT_ACCESS_TTL: Joi.string().default('15m'),
        JWT_REFRESH_TTL: Joi.string().default('7d'),
        JWT_RESET_TTL: Joi.string().default('30m'),
        LOCAL_STORAGE_PATH: Joi.string().default('./storage'),
        STORAGE_DRIVER: Joi.string().valid('local', 'blob').optional(),
        BLOB_READ_WRITE_TOKEN: Joi.string().allow('').optional(),
        BLOB_ACCESS: Joi.string().valid('private', 'public').default('private'),
        UPLOAD_MAX_MB: Joi.number().min(1).max(50).default(10),
        SIGNED_URL_TTL_SECONDS: Joi.number().min(30).default(300),
        CORS_ORIGIN: Joi.string().default('*'),
        ENABLE_WEBSOCKETS: Joi.string().valid('true', 'false').default('true'),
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
