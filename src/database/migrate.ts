import 'dotenv/config';
import { DataSource } from 'typeorm';
import { ALL_ENTITIES, Plan } from './entities';

/**
 * Migración del modo local: crea/actualiza el esquema en SQLite embebido y
 * siembra los planes. Idempotente: se puede ejecutar las veces que haga falta.
 */
async function run(): Promise<void> {
  const location = process.env.SQLITE_PATH ?? './chambaya.sqlite';
  const dataSource = new DataSource({
    type: 'sqljs',
    location,
    autoSave: true,
    entities: ALL_ENTITIES,
    synchronize: true,
  });

  await dataSource.initialize();
  try {
    const plans = dataSource.getRepository(Plan);
    const seed = [
      {
        name: 'Básico',
        price: 0,
        currency: 'USD',
        maxPublications: 1,
        features: ['1 publicación activa', 'Chat básico'],
      },
      {
        name: 'Premium',
        price: 19.99,
        currency: 'USD',
        maxPublications: 10,
        features: ['10 publicaciones activas', 'Destacado 7 días', 'Búsqueda de candidatos'],
      },
      {
        name: 'Enterprise',
        price: 79.99,
        currency: 'USD',
        maxPublications: 100,
        features: ['Publicaciones ilimitadas', 'IA reclutador', 'Soporte prioritario'],
      },
    ];

    for (const item of seed) {
      const existing = await plans.findOne({ where: { name: item.name } });
      if (!existing) await plans.save(plans.create({ ...item, isActive: true }));
    }

    console.log(`Base SQLite lista: ${location}`);
  } finally {
    await dataSource.destroy();
  }
}

run().catch((error) => {
  console.error('Error aplicando migración:', error);
  process.exitCode = 1;
});
