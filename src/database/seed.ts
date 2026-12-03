import { DataSource } from 'typeorm';
import { Plan } from './entities';

const PLANS = [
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

/** Siembra idempotente de planes. Se usa en local y en el bootstrap de producción. */
export async function seedPlans(dataSource: DataSource): Promise<void> {
  const plans = dataSource.getRepository(Plan);
  for (const item of PLANS) {
    const existing = await plans.findOne({ where: { name: item.name } });
    if (!existing) await plans.save(plans.create({ ...item, isActive: true }));
  }
}
