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
import { ALL_ENTITIES } from './database/entities';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        NODE_ENV: Joi.string().valid('development', 'test', 'production').default('development'),
        PORT: Joi.number().default(3001),
        API_PREFIX: Joi.string().default('/v1'),
        SQLITE_PATH: Joi.string().default('./chambaya.sqlite'),
        JWT_SECRET: Joi.string().min(16).default('dev_access_secret_change_me'),
        JWT_REFRESH_SECRET: Joi.string().min(16).default('dev_refresh_secret_change_me'),
        JWT_ACCESS_TTL: Joi.string().default('15m'),
        JWT_REFRESH_TTL: Joi.string().default('7d'),
        LOCAL_STORAGE_PATH: Joi.string().default('./storage'),
        CORS_ORIGIN: Joi.string().default('*'),
      }),
    }),
    TypeOrmModule.forRoot({
      type: 'sqljs',
      location: process.env.SQLITE_PATH ?? './chambaya.sqlite',
      autoSave: true,
      entities: ALL_ENTITIES,
      synchronize: process.env.NODE_ENV !== 'production',
      migrationsRun: false,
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
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
