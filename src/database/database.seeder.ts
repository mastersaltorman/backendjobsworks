import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { seedDemoJobs, seedDemoSubscription, seedDemoUsers, seedPlans } from './seed';

/**
 * En Vercel no se ejecuta `npm run migrate` en runtime: el esquema se crea con
 * `synchronize`, los planes se siembran en el primer arranque de cada instancia
 * y las cuentas demo se crean si faltan. Es idempotente y barato.
 */
@Injectable()
export class DatabaseSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(DatabaseSeeder.name);

  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async onApplicationBootstrap(): Promise<void> {
    try {
      await seedPlans(this.dataSource);
      const demoUsers = await seedDemoUsers(this.dataSource);
      const demoJobs = await seedDemoJobs(this.dataSource);
      const demoSubscription = await seedDemoSubscription(this.dataSource);
      this.logger.log(
        `Planes verificados. Cuentas demo creadas: ${demoUsers}. Vacantes demo creadas: ${demoJobs}. Suscripción demo: ${demoSubscription}`,
      );
    } catch (error) {
      // No tumbamos la Function por un fallo de seed; el health/ready lo reportará.
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`No se pudo sembrar la base: ${message}`);
    }
  }
}
