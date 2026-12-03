# ChambaYa Backend

NestJS + TypeScript con **SQLite embebido** (`sql.js`) para desarrollo local. Contrato canónico en [`BACKEND.md`](./BACKEND.md).

Arranca con Node y npm: **sin Docker, Postgres, Redis, Meilisearch ni `.env` obligatorio**.

Para producción hay soporte opcional de **PostgreSQL** (`DATABASE_URL`) y **Vercel Blob**; ver [`DEPLOY.md`](./DEPLOY.md).

## Requisitos

- Node.js 22+ (probado con 24.13.0) y npm.
- Nada más. La base se crea sola en `./chambaya.sqlite`.

## Arranque

```powershell
npm install
npm run start:dev
```

Si querés usar otro puerto:

```powershell
$env:PORT=3002; npm run start:dev
```

API: `http://localhost:3001/v1` · Health: `/v1/health` y `/v1/health/ready`.

`start`, `start:dev` y `start:prod` ejecutan `npm run migrate` antes de arrancar. La migración es idempotente: crea/actualiza el esquema con TypeORM y siembra los planes.

## Usuarios demo (prototipo)

La app **no expone registro público**. Para probar cada tipo de cuenta hay usuarios ya creados:

| Tipo | Email | Contraseña |
|---|---|---|
| Candidato | `candidato@chambaya.com` | `Chamba123!` |
| Comercio | `comercio@chambaya.com` | `Chamba123!` |
| Repartidor | `repartidor@chambaya.com` | `Chamba123!` |

```powershell
npm run seed:demo
```

Ese comando **borra los usuarios actuales y sus datos asociados** (jobs, postulaciones, chats, favoritos, etc.), deja los planes y recrea las tres cuentas. Es idempotente: podés correrlo de nuevo cuando quieras volver al estado limpio.

- Cambiar la contraseña: definí `DEMO_PASSWORD` antes de ejecutar el script.
- En producción/Vercel exige `--force` para evitar borrados accidentales.
- `POST /v1/auth/register` sigue existiendo en la API, pero la app ya no lo usa.

## Despliegue en Vercel

Guía completa: [`DEPLOY.md`](./DEPLOY.md). Resumen:

1. Crear un Postgres gestionado (Neon) y copiar la URL *pooled* en `DATABASE_URL`.
2. Crear un store de **Vercel Blob** privado y conectarlo al proyecto (`BLOB_ACCESS=private`).
3. Configurar `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGIN` y `ENABLE_WEBSOCKETS=false`.
4. Inicializar el esquema con `npm run migrate` (o `DB_SYNCHRONIZE=true` en el primer deploy).
5. Importar el repo en Vercel; `vercel.json` ya fija `framework: nestjs`.

En Vercel el chat funciona por REST/polling. Socket.IO requiere un servidor Node persistente (Render, Railway, Fly.io); ver la alternativa en `DEPLOY.md`.

## Documentación servida por el backend

| Ruta | Contenido |
|---|---|
| `/docs` | Swagger UI, alias estilo FastAPI |
| `/openapi.json` | Especificación OpenAPI JSON, alias estilo FastAPI |
| `/v1/docs` | Swagger UI bajo el prefijo de la API |
| `/v1/docs-json` | Especificación OpenAPI JSON bajo el prefijo |
| `/v1/docs/contract` | `BACKEND.md` en Markdown |
| `/v1/docs/handoff` | `HANDOFF.md`: brief para el agente que implementará la app Flutter |
| `/v1/docs/readme` | `README.md` |

## Scripts

| Script | Uso |
|---|---|
| `npm run migrate` | Crea/actualiza el esquema en SQLite local o en `DATABASE_URL` (Postgres) y siembra planes |
| `npm run start:dev` | Migración + Nest en modo watch |
| `npm run start` | Migración + Nest |
| `npm run start:prod` | Migración + `dist/main` |
| `npm run build` | Compila a `dist/` y copia la documentación (`postbuild`) |
| `npm run typecheck` | `tsc --noEmit` |

## Estructura

```text
src/
  main.ts                 bootstrap (prefijo /v1, ValidationPipe, helmet, CORS, filtro)
  app.module.ts           configuración validada, TypeORM (Postgres o sql.js), throttler
  common/                 enums, decoradores, guard de roles, filtro, paginación, Haversine, CORS
  database/               entidades TypeORM, configuración de DB y migración/seed
  docs/                   Swagger, alias FastAPI y documentos Markdown
  health/                 liveness/readiness (DB) y modo realtime
  modules/
    auth/                 registro, login, refresh rotado, OAuth, reset
    users/                perfil, disponibilidad, ratings recibidos, borrado lógico
    jobs/                 CRUD con cuota por plan y búsqueda geoespacial Haversine
    applications/         postulación, estados, regla delivery→home_service
    favorites/            PUT/DELETE idempotentes
    chat/                 REST + gateway Socket.IO opcional (/v1/ws/chat)
    ratings/              ambos sentidos, unicidad por relación
    business/             búsqueda de candidatos, planes, suscripciones
    notifications/        in-app + push FCM best-effort
    files/                upload local o Vercel Blob, validación MIME y URLs firmadas
```

## Contrato

- JSON en `snake_case`; DTOs Flutter en `camelCase` con mapeo explícito.
- Prefijo `/v1`; paginación `{ items, page, limit, total }`.
- Errores `{ error: { code, message, details? }, meta: {...} }`.
- Roles: `candidate | business | delivery | admin`. `delivery` requiere `vehicle_type`.
- Tipos de job: `onsite | remote | hybrid | home_service` (`A domicilio` = `home_service`).
- Coordenadas ajenas se devuelven con 3 decimales.

## Configuración opcional

`.env` no es necesario. Si querés personalizar, copiá `.env.example` a `.env`:

```dotenv
# Local (por defecto)
PORT=3001
SQLITE_PATH=./chambaya.sqlite
JWT_SECRET=dev_access_secret_change_me
JWT_REFRESH_SECRET=dev_refresh_secret_change_me
LOCAL_STORAGE_PATH=./storage
CORS_ORIGIN=*

# Producción / Vercel
# DATABASE_URL=postgresql://...-pooler.../neondb?sslmode=require
# DB_SSL=true
# STORAGE_DRIVER=blob
# BLOB_ACCESS=private
# ENABLE_WEBSOCKETS=false
```

## Pendiente conocido para producción

- Enviar emails de verificación/reset (el token ya se persiste; falta transporte SMTP).
- Webhook de Stripe para suscripciones (hoy el provider `manual` habilita el plan).
- Migraciones versionadas de TypeORM y backups de PostgreSQL (hoy `synchronize` cubre el MVP).
- Socket.IO real en Vercel: usar un host Node persistente o un proveedor realtime externo.
- Rate limiting global (el throttler actual es en memoria por instancia).
- Tests e2e y CI.
- `npm audit --omit=dev` reporta avisos moderados transitivos de TypeORM 0.3.x.
