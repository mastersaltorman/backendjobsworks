# ChambaYa Backend

NestJS + TypeScript + **SQLite embebido** (`sql.js`). Contrato canónico en [`BACKEND.md`](./BACKEND.md).

Arranca con Node y npm: **sin Docker, Postgres, Redis, Meilisearch ni `.env` obligatorio**.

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
| `npm run migrate` | Crea/actualiza `SQLITE_PATH` (default `./chambaya.sqlite`) y siembra planes |
| `npm run start:dev` | Migración + Nest en modo watch |
| `npm run start` | Migración + Nest |
| `npm run start:prod` | Migración + `dist/main` |
| `npm run build` | Compila a `dist/` |
| `npm run typecheck` | `tsc --noEmit` |

## Estructura

```text
src/
  main.ts                 bootstrap (prefijo /v1, ValidationPipe, helmet, CORS, filtro)
  app.module.ts           configuración validada con defaults, TypeORM sql.js, throttler
  common/                 enums, decoradores, guard de roles, filtro, paginación, Haversine
  database/               entidades TypeORM y migración/seed
  docs/                   Swagger, alias FastAPI y documentos Markdown
  health/                 liveness/readiness (SQLite)
  modules/
    auth/                 registro, login, refresh rotado, OAuth, reset
    users/                perfil, disponibilidad, ratings recibidos, borrado lógico
    jobs/                 CRUD con cuota por plan y búsqueda geoespacial Haversine
    applications/         postulación, estados, regla delivery→home_service
    favorites/            PUT/DELETE idempotentes
    chat/                 REST + gateway Socket.IO (/v1/ws/chat)
    ratings/              ambos sentidos, unicidad por relación
    business/             búsqueda de candidatos, planes, suscripciones
    notifications/        in-app + push FCM best-effort
    files/                upload local con validación MIME y URLs firmadas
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
PORT=3001
SQLITE_PATH=./chambaya.sqlite
JWT_SECRET=dev_access_secret_change_me
JWT_REFRESH_SECRET=dev_refresh_secret_change_me
LOCAL_STORAGE_PATH=./storage
CORS_ORIGIN=*
```

## Pendiente conocido para producción

- Enviar emails de verificación/reset (el token ya se persiste; falta transporte SMTP).
- Sustituir el storage local por S3/R2 (la interfaz del módulo `files` ya devuelve URLs firmadas).
- Webhook de Stripe para suscripciones (hoy el provider `manual` habilita el plan).
- Migraciones versionadas y backups del archivo SQLite.
- Tests e2e y CI.
- `npm audit --omit=dev` reporta avisos moderados transitivos de TypeORM 0.3.x.
