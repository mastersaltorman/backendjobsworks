import * as argon2 from 'argon2';
import { DataSource } from 'typeorm';
import {
  ApplicationStatus,
  JobStatus,
  JobType,
  SubscriptionStatus,
  UserRole,
  VehicleType,
} from '../common/enums';
import {
  Application,
  ChatThread,
  Job,
  Message,
  Plan,
  Skill,
  Subscription,
  ThreadParticipant,
  User,
} from './entities';

/**
 * IDs fijos de las cuentas demo.
 *
 * En Vercel cada instancia usa su propio SQLite efímero y siembra su propia
 * base. Si los IDs se generan al azar, un token emitido por una instancia
 * apunta a un usuario que no existe en otra y `/users/me` responde
 * "Usuario no encontrado". Con IDs fijos, todas las instancias reconocen la
 * misma cuenta aunque la base sea efímera.
 */
export const DEMO_USER_IDS = {
  candidate: 'c0a00000-0000-4000-8000-000000000001',
  business: 'c0a00000-0000-4000-8000-000000000002',
  delivery: 'c0a00000-0000-4000-8000-000000000003',
  bodega: 'c0a00000-0000-4000-8000-000000000004',
  panaderia: 'c0a00000-0000-4000-8000-000000000005',
  farmacia: 'c0a00000-0000-4000-8000-000000000006',
  supermercado: 'c0a00000-0000-4000-8000-000000000007',
  restaurante: 'c0a00000-0000-4000-8000-000000000008',
  ferreteria: 'c0a00000-0000-4000-8000-000000000009',
  express: 'c0a00000-0000-4000-8000-000000000010',
  trabajador1: 'c0a00000-0000-4000-8000-000000000011',
  trabajador2: 'c0a00000-0000-4000-8000-000000000012',
  trabajador3: 'c0a00000-0000-4000-8000-000000000013',
  trabajador4: 'c0a00000-0000-4000-8000-000000000014',
  trabajador5: 'c0a00000-0000-4000-8000-000000000015',
  trabajador6: 'c0a00000-0000-4000-8000-000000000016',
} as const;

/**
 * Un solo plan para comercios: el precio todavía no está definido. Los límites
 * internos son altos para que la demo pueda publicar sin toparse con la cuota;
 * en la app se muestra "A convenir".
 */
const PLANS = [
  {
    name: 'Comercio',
    price: 0,
    currency: 'USD',
    maxPublications: 100,
    features: [
      'Publica vacantes',
      'Busca trabajadores cerca de ti',
      'Chatea con candidatos',
      'Gestión de postulaciones',
    ],
  },
];

/** Contraseña de las cuentas demo. Se puede cambiar con DEMO_PASSWORD. */
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? 'Chamba123!';

/**
 * Cuentas demo de la app (sin registro público).
 *
 * Las tres primeras son los roles de acceso que se muestran en el login. Las
 * demás son comercios de Coro que dan vida al mapa y a las publicaciones de
 * delivery; comparten la misma contraseña.
 */
export const DEMO_USERS = [
  {
    id: DEMO_USER_IDS.candidate,
    name: 'Candidato Demo',
    email: 'candidato@chambaya.com',
    role: UserRole.CANDIDATE,
    title: 'Candidato',
    location: 'Coro, Falcón',
    lat: 11.4045,
    lng: -69.6736,
    avatarUrl:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=70',
    bio: 'Cuenta de demostración para el rol candidato.',
  },
  {
    id: DEMO_USER_IDS.business,
    name: 'Comercio Demo',
    email: 'comercio@chambaya.com',
    role: UserRole.BUSINESS,
    title: 'Comercio',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4078,
    lng: -69.6712,
    avatarUrl:
      'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=600&q=70',
    bio: 'Cuenta de demostración para el rol comercio.',
  },
  {
    id: DEMO_USER_IDS.delivery,
    name: 'Repartidor Demo',
    email: 'repartidor@chambaya.com',
    role: UserRole.DELIVERY,
    vehicleType: VehicleType.MOTORCYCLE,
    vehiclePlate: 'DEMO01',
    title: 'Repartidor',
    location: 'Coro, Falcón',
    lat: 11.4045,
    lng: -69.6736,
    avatarUrl:
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=400&q=70',
    bio: 'Cuenta de demostración para el rol repartidor.',
  },
  {
    id: DEMO_USER_IDS.bodega,
    name: 'Bodega La Esquina',
    email: 'bodega@chambaya.com',
    role: UserRole.BUSINESS,
    title: 'Bodega',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4078,
    lng: -69.6712,
    avatarUrl:
      'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=600&q=70',
    bio: 'Bodega de barrio con entregas a domicilio en el centro de Coro.',
  },
  {
    id: DEMO_USER_IDS.panaderia,
    name: 'Panadería El Trigal',
    email: 'panaderia@chambaya.com',
    role: UserRole.BUSINESS,
    title: 'Panadería',
    location: 'Av. Manaure con calle Zamora, Coro',
    lat: 11.4103,
    lng: -69.6689,
    avatarUrl:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=70',
    bio: 'Pan de todos los días, tortas y entregas a domicilio.',
  },
  {
    id: DEMO_USER_IDS.farmacia,
    name: 'Farmacia San Rafael',
    email: 'farmacia@chambaya.com',
    role: UserRole.BUSINESS,
    title: 'Farmacia',
    location: 'Av. Manaure, sector Centro, Coro',
    lat: 11.4021,
    lng: -69.6765,
    avatarUrl:
      'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=600&q=70',
    bio: 'Medicamentos y artículos de cuidado personal con entrega en Coro.',
  },
  {
    id: DEMO_USER_IDS.supermercado,
    name: 'Supermercado Manaure',
    email: 'supermercado@chambaya.com',
    role: UserRole.BUSINESS,
    title: 'Supermercado',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.3998,
    lng: -69.6801,
    avatarUrl:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=70',
    bio: 'Mercado completo y delivery de compras en la avenida Manaure.',
  },
  {
    id: DEMO_USER_IDS.restaurante,
    name: 'Restaurante Doña Rosa',
    email: 'restaurante@chambaya.com',
    role: UserRole.BUSINESS,
    title: 'Restaurante',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4124,
    lng: -69.6662,
    avatarUrl:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=70',
    bio: 'Almuerzos criollos y entregas a domicilio al mediodía.',
  },
  {
    id: DEMO_USER_IDS.ferreteria,
    name: 'Ferretería Coro',
    email: 'ferreteria@chambaya.com',
    role: UserRole.BUSINESS,
    title: 'Ferretería',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4056,
    lng: -69.6788,
    avatarUrl:
      'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=600&q=70',
    bio: 'Herramientas y materiales con cadetería en la ciudad.',
  },
  {
    id: DEMO_USER_IDS.express,
    name: 'Coro Express Delivery',
    email: 'coroexpress@chambaya.com',
    role: UserRole.BUSINESS,
    title: 'Delivery',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.3968,
    lng: -69.6703,
    avatarUrl:
      'https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=600&q=70',
    bio: 'Servicio de mensajería y encomiendas en Coro y alrededores.',
  },
  {
    id: DEMO_USER_IDS.trabajador1,
    name: 'María Fernanda Hernández',
    email: 'maria@chambaya.com',
    role: UserRole.CANDIDATE,
    title: 'Cajera y atención al cliente',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4061,
    lng: -69.6745,
    experienceYears: 4,
    avatarUrl:
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=70',
    bio: 'Cajera con experiencia en cierres de caja, inventario y atención al público.',
  },
  {
    id: DEMO_USER_IDS.trabajador2,
    name: 'José Gregorio Pérez',
    email: 'jose@chambaya.com',
    role: UserRole.DELIVERY,
    vehicleType: VehicleType.MOTORCYCLE,
    vehiclePlate: 'CORO12',
    title: 'Motorizado y delivery',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4032,
    lng: -69.6698,
    experienceYears: 3,
    avatarUrl:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=70',
    bio: 'Repartidor con moto propia y conocimiento de todos los sectores de Coro.',
  },
  {
    id: DEMO_USER_IDS.trabajador3,
    name: 'Ana Lucía Romero',
    email: 'ana@chambaya.com',
    role: UserRole.CANDIDATE,
    title: 'Panadera y repostera',
    location: 'Av. Manaure con calle Zamora, Coro',
    lat: 11.4097,
    lng: -69.6761,
    experienceYears: 5,
    avatarUrl:
      'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=400&q=70',
    bio: 'Especialista en pan artesanal, tortas y postres para comercios de Coro.',
  },
  {
    id: DEMO_USER_IDS.trabajador4,
    name: 'Carlos Andrés Mendoza',
    email: 'carlos@chambaya.com',
    role: UserRole.CANDIDATE,
    title: 'Reponedor y almacenista',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4009,
    lng: -69.6722,
    experienceYears: 2,
    avatarUrl:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=70',
    bio: 'Reposición de anaqueles, control de inventario y carga de mercancía.',
  },
  {
    id: DEMO_USER_IDS.trabajador5,
    name: 'Daniela Sofía Colina',
    email: 'daniela@chambaya.com',
    role: UserRole.CANDIDATE,
    title: 'Auxiliar de farmacia',
    location: 'Av. Manaure, sector Centro, Coro',
    lat: 11.4131,
    lng: -69.6708,
    experienceYears: 3,
    avatarUrl:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=70',
    bio: 'Atención al público y organización de inventario en farmacias.',
  },
  {
    id: DEMO_USER_IDS.trabajador6,
    name: 'Luis Eduardo Bracho',
    email: 'luis@chambaya.com',
    role: UserRole.DELIVERY,
    vehicleType: VehicleType.MOTORCYCLE,
    vehiclePlate: 'CORO34',
    title: 'Mesonero y delivery',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.3986,
    lng: -69.6769,
    experienceYears: 2,
    avatarUrl:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=70',
    bio: 'Atención al cliente, servicio de mesa y entregas a domicilio.',
  },
];

/** Habilidades de las cuentas demo, para que "Buscar talento" se vea real. */
export const DEMO_USER_SKILLS: Record<string, string[]> = {
  [DEMO_USER_IDS.candidate]: ['Atención al cliente', 'Ventas', 'Disponibilidad inmediata'],
  [DEMO_USER_IDS.delivery]: ['Delivery', 'Moto propia', 'Conocimiento de Coro'],
  [DEMO_USER_IDS.trabajador1]: ['Caja', 'Atención al cliente', 'Inventario'],
  [DEMO_USER_IDS.trabajador2]: ['Delivery', 'Moto propia', 'Conocimiento de Coro'],
  [DEMO_USER_IDS.trabajador3]: ['Panadería', 'Repostería', 'Atención al público'],
  [DEMO_USER_IDS.trabajador4]: ['Inventario', 'Reposición', 'Carga de mercancía'],
  [DEMO_USER_IDS.trabajador5]: ['Farmacia', 'Atención al cliente', 'Inventario'],
  [DEMO_USER_IDS.trabajador6]: ['Atención al cliente', 'Delivery', 'Cocina'],
};

/**
 * Publicaciones de ejemplo con IDs fijos.
 *
 * Todas las ubicaciones giran alrededor de la avenida Manaure, en Coro
 * (Falcón), para que Inicio y el mapa muestren la demo en una sola ciudad.
 * Varias publicaciones son pedidos de delivery de comercios distintos.
 */
export const DEMO_JOBS = [
  {
    id: 'c0a00000-0000-4000-8000-000000000101',
    ownerId: DEMO_USER_IDS.business,
    title: 'Asistente de tienda',
    company: 'Comercio Demo',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4078,
    lng: -69.6712,
    type: JobType.ONSITE,
    category: 'Ventas',
    description:
      'Atiende clientes, repone mercancía y apoya el cierre de caja en una tienda de la avenida Manaure.',
    requirements: ['Buena atención al público', 'Disponibilidad de tarde'],
    benefits: ['Pago semanal', 'Bono por metas'],
    salaryMin: 250,
    salaryMax: 400,
    urgent: true,
    isFeatured: true,
    ratingCache: 4.7,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000102',
    ownerId: DEMO_USER_IDS.business,
    title: 'Repartidor de pedidos',
    company: 'Comercio Demo',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4078,
    lng: -69.6712,
    type: JobType.HOME_SERVICE,
    category: 'Logística',
    description:
      'Entrega pedidos en moto dentro de Coro. Se paga por entrega más base diaria.',
    requirements: ['Moto propia', 'Licencia vigente'],
    benefits: ['Combustible pagado', 'Horario flexible'],
    salaryMin: 300,
    salaryMax: 550,
    urgent: false,
    isFeatured: false,
    ratingCache: 4.5,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000103',
    ownerId: DEMO_USER_IDS.business,
    title: 'Atención al cliente (remoto)',
    company: 'Comercio Demo',
    location: 'Remoto',
    type: JobType.REMOTE,
    category: 'Servicio al cliente',
    description:
      'Responde consultas por chat y teléfono. Se trabaja desde casa con turnos rotativos.',
    requirements: ['Internet estable', 'Buena redacción'],
    benefits: ['Trabajo remoto', 'Capacitación pagada'],
    salaryMin: 350,
    salaryMax: 500,
    urgent: false,
    isFeatured: false,
    ratingCache: 4.6,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1556745757-8d76bdb6984b?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1556745757-8d76bdb6984b?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000104',
    ownerId: DEMO_USER_IDS.bodega,
    title: 'Cajero para bodega',
    company: 'Bodega La Esquina',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4078,
    lng: -69.6712,
    type: JobType.ONSITE,
    category: 'Ventas',
    description:
      'Cobra, despacha y atiende a los clientes de la bodega. Turno de 6 horas de lunes a sábado.',
    requirements: ['Manejo de caja', 'Responsabilidad'],
    benefits: ['Pago semanal', 'Comida incluida'],
    salaryMin: 180,
    salaryMax: 260,
    urgent: false,
    isFeatured: false,
    ratingCache: 4.4,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000105',
    ownerId: DEMO_USER_IDS.bodega,
    title: 'Delivery en moto para bodega',
    company: 'Bodega La Esquina',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4078,
    lng: -69.6712,
    type: JobType.HOME_SERVICE,
    category: 'Delivery',
    description:
      'Lleva pedidos de la bodega a domicilios cercanos en el centro de Coro. Ideal para medio tiempo.',
    requirements: ['Moto propia', 'Conocimiento de Coro'],
    benefits: ['Pago por entrega', 'Horario flexible'],
    salaryMin: 150,
    salaryMax: 300,
    urgent: true,
    isFeatured: false,
    ratingCache: 4.3,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1580674285054-bed31e145f59?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1604719312566-8912e9227c6a?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000106',
    ownerId: DEMO_USER_IDS.panaderia,
    title: 'Repartidor de pan y tortas',
    company: 'Panadería El Trigal',
    location: 'Av. Manaure con calle Zamora, Coro',
    lat: 11.4103,
    lng: -69.6689,
    type: JobType.HOME_SERVICE,
    category: 'Delivery',
    description:
      'Entrega pedidos de panadería y tortas por encargo en Coro. Se trabaja en la mañana y al mediodía.',
    requirements: ['Moto o bicicleta', 'Puntualidad'],
    benefits: ['Propinas del cliente', 'Desayuno incluido'],
    salaryMin: 160,
    salaryMax: 320,
    urgent: true,
    isFeatured: true,
    ratingCache: 4.8,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000107',
    ownerId: DEMO_USER_IDS.panaderia,
    title: 'Ayudante de panadería',
    company: 'Panadería El Trigal',
    location: 'Av. Manaure con calle Zamora, Coro',
    lat: 11.4103,
    lng: -69.6689,
    type: JobType.ONSITE,
    category: 'Alimentos',
    description:
      'Apoya en la preparación y el horneado del pan. No se requiere experiencia previa.',
    requirements: ['Disponibilidad de madrugada', 'Aprender rápido'],
    benefits: ['Capacitación', 'Pan para llevar a casa'],
    salaryMin: 200,
    salaryMax: 300,
    urgent: false,
    isFeatured: false,
    ratingCache: 4.6,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000108',
    ownerId: DEMO_USER_IDS.farmacia,
    title: 'Motorizado para entregas de medicinas',
    company: 'Farmacia San Rafael',
    location: 'Av. Manaure, sector Centro, Coro',
    lat: 11.4021,
    lng: -69.6765,
    type: JobType.HOME_SERVICE,
    category: 'Delivery',
    description:
      'Entrega medicamentos y artículos de cuidado personal a domicilio en Coro. Requiere moto propia.',
    requirements: ['Moto propia', 'Licencia de conducir', 'Seriedad'],
    benefits: ['Pago diario', 'Seguro de moto'],
    salaryMin: 220,
    salaryMax: 400,
    urgent: true,
    isFeatured: true,
    ratingCache: 4.9,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000109',
    ownerId: DEMO_USER_IDS.farmacia,
    title: 'Auxiliar de farmacia',
    company: 'Farmacia San Rafael',
    location: 'Av. Manaure, sector Centro, Coro',
    lat: 11.4021,
    lng: -69.6765,
    type: JobType.ONSITE,
    category: 'Salud',
    description:
      'Atiende al público, organiza inventario y apoya en la venta de medicamentos de venta libre.',
    requirements: ['Bachiller', 'Buena atención al público'],
    benefits: ['Descanso dominical', 'Descuento en la farmacia'],
    salaryMin: 240,
    salaryMax: 360,
    urgent: false,
    isFeatured: false,
    ratingCache: 4.5,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000110',
    ownerId: DEMO_USER_IDS.supermercado,
    title: 'Repartidor de mercado a domicilio',
    company: 'Supermercado Manaure',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.3998,
    lng: -69.6801,
    type: JobType.HOME_SERVICE,
    category: 'Logística',
    description:
      'Lleva compras del supermercado a casas de Coro. Necesitas moto y capacidad de cargar bolsas.',
    requirements: ['Moto propia', 'Licencia vigente', 'Conocer la ciudad'],
    benefits: ['Combustible pagado', 'Pago semanal'],
    salaryMin: 280,
    salaryMax: 480,
    urgent: true,
    isFeatured: true,
    ratingCache: 4.7,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000111',
    ownerId: DEMO_USER_IDS.supermercado,
    title: 'Reponedor de anaquel',
    company: 'Supermercado Manaure',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.3998,
    lng: -69.6801,
    type: JobType.ONSITE,
    category: 'Ventas',
    description:
      'Ordena y repone la mercancía en los anaqueles. Turno rotativo con un día libre entre semana.',
    requirements: ['Esfuerzo físico', 'Puntualidad'],
    benefits: ['Comida incluida', 'Día libre entre semana'],
    salaryMin: 230,
    salaryMax: 330,
    urgent: false,
    isFeatured: false,
    ratingCache: 4.3,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000112',
    ownerId: DEMO_USER_IDS.restaurante,
    title: 'Delivery de almuerzos',
    company: 'Restaurante Doña Rosa',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4124,
    lng: -69.6662,
    type: JobType.HOME_SERVICE,
    category: 'Delivery',
    description:
      'Reparte almuerzos a oficinas y casas de Coro entre las 11:00 y las 2:00 p. m.',
    requirements: ['Moto propia', 'Disponibilidad al mediodía'],
    benefits: ['Almuerzo gratis', 'Pago por entrega'],
    salaryMin: 140,
    salaryMax: 280,
    urgent: true,
    isFeatured: false,
    ratingCache: 4.6,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000113',
    ownerId: DEMO_USER_IDS.restaurante,
    title: 'Mesonero para restaurante',
    company: 'Restaurante Doña Rosa',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4124,
    lng: -69.6662,
    type: JobType.ONSITE,
    category: 'Gastronomía',
    description:
      'Atiende mesas, toma pedidos y apoya en el servicio del mediodía y la noche.',
    requirements: ['Experiencia en atención', 'Buena presencia'],
    benefits: ['Propinas', 'Comida incluida'],
    salaryMin: 200,
    salaryMax: 320,
    urgent: false,
    isFeatured: false,
    ratingCache: 4.4,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000114',
    ownerId: DEMO_USER_IDS.ferreteria,
    title: 'Cadete para ferretería',
    company: 'Ferretería Coro',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4056,
    lng: -69.6788,
    type: JobType.HOME_SERVICE,
    category: 'Mensajería',
    description:
      'Lleva materiales y herramientas pequeñas a obras y casas de Coro. Jornada de medio tiempo.',
    requirements: ['Moto propia', 'Responsabilidad'],
    benefits: ['Pago por entrega', 'Horario flexible'],
    salaryMin: 160,
    salaryMax: 300,
    urgent: false,
    isFeatured: false,
    ratingCache: 4.2,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000115',
    ownerId: DEMO_USER_IDS.express,
    title: 'Mensajero motorizado',
    company: 'Coro Express Delivery',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.3968,
    lng: -69.6703,
    type: JobType.HOME_SERVICE,
    category: 'Delivery',
    description:
      'Reparte documentos y paquetes en Coro y sectores cercanos. Se trabaja por turnos y con pago diario.',
    requirements: ['Moto propia', 'Licencia vigente', 'GPS en el teléfono'],
    benefits: ['Pago diario', 'Combustible pagado', 'Turnos flexibles'],
    salaryMin: 250,
    salaryMax: 450,
    urgent: true,
    isFeatured: true,
    ratingCache: 4.8,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1580674285054-bed31e145f59?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=400&q=70',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000116',
    ownerId: DEMO_USER_IDS.express,
    title: 'Repartidor de encomiendas',
    company: 'Coro Express Delivery',
    location: 'Av. Manaure, Coro, Falcón',
    lat: 11.4147,
    lng: -69.6742,
    type: JobType.HOME_SERVICE,
    category: 'Logística',
    description:
      'Recoge y entrega encomiendas de comercios aliados. Ruta asignada al inicio del turno.',
    requirements: ['Moto propia', 'Buena ruta de la ciudad'],
    benefits: ['Pago semanal', 'Bono por puntualidad'],
    salaryMin: 280,
    salaryMax: 520,
    urgent: false,
    isFeatured: false,
    ratingCache: 4.5,
    status: JobStatus.ACTIVE,
    imageUrl:
      'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?auto=format&fit=crop&w=1200&q=70',
    companyLogoUrl:
      'https://images.unsplash.com/photo-1526367790999-0150786686a2?auto=format&fit=crop&w=400&q=70',
  },
];

/** Siembra idempotente de planes. Se usa en local y en el bootstrap de producción. */
export async function seedPlans(dataSource: DataSource): Promise<void> {
  const plans = dataSource.getRepository(Plan);
  for (const item of PLANS) {
    const existing = await plans.findOne({ where: { name: item.name } });
    if (existing) {
      // Mantiene sincronizados los límites/features del plan único.
      const changed =
        existing.maxPublications !== item.maxPublications ||
        JSON.stringify(existing.features) !== JSON.stringify(item.features) ||
        !existing.isActive;
      if (changed) {
        existing.maxPublications = item.maxPublications;
        existing.features = item.features;
        existing.isActive = true;
        await plans.save(existing);
      }
    } else {
      await plans.save(plans.create({ ...item, isActive: true }));
    }
  }

  // Los planes viejos (Básico/Premium/Enterprise) quedan inactivos: la app
  // muestra un solo plan "Comercio".
  const names = PLANS.map((plan) => plan.name);
  await plans
    .createQueryBuilder()
    .update(Plan)
    .set({ isActive: false })
    .where('name NOT IN (:...names)', { names })
    .andWhere('isActive = :active', { active: true })
    .execute();
}

/**
 * Crea las cuentas demo que falten. No borra usuarios existentes.
 * Es idempotente y corre en el bootstrap (también en Vercel).
 */
export async function seedDemoUsers(dataSource: DataSource): Promise<number> {
  const users = dataSource.getRepository(User);
  let created = 0;
  let passwordHash: string | undefined;

  for (const demo of DEMO_USERS) {
    const email = demo.email.toLowerCase();
    const existing = await users.findOne({ where: { email } });
    if (existing) {
      // Completar datos de cuentas demo creadas antes de este cambio: foto y
      // ubicación en Coro (antes estaban en Caracas).
      let changed = false;
      const avatarUrl = (demo as { avatarUrl?: string }).avatarUrl;
      if (avatarUrl && !existing.avatarUrl) {
        existing.avatarUrl = avatarUrl;
        changed = true;
      }
      if (demo.location && existing.location !== demo.location) {
        existing.location = demo.location;
        changed = true;
      }
      const lat = (demo as { lat?: number }).lat;
      const lng = (demo as { lng?: number }).lng;
      if (lat != null && existing.lat !== lat) {
        existing.lat = lat;
        changed = true;
      }
      if (lng != null && existing.lng !== lng) {
        existing.lng = lng;
        changed = true;
      }
      if (changed) await users.save(existing);
      continue;
    }

    // Si alguien eliminó la cuenta demo desde la app, quedó con email anónimo
    // y soft-deleted. Se restaura con su ID fijo para no dejar la demo sin rol.
    const deleted = await users.findOne({
      where: { id: demo.id },
      withDeleted: true,
    });
    if (deleted?.deletedAt) {
      await users.restore(demo.id);
      passwordHash ??= await argon2.hash(DEMO_PASSWORD);
      Object.assign(deleted, demo, {
        email,
        passwordHash,
        emailVerifiedAt: new Date(),
        available: true,
        deletedAt: null,
      });
      await users.save(deleted);
      created += 1;
      continue;
    }

    passwordHash ??= await argon2.hash(DEMO_PASSWORD);

    try {
      await users.save(
        users.create({
          ...demo,
          email,
          passwordHash,
          emailVerifiedAt: new Date(),
          available: true,
        }),
      );
      created += 1;
    } catch (error) {
      // Carrera entre dos cold starts: si otro ya la creó, seguimos.
      const message = error instanceof Error ? error.message : String(error);
      if (!/duplicate|unique/i.test(message)) throw error;
    }
  }

  return created;
}

/**
 * Crea las vacantes de ejemplo que falten. Idempotente.
 *
 * Sirven para que el rol candidato/repartidor vea ofertas desde el primer
 * arranque, incluso cuando Vercel levanta una instancia nueva con SQLite vacío.
 */
export async function seedDemoJobs(dataSource: DataSource): Promise<number> {
  const jobs = dataSource.getRepository(Job);
  let created = 0;

  for (const demo of DEMO_JOBS) {
    const existing = await jobs.findOne({ where: { id: demo.id } });
    if (existing) {
      // Bases sembradas antes tenían las vacantes en Caracas. Se sincroniza la
      // ubicación para que Inicio/mapa muestren Coro, sin tocar fotos cargadas
      // por el usuario.
      let changed = false;
      const demoImage = (demo as { imageUrl?: string }).imageUrl;
      const demoLogo = (demo as { companyLogoUrl?: string }).companyLogoUrl;
      const location = (demo as { location?: string }).location;
      const lat = (demo as { lat?: number }).lat;
      const lng = (demo as { lng?: number }).lng;
      if (location && existing.location !== location) {
        existing.location = location;
        changed = true;
      }
      if (lat != null && existing.lat !== lat) {
        existing.lat = lat;
        changed = true;
      }
      if (lng != null && existing.lng !== lng) {
        existing.lng = lng;
        changed = true;
      }
      if (demoImage && !existing.imageUrl) {
        existing.imageUrl = demoImage;
        changed = true;
      }
      if (demoLogo && !existing.companyLogoUrl) {
        existing.companyLogoUrl = demoLogo;
        changed = true;
      }
      if (changed) await jobs.save(existing);
      continue;
    }

    try {
      await jobs.save(jobs.create({ ...demo }));
      created += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!/duplicate|unique/i.test(message)) throw error;
    }
  }

  return created;
}

/**
 * Da el plan "Comercio" a los comercios demo.
 *
 * Cada comercio sembrado tiene más de una publicación activa. Sin plan,
 * `createJob` permitiría 1 y el botón "Publicar" fallaría con "límite
 * alcanzado" al entrar con cualquiera de las cuentas de comercio. La
 * suscripción es idempotente y con ID fijo, igual que las cuentas.
 */
export async function seedDemoSubscription(dataSource: DataSource): Promise<number> {
  const subscriptions = dataSource.getRepository(Subscription);
  const plans = dataSource.getRepository(Plan);

  const plan = await plans.findOne({ where: { name: 'Comercio' } });
  if (!plan) return 0;

  const businesses = DEMO_USERS.filter((demo) => demo.role === UserRole.BUSINESS);
  let created = 0;

  for (const [index, business] of businesses.entries()) {
    const id = `c0a00000-0000-4000-8000-0000000002${String(index + 1).padStart(2, '0')}`;

    const existing = await subscriptions.findOne({ where: { userId: business.id } });
    if (existing) {
      // Bases anteriores apuntaban a "Premium"; se migran al plan único.
      if (
        existing.planId !== plan.id ||
        existing.status !== SubscriptionStatus.ACTIVE
      ) {
        existing.planId = plan.id;
        existing.status = SubscriptionStatus.ACTIVE;
        existing.provider = 'demo';
        existing.currentPeriodEnd = new Date(Date.now() + 365 * 86_400_000);
        await subscriptions.save(existing);
      }
      continue;
    }

    try {
      await subscriptions.save(
        subscriptions.create({
          id,
          userId: business.id,
          planId: plan.id,
          status: SubscriptionStatus.ACTIVE,
          provider: 'demo',
          currentPeriodEnd: new Date(Date.now() + 365 * 86_400_000),
        }),
      );
      created += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!/duplicate|unique/i.test(message)) throw error;
    }
  }

  return created;
}

/** Habilidades de las cuentas demo (idempotente). */
export async function seedDemoSkills(dataSource: DataSource): Promise<number> {
  const skills = dataSource.getRepository(Skill);
  let created = 0;

  for (const [userId, names] of Object.entries(DEMO_USER_SKILLS)) {
    for (const name of names) {
      const exists = await skills.findOne({ where: { userId, name } });
      if (exists) continue;
      try {
        await skills.save(skills.create({ userId, name }));
        created += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!/duplicate|unique/i.test(message)) throw error;
      }
    }
  }

  return created;
}

/**
 * Postulaciones demo entre las cuentas fantasma.
 *
 * Hacen que "Postulantes" (comercio) y "Mis postulaciones" (trabajador) no
 * aparezcan vacíos en una base recién sembrada.
 */
const DEMO_APPLICATIONS = [
  {
    id: 'c0a00000-0000-4000-8000-000000000301',
    jobId: 'c0a00000-0000-4000-8000-000000000101',
    userId: DEMO_USER_IDS.candidate,
    status: ApplicationStatus.SENT,
    coverLetter:
      'Tengo experiencia en atención al público y manejo de caja. Vivo cerca de la Av. Manaure y puedo empezar de inmediato.',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000302',
    jobId: 'c0a00000-0000-4000-8000-000000000103',
    userId: DEMO_USER_IDS.candidate,
    status: ApplicationStatus.REVIEWING,
    coverLetter:
      'Me interesa la atención al cliente remoto. Tengo buen manejo de WhatsApp, correo y computadora.',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000303',
    jobId: 'c0a00000-0000-4000-8000-000000000102',
    userId: DEMO_USER_IDS.delivery,
    status: ApplicationStatus.INTERVIEW,
    coverLetter:
      'Tengo moto propia, licencia vigente y conozco los sectores de Coro. Disponible para turnos de mañana y tarde.',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000304',
    jobId: 'c0a00000-0000-4000-8000-000000000101',
    userId: DEMO_USER_IDS.trabajador1,
    status: ApplicationStatus.ACCEPTED,
    coverLetter:
      'Cuatro años como cajera en bodegas del centro. Manejo cierres de caja e inventario.',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000305',
    jobId: 'c0a00000-0000-4000-8000-000000000111',
    userId: DEMO_USER_IDS.trabajador4,
    status: ApplicationStatus.SENT,
    coverLetter:
      'Tengo experiencia reponiendo anaqueles en supermercados y cargando mercancía.',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000306',
    jobId: 'c0a00000-0000-4000-8000-000000000107',
    userId: DEMO_USER_IDS.trabajador3,
    status: ApplicationStatus.REVIEWING,
    coverLetter:
      'Soy panadera y repostera. Puedo apoyar en la producción de pan y tortas desde temprano.',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000307',
    jobId: 'c0a00000-0000-4000-8000-000000000109',
    userId: DEMO_USER_IDS.trabajador5,
    status: ApplicationStatus.INTERVIEW,
    coverLetter:
      'Trabajé tres años como auxiliar de farmacia, con atención al público y control de inventario.',
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000308',
    jobId: 'c0a00000-0000-4000-8000-000000000112',
    userId: DEMO_USER_IDS.trabajador6,
    status: ApplicationStatus.SENT,
    coverLetter:
      'Tengo moto y experiencia en delivery de comidas. Conozco el centro de Coro.',
  },
] as const;

export async function seedDemoApplications(dataSource: DataSource): Promise<number> {
  const applications = dataSource.getRepository(Application);
  let created = 0;

  for (const demo of DEMO_APPLICATIONS) {
    const exists = await applications.findOne({ where: { id: demo.id } });
    if (exists) continue;
    try {
      await applications.save(applications.create({ ...demo }));
      created += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!/duplicate|unique/i.test(message)) throw error;
    }
  }

  return created;
}

/**
 * Chats demo con mensajes, para que la sección Chat y la opción de calificar
 * tengan contenido desde el primer arranque.
 */
const DEMO_THREADS = [
  {
    id: 'c0a00000-0000-4000-8000-000000000401',
    jobId: 'c0a00000-0000-4000-8000-000000000101',
    candidateId: DEMO_USER_IDS.candidate,
    companyId: DEMO_USER_IDS.business,
    lastMessage: 'Perfecto, te espero mañana a las 9:00 en el local.',
    unreadFor: [DEMO_USER_IDS.candidate],
    messages: [
      {
        id: 'c0a00000-0000-4000-8000-000000000501',
        senderId: DEMO_USER_IDS.candidate,
        text: 'Buenas tardes, me postulé para Asistente de tienda. ¿Sigue disponible?',
      },
      {
        id: 'c0a00000-0000-4000-8000-000000000502',
        senderId: DEMO_USER_IDS.business,
        text: '¡Hola! Sí, sigue abierto. ¿Tienes disponibilidad para turnos de mañana?',
      },
      {
        id: 'c0a00000-0000-4000-8000-000000000503',
        senderId: DEMO_USER_IDS.candidate,
        text: 'Sí, puedo desde las 8:00. Vivo cerca de la Av. Manaure.',
      },
      {
        id: 'c0a00000-0000-4000-8000-000000000504',
        senderId: DEMO_USER_IDS.business,
        text: 'Perfecto, te espero mañana a las 9:00 en el local.',
      },
    ],
  },
  {
    id: 'c0a00000-0000-4000-8000-000000000402',
    jobId: 'c0a00000-0000-4000-8000-000000000102',
    candidateId: DEMO_USER_IDS.delivery,
    companyId: DEMO_USER_IDS.business,
    lastMessage: 'Listo, nos vemos en la entrevista del jueves.',
    unreadFor: [DEMO_USER_IDS.business],
    messages: [
      {
        id: 'c0a00000-0000-4000-8000-000000000511',
        senderId: DEMO_USER_IDS.delivery,
        text: 'Hola, apliqué como repartidor. Tengo moto propia y licencia al día.',
      },
      {
        id: 'c0a00000-0000-4000-8000-000000000512',
        senderId: DEMO_USER_IDS.business,
        text: 'Excelente. ¿Puedes el jueves a las 10:00 para una entrevista corta?',
      },
      {
        id: 'c0a00000-0000-4000-8000-000000000513',
        senderId: DEMO_USER_IDS.delivery,
        text: 'Listo, nos vemos en la entrevista del jueves.',
      },
    ],
  },
] as const;

export async function seedDemoChat(dataSource: DataSource): Promise<number> {
  const threads = dataSource.getRepository(ChatThread);
  const participants = dataSource.getRepository(ThreadParticipant);
  const messages = dataSource.getRepository(Message);
  let created = 0;

  for (const demo of DEMO_THREADS) {
    const exists = await threads.findOne({ where: { id: demo.id } });
    if (!exists) {
      try {
        await threads.save(
          threads.create({
            id: demo.id,
            jobId: demo.jobId,
            candidateId: demo.candidateId,
            companyId: demo.companyId,
            lastMessage: demo.lastMessage,
          }),
        );
        created += 1;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (!/duplicate|unique/i.test(message)) throw error;
      }
    }

    for (const userId of [demo.candidateId, demo.companyId]) {
      const joined = await participants.findOne({
        where: { threadId: demo.id, userId },
      });
      if (joined) continue;
      await participants.save(
        participants.create({
          threadId: demo.id,
          userId,
          unreadCount: (demo.unreadFor as readonly string[]).includes(userId) ? 1 : 0,
        }),
      );
    }

    for (const message of demo.messages) {
      const existsMessage = await messages.findOne({ where: { id: message.id } });
      if (existsMessage) continue;
      await messages.save(
        messages.create({
          id: message.id,
          threadId: demo.id,
          senderId: message.senderId,
          text: message.text,
        }),
      );
    }
  }

  return created;
}
