# Backend – ChambaYa

Documento de diseño **y contrato canónico** del backend de **ChambaYa** (búsqueda de empleo, servicios a domicilio, chat y modo empresa).

> Este archivo es la **única fuente de verdad** del contrato API. Existe una copia antigua en el repo de Flutter (`appflutter/job_search_app/BACKEND.md`) que quedó deprecada y debe reemplazarse por un puntero a este documento; la app debe generar sus DTOs desde los esquemas de la sección 12.

---

## 1. Stack tecnológico (implementado)

### 1.1 Backend

- **Node.js 22+ (probado con 24.13) + TypeScript + NestJS 11**: modular, validación, JWT y WebSockets nativos.
- **REST + WebSockets (Socket.IO) opcionales**. GraphQL queda fuera del MVP.
- **Persistencia local: SQLite embebido con `sql.js`** mediante TypeORM (`type: 'sqljs'`, `autoSave: true`). No requiere servidor de base de datos, compilación nativa ni Docker. En producción se puede usar PostgreSQL con `DATABASE_URL` (Neon, Supabase, RDS…).
- Búsqueda geoespacial con **Haversine en JavaScript** (`src/common/geo.ts`), sin PostGIS.
- Archivos en directorio local (`LOCAL_STORAGE_PATH`) o **Vercel Blob** (`STORAGE_DRIVER=blob`), con URLs firmadas para archivos privados.
- Push FCM **best-effort**; si no hay credenciales, la notificación in-app igual se persiste.

### 1.2 Lo que NO hace falta para arrancar

```text
Docker / Docker Compose   NO
PostgreSQL / PostGIS      NO
Redis                     NO
Meilisearch               NO
MinIO / S3                NO
.env                      NO (tiene defaults de desarrollo)
```

Un solo comando desde el repo:

```powershell
npm install
npm run start:dev
```

Para **producción en Vercel** la demo funciona sin servicios externos: SQLite en `/tmp` y cuentas demo sembradas en cada arranque. Para persistencia real se agrega `DATABASE_URL` (PostgreSQL) y archivos en Vercel Blob. El adapter de Socket.IO de NestJS no corre en Vercel Functions; allí se usa chat por REST/polling (`ENABLE_WEBSOCKETS=false`). Guía: [`DEPLOY.md`](./DEPLOY.md).

### 1.3 Seguridad

- JWT access (15 min) + refresh (7 días) con **hash en DB, rotación y detección de reuso** por `family_id`.
- OAuth2 (Google y Apple), contraseñas con **argon2id**.
- Rate limiting en memoria: auth 10 req/min, apply 5/min, upload 10/min, global 100/min.
- CORS configurable (en producción exige lista explícita en `CORS_ORIGIN`), Helmet, validación con `class-validator` + `class-transformer`.
- **Autorización a nivel de objeto** (dueño de job/thread/application), no solo por rol.

---

## 2. Arquitectura

**Monolito modular de NestJS.** Los módulos son unidades internas; se podrán extraer a servicios independientes cuando el tráfico lo justifique.

```text
Flutter App ──HTTPS/WSS──► API (NestJS, prefijo /v1)
                               │
      ┌────────┬────────┬───────┼────────┬──────────┬───────────┐
      │ auth   │ users  │ jobs  │ chat   │ business │ notify    │
      │ applications │ favorites │ ratings │ files │ audit     │
      └────────┴────────┴───────┴────────┴──────────┴───────────┘
                               │
                    SQLite (sql.js, archivo local)
                 storage local + FCM best-effort
```

Módulos: `auth`, `users`, `jobs`, `applications`, `favorites`, `chat`, `ratings`, `business`, `notifications`, `files`, `health`, `docs`.

Reglas transversales:

- Prefijo global `/v1`. Respuestas paginadas siempre con `{ items, page, limit, total }`.
- **Formato JSON en el wire: `snake_case`**. Los DTOs Dart usan `camelCase` y hacen mapeo explícito `fromJson`/`toJson`.
- Los enums viajan como **strings** (no números), con los valores exactos de la sección 3.

---

## 3. Enums y convenciones

```ts
user_role            = 'candidate' | 'business' | 'delivery' | 'admin'
vehicle_type         = 'bike' | 'motorcycle' | 'car' | 'walk'
job_type            = 'onsite' | 'remote' | 'hybrid' | 'home_service'
job_status           = 'active' | 'filled' | 'closed'
application_status   = 'sent' | 'reviewing' | 'interview' | 'rejected' | 'accepted'
subscription_status  = 'active' | 'past_due' | 'canceled' | 'expired'
notification_type    = 'new_application' | 'status_change' | 'new_message' | 'nearby_job' | 'rating'
```

- `delivery` es un rol de producto real: requiere `vehicle_type` y solo puede postularse a empleos `home_service`.
- `admin` es interno y nunca se asigna desde el registro público.
- `A domicilio` en la UI equivale a `home_service` en el wire.
- IDs: UUID (excepto `audit_logs.id`, entero autoincremental).
- Fechas: ISO 8601 en respuestas; en SQLite se guardan como `datetime`.
- `lat`/`lng` ajenos se devuelven con **3 decimales**. El valor exacto es dato sensible.

---

## 4. Persistencia (SQLite)

Archivo por defecto: `./chambaya.sqlite` (`SQLITE_PATH`). `npm run migrate` crea/actualiza el esquema de forma idempotente con TypeORM y siembra los planes `Básico`, `Premium` y `Enterprise`.

Mapeo de tipos respecto al diseño original en Postgres:

| Diseño anterior | Implementación actual |
|---|---|
| `uuid` | `uuid` generado por TypeORM |
| `enum` | `varchar` validado en DTO/servicio |
| `jsonb` | `simple-json` |
| `timestamptz` | `datetime` |
| `numeric` / `double precision` | `float` |
| `inet` | `varchar` |
| `geography(Point,4326)` + GIST | eliminado; distancia calculada con Haversine |

Tablas: `users`, `skills`, `jobs`, `job_tags`, `job_skills`, `applications`, `favorites`, `chat_threads`, `thread_participants`, `messages`, `ratings`, `plans`, `subscriptions`, `files`, `notifications`, `push_tokens`, `oauth_accounts`, `refresh_sessions`, `password_reset_tokens`, `audit_logs`.

Notas:

- `deleted_at` implementa borrado lógico de `users`, `jobs` y `messages`.
- `requirements`, `benefits`, `features` y `data` se serializan como JSON texto.
- `rating_cache` se mantiene desde el servicio de ratings; no se escribe desde el cliente.
- No hay columnas generadas ni índices espaciales; el filtrado por radio se hace en memoria sobre el resultset filtrado.

---

## 5. Endpoints REST (`/v1`)

Convenciones: JSON `snake_case`, paginación `page` (desde 1) y `limit` (1–50, default 20), errores con `{ error: { code, message, details? }, meta: {...} }`.

### Auth

- `POST /v1/auth/register` — `role: candidate|business|delivery`; `vehicle_type` obligatorio si `delivery`.
- `POST /v1/auth/login`
- `POST /v1/auth/refresh` — rota el refresh; reuso de un token revocado invalida toda la familia.
- `POST /v1/auth/logout` — revoca la sesión.
- `POST /v1/auth/oauth/google` · `POST /v1/auth/oauth/apple`
- `POST /v1/auth/forgot-password` · `POST /v1/auth/reset-password`

> `verify-email` queda pendiente: el token ya se persiste, pero falta el transporte SMTP.

### Users

- `GET /v1/users/me` · `PATCH /v1/users/me` · `PATCH /v1/users/me/availability`
- `GET /v1/users/:id` — perfil público con coordenadas aproximadas.
- `GET /v1/users/:id/ratings`
- `DELETE /v1/users/me` — borrado lógico + anonimización.

### Jobs

- `GET /v1/jobs` — filtros `q, category, type, status, lat, lng, radius, urgent, page, limit`. Con `lat/lng` se filtra por radio con Haversine; sin ellos se ordena por `created_at`.
- `GET /v1/jobs/:id`
- `POST /v1/jobs` (business, con cuota según suscripción)
- `PATCH /v1/jobs/:id` (solo owner)
- `DELETE /v1/jobs/:id` (solo owner)
- `GET /v1/jobs/search/suggest?q=` — autocompletado sobre los jobs almacenados.

`/v1/jobs/nearby` no existe: `GET /v1/jobs?lat=&lng=&radius=` lo reemplaza.

### Applications

- `POST /v1/jobs/:jobId/apply` — `delivery` solo puede postularse a `home_service`.
- `GET /v1/applications/me?status=&page=&limit=`
- `GET /v1/jobs/:jobId/applications` (owner del job)
- `PATCH /v1/applications/:id/status` (owner del job)

### Favorites

- `PUT /v1/favorites/:jobId` — idempotente.
- `DELETE /v1/favorites/:jobId`
- `GET /v1/favorites?page=&limit=`

### Chat

- `GET /v1/chat/threads?page=&limit=` — incluye `unread_count` **del usuario actual**.
- `GET /v1/chat/threads/:id/messages?before=&limit=`
- `POST /v1/chat/threads/:id/messages` — fallback REST.
- `POST /v1/chat/threads/:id/read`
- WebSocket `/v1/ws/chat` — token en el handshake; eventos `thread:join`, `message:send`, `message:read`, `typing`, `message:new`, `ready`.

### Ratings

- `POST /v1/ratings` — ambos sentidos; valida participación en el job.
- `GET /v1/ratings/user/:id?page=&limit=` (equivalente a `GET /v1/users/:id/ratings`).

### Business / Planes

- `GET /v1/business/candidates?q=&skill=&lat=&lng=&radius=` — scoring por skills + distancia.
- `GET /v1/plans`
- `POST /v1/subscriptions` (business; provider `manual` habilita el plan)
- `GET /v1/subscriptions/me`

### Notificaciones / Archivos / Sistema

- `GET /v1/notifications?unread=&page=&limit=`
- `PATCH /v1/notifications/:id/read` · `PATCH /v1/notifications/read-all`
- `POST /v1/notifications/push-token`
- `POST /v1/files/upload` — multipart; CVs privados con URL firmada, resto público.
- `GET /v1/files/:id/raw` · `GET /v1/files/:id/download`
- `GET /v1/health` (liveness) · `GET /v1/health/ready` (SQLite up/down).
- Documentación estilo FastAPI: `GET /docs` (Swagger UI) y `GET /openapi.json` (OpenAPI).
- Alias bajo el prefijo: `/v1/docs` y `/v1/docs-json`. Markdown: `/v1/docs/contract`, `/v1/docs/handoff`, `/v1/docs/readme`.

---

## 6. Búsqueda geoespacial

Implementada en `src/common/geo.ts` con la fórmula de Haversine:

```text
distancia_m = 2 * R * asin(sqrt(sin²(Δlat/2) + cos(lat1)cos(lat2)sin²(Δlng/2)))
```

- `radius` se expresa en **kilómetros**; `distance_m` se devuelve en **metros**.
- Se aplica a `GET /v1/jobs` y `GET /v1/business/candidates`.
- No hay PostGIS, GIST ni columnas generadas. Para el MVP (datos locales) es suficiente; para gran escala se migraría a un índice espacial real.

---

## 7. Seguridad

- Access token 15 min; refresh 7 días con **hash en DB**, rotación en cada uso y detección de reuso por `family_id`.
- Web: refresh en cookie `httpOnly; secure; sameSite=strict`. Móvil: `flutter_secure_storage`; **nunca** cookie en Flutter.
- Argon2id con parámetros configurables; password reset con token de un solo uso y TTL de 30 min.
- RBAC por rol **+ guardas de propiedad** en cada recurso (`owner_id`, `candidate_id`, `company_id`). Sin esto hay IDOR.
- Rate limiting: auth 10 req/min, apply 5/min, upload 10/min, global 100/min. En Vercel es por instancia (memoria), no global.
- CVs **nunca** en CDN público: storage local privado + URL firmada de 5 min. Avatares e imágenes de empleo son públicos.
- Sanitización de MIME, límite 10 MB, Helmet/CSP, CORS por dominio, HTTPS y HSTS en producción.
- `audit_logs` para login, registro, cambio de estado, publicación y borrado.

---

## 8. Notificaciones

- Eventos: nueva postulación, cambio de estado, mensaje nuevo, empleo cercano, calificación recibida.
- La fila en `notifications` se escribe siempre; el push FCM es best-effort (no bloquea la request).
- Push tokens por dispositivo en `push_tokens`, plataforma `android | ios`.

---

## 9. Límites y rendimiento

- Paginación obligatoria en todos los listados (`page`, `limit` ≤ 50).
- Índices B-tree en campos de filtro (`role`, `status/category/type`, `created_at`, `user_id`).
- Storage local bajo `LOCAL_STORAGE_PATH`; `SIGNED_URL_TTL_SECONDS` controla la validez de URLs firmadas.
- Backups: copiar el archivo `SQLITE_PATH`. No hay worker BullMQ ni cache Redis en este MVP.

---

## 10. Integración con Flutter

- Base URL por entorno (`dev/staging/prod`), nunca hardcoded en el código.
- Cliente `dio` con interceptores: JWT, refresh **single-flight** (evitar tormenta de 401), retry con backoff y errores centralizados.
- `snake_case` en el wire; DTOs Dart en `camelCase` con `fromJson`/`toJson` generados desde la sección 12.
- `socket_io_client` para `/v1/ws/chat`; `flutter_secure_storage` para tokens; FCM para push.
- Estados de la UI: `sent→Enviada`, `reviewing→En revisión`, `interview→Entrevista`, `rejected→Rechazada`, `accepted→Aceptada`; `home_service→A domicilio`, `onsite→Presencial`, `remote→Remoto`, `hybrid→Híbrido`.
- Campo `vehicle_type` visible solo para `role = delivery`.
- Los IDs de empleo son UUID (`job_1` solo existe en `MockData`: no debe usarse contra la API).

---

## 11. Variables de entorno

No son obligatorias. `.env.example` documenta los valores por defecto:

```dotenv
NODE_ENV=development
PORT=3001
API_PREFIX=/v1
SQLITE_PATH=./chambaya.sqlite
JWT_SECRET=dev_access_secret_change_me
JWT_REFRESH_SECRET=dev_refresh_secret_change_me
JWT_ACCESS_TTL=15m
JWT_REFRESH_TTL=7d
JWT_RESET_TTL=30m
LOCAL_STORAGE_PATH=./storage
SIGNED_URL_TTL_SECONDS=300
CORS_ORIGIN=*            # dev: refleja cualquier Origin; prod: lista separada por comas
FCM_SERVER_KEY=          # opcional; si falta, push best-effort
```

En desarrollo `CORS_ORIGIN=*` refleja el `Origin` de la request (con `Access-Control-Allow-Credentials: true`) para que funcione Flutter web, Vite, Metro o el emulador sin configurar nada. En producción se debe poner una lista explícita, por ejemplo `CORS_ORIGIN=https://app.chambaya.ve,https://admin.chambaya.ve`.

Validación al arrancar con Joi (fail-fast). En producción, secretos desde un gestor (Vault/SSM), nunca en archivos versionados.

---

## 12. Esquemas JSON canónicos (para generar DTOs)

```jsonc
// Job
{
  "id": "uuid",
  "owner_id": "uuid",
  "title": "string",
  "company": "string",
  "company_logo_url": "string|null",
  "location": "string|null",
  "lat": "number|null", "lng": "number|null",
  "distance_m": "number|null",          // solo en listados con lat/lng
  "salary_min": "number|null", "salary_max": "number|null", "currency": "USD",
  "type": "onsite|remote|hybrid|home_service",
  "category": "string",
  "description": "string|null",
  "requirements": ["string"], "benefits": ["string"],
  "tags": ["string"], "skills": ["string"],
  "urgent": "boolean", "status": "active|filled|closed",
  "image_url": "string|null", "is_featured": "boolean",
  "rating": "number",                    // rating_cache
  "posted_at": "ISO-8601",               // = created_at
  "updated_at": "ISO-8601"
}

// User (público)
{
  "id": "uuid", "name": "string", "title": "string|null", "bio": "string|null",
  "avatar_url": "string|null", "location": "string|null",
  "lat": "number|null", "lng": "number|null",   // aproximados (3 decimales)
  "role": "candidate|business|delivery|admin",
  "vehicle_type": "bike|motorcycle|car|walk|null",
  "skills": ["string"], "experience_years": "number",
  "available": "boolean", "vip": "boolean", "rating": "number",
  "created_at": "ISO-8601"
}

// Application
{
  "id": "uuid", "job_id": "uuid", "user_id": "uuid",
  "status": "sent|reviewing|interview|rejected|accepted",
  "cover_letter": "string|null", "cv_url": "string|null",
  "created_at": "ISO-8601", "updated_at": "ISO-8601"
}

// ChatThread / Message
{
  "thread": { "id": "uuid", "job_id": "uuid|null", "candidate_id": "uuid", "company_id": "uuid",
              "last_message": "string|null", "unread_count": "number", "updated_at": "ISO-8601" },
  "message": { "id": "uuid", "thread_id": "uuid", "sender_id": "uuid", "text": "string",
               "read_at": "ISO-8601|null", "created_at": "ISO-8601" }
}

// Rating / Plan
{
  "rating": { "id": "uuid", "rater_id": "uuid", "rated_id": "uuid", "job_id": "uuid|null",
              "score": "number", "comment": "string|null", "created_at": "ISO-8601" },
  "plan": { "id": "uuid", "name": "string", "price": "number", "currency": "string",
            "max_publications": "number", "features": ["string"] }
}
```

---

## 13. Verificación rápida

```powershell
npm install
npm run typecheck
npm run build
npm run start:dev
```

Comprobaciones HTTP:

```powershell
Invoke-RestMethod http://localhost:3001/v1/health
Invoke-RestMethod http://localhost:3001/v1/health/ready
Invoke-RestMethod http://localhost:3001/v1/plans
Invoke-RestMethod http://localhost:3001/v1/jobs
Invoke-WebRequest http://localhost:3001/docs -UseBasicParsing
Invoke-RestMethod http://localhost:3001/openapi.json
```

Este documento es la guía de construcción del backend y el contrato que la app Flutter debe consumir. Cualquier cambio de contrato se versiona con el prefijo `/v1` (o `/v2` si es rompiente) y se refleja primero acá.
