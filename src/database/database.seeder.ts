import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { seedPlans } from './seed';

/**
 * En Vercel no se ejecuta `npm run migrate` en runtime: el esquema se crea con
 * `synchronize` y los planes se siembran en el primer arranque de cada instancia.
 * Es idempotente y barato (tres SELECT).
 */
@Injectable()
export class DatabaseSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(DatabaseSeeder.name);

  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await seedPlans(this.dataSource);
      this.logger.log('Planes verificados');
    } catch (error) {
      // No tumbamos la Function por un fallo de seed; el health/ready lo reportará.
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`No se pudieron sembrar los planes: ${message}`);
    }
  }
}
