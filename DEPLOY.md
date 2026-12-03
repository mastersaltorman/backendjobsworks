# Despliegue en Vercel

Esta guía deja el backend ChambaYa corriendo en Vercel con **PostgreSQL gestionado** y **Vercel Blob**. El modo local sigue igual: SQLite embebido y carpeta `./storage`, sin Docker ni servicios externos.

> **Resumen:** Vercel no puede persistir el `chambaya.sqlite` ni los archivos de `./storage`, y el adapter de Socket.IO de NestJS no corre dentro de una Function. Por eso el deploy usa Neon (o cualquier Postgres) + Vercel Blob, y el chat funciona por REST/polling (`ENABLE_WEBSOCKETS=false`). Para Socket.IO real hace falta un servidor Node persistente (Render, Railway, Fly.io, etc.); ver [alternativa](#alternativa-con-socketio-real).

---

## 1. Arquitectura por entorno

| Pieza | Local | Vercel |
|---|---|---|
| Base de datos | `sql.js` → `./chambaya.sqlite` | PostgreSQL vía `DATABASE_URL` (Neon recomendado) |
| Archivos | `./storage` | Vercel Blob (`BLOB_ACCESS=private`) |
| Chat en tiempo real | Socket.IO en `/v1/ws/chat` | REST + polling (`ENABLE_WEBSOCKETS=false`) |
| Proceso | `npm run start:dev` | Vercel Function (Fluid compute) |
| Docs | `/docs`, `/openapi.json` | Igual; los `.md` se copian a `dist/docs-content` en el build |

Sin `DATABASE_URL`, en local se usa SQLite. **En Vercel el arranque falla a propósito** si falta `DATABASE_URL`, para no escribir en un filesystem efímero.

---

## 2. Crear la base en Neon

1. Entrá a [neon.tech](https://neon.tech) y creá un proyecto.
2. Elegí una región cercana a la región de Vercel (`iad1` → `us-east-1`).
3. En **Connection string**, activá **Pooled connection** y copiá la URL. Se ve así:

   ```text
   postgresql://usuario:password@ep-xxx-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require
   ```

4. Guardala como `DATABASE_URL`. El pooler es importante en serverless: muchas instancias abren pocas conexiones cada una.

> También sirve Supabase, RDS, Railway Postgres o un Postgres propio. Solo necesitás una URL y, si es gestionado, TLS (`DB_SSL=true`).

---

## 3. Crear el store de Vercel Blob

1. En el proyecto de Vercel: **Storage → Create → Blob**.
2. Elegí **Private** (recomendado: los CV no quedan públicos) y un nombre.
3. Conectá el store al proyecto en **Production** y **Preview** (y **Development** si querés probar local con `vercel env pull`).
4. Vercel agrega `BLOB_STORE_ID` y usa OIDC (`VERCEL_OIDC_TOKEN`) automáticamente. No hace falta pegar un token estático.
5. Configurá `BLOB_ACCESS=private` para que coincida con el store.

> Si preferís un token estático (por ejemplo para correr fuera de Vercel), agregá `BLOB_READ_WRITE_TOKEN` y `STORAGE_DRIVER=blob`.

El backend guarda en `FileRecord.storageKey` la URL opaca del blob. El acceso sigue pasando por `/v1/files/:id/raw` (público autenticado) o `/v1/files/:id/download?token=...` (firmado), así que la URL del store nunca se expone al cliente.

---

## 4. Variables de entorno en Vercel

Configuralas en **Project → Settings → Environment Variables** o con `vercel env add`. Marcá **Production** y **Preview** según corresponda.

### Obligatorias

| Variable | Ejemplo / valor | Notas |
|---|---|---|
| `DATABASE_URL` | `postgresql://...-pooler.../neondb?sslmode=require` | Usar la URL *pooled* de Neon |
| `JWT_SECRET` | `openssl rand -base64 48` | Mínimo 16 caracteres; no reutilizar el de dev |
| `JWT_REFRESH_SECRET` | `openssl rand -base64 48` | Distinto de `JWT_SECRET` |
| `CORS_ORIGIN` | `https://app.tudominio.com` | Lista separada por comas; sin barra final |

### Recomendadas

| Variable | Valor | Notas |
|---|---|---|
| `NODE_ENV` | `production` | Vercel ya lo define, pero explicitarlo no molesta |
| `DB_SSL` | `true` | `false` solo para Postgres local sin TLS |
| `DB_SYNCHRONIZE` | `true` | Crea el esquema en el primer arranque; para producción formal pasá a migraciones y `false` |
| `DB_POOL_MAX` | `3` | Pool pequeño por instancia |
| `ENABLE_WEBSOCKETS` | `false` | Chat por REST en Vercel |
| `BLOB_ACCESS` | `private` | Debe coincidir con el store |
| `UPLOAD_MAX_MB` | `4` | Vercel limita el body de una Function a 4.5 MB |
| `JWT_ACCESS_TTL` | `15m` | |
| `JWT_REFRESH_TTL` | `7d` | |
| `SIGNED_URL_TTL_SECONDS` | `300` | URLs firmadas de CV |
| `API_PREFIX` | `v1` | Dejar `v1`, sin barra inicial |

### Opcionales

| Variable | Notas |
|---|---|
| `STORAGE_DRIVER` | `local` o `blob`; por defecto detecta Blob si hay store/token |
| `DEMO_PASSWORD` | Contraseña de las cuentas demo; por defecto `Chamba123!`. Solo aplica al crear cuentas nuevas |
| `BLOB_READ_WRITE_TOKEN` | Solo si no usás OIDC |
| `FCM_SERVER_KEY` | Push best-effort; sin esto la notificación in-app igual se guarda |
| `DB_CONNECT_TIMEOUT_MS` | Por defecto `10000` |

No subas secretos al repo. `.env`, `.env.local` y `.env.production` están ignorados.

---

## 5. Inicializar el esquema

**No hay que correr nada desde tu PC.** Dejá `DB_SYNCHRONIZE=true` en el primer deploy: en el arranque de la Function, TypeORM crea/actualiza las tablas y el `DatabaseSeeder` siembra los planes (`Básico`, `Premium`, `Enterprise`) y las cuentas demo (`candidato@`, `comercio@`, `repartidor@chambaya.com`). Todo es idempotente.

Verificá con `GET /v1/health/ready` y después probá un login contra `/v1/auth/login`.

> Para producción real conviene pasar a migraciones versionadas y `DB_SYNCHRONIZE=false`. Para esta demo, `synchronize` alcanza.

Para **resetear** los datos (borrar usuarios, jobs, postulaciones, chats, etc.) sí hace falta ejecutar el script apuntando a la base remota, porque borra datos a propósito:

```powershell
$env:DATABASE_URL="postgresql://...-pooler.../neondb?sslmode=require"
$env:DB_SSL="true"
npm run seed:demo -- --force
```

---

## 6. Desplegar

### Opción A: Git + dashboard

1. Subí el repo a GitHub/GitLab.
2. En Vercel: **Add New → Project → Import**.
3. Vercel detecta NestJS con `vercel.json` (`framework: "nestjs"`). No cambies el build command: usa `npm run build`.
4. Cargá las variables del punto 4 y deployá.

### Opción B: Vercel CLI

```powershell
npm i -g vercel
vercel login
vercel link
vercel env add DATABASE_URL production
vercel env add JWT_SECRET production
vercel env add JWT_REFRESH_SECRET production
vercel env add CORS_ORIGIN production
vercel env add ENABLE_WEBSOCKETS production   # false
vercel env add BLOB_ACCESS production         # private
vercel env add UPLOAD_MAX_MB production       # 4
vercel --prod
```

Para traer las variables a local (incluye el token OIDC de desarrollo):

```powershell
vercel env pull .env.local
```

### Verificación

```powershell
curl https://TU-PROYECTO.vercel.app/v1/health
curl https://TU-PROYECTO.vercel.app/v1/health/ready
```

Esperado:

```json
{ "status": "ok", "uptime": 1.2, "realtime": "rest" }
{ "status": "ready", "database": "up", "engine": "postgres" }
```

También:

- Swagger UI: `https://TU-PROYECTO.vercel.app/docs`
- OpenAPI JSON: `https://TU-PROYECTO.vercel.app/openapi.json`
- Contrato: `https://TU-PROYECTO.vercel.app/v1/docs/contract`

---

## 7. Configurar la app Flutter

La URL base debe incluir el prefijo:

```powershell
flutter run --dart-define=API_BASE_URL=https://TU-PROYECTO.vercel.app/v1
```

- **REST:** funciona igual que en local.
- **Chat:** como `ENABLE_WEBSOCKETS=false`, no abras `socket_io_client`. Hacé polling mientras la pantalla de chat está visible:
  - `GET /v1/chat/threads`
  - `GET /v1/chat/threads/:id/messages?page=1&limit=30`
  - `POST /v1/chat/threads/:id/messages`
  - `POST /v1/chat/threads/:id/read`
  - Cada 3–5 segundos, y deduplicá por `message.id`.
- **Cómo saber el modo:** `GET /v1/health` devuelve `realtime: "rest" | "socket"`. La app puede leerlo una vez al iniciar.
- **Uploads:** en Vercel el body máximo es 4.5 MB. Para CV/imágenes más grandes, subí directo a Blob con client uploads o usá otro storage; el endpoint multipart actual no puede superar ese límite.

---

## 8. Límites y comportamiento en Vercel

| Tema | Efecto |
|---|---|
| Filesystem | Efímero y de solo lectura (salvo `/tmp`). Por eso DB y Blob externos. |
| Body de Function | 4.5 MB. `UPLOAD_MAX_MB=4` evita errores confusos. |
| Socket.IO | El adapter de NestJS necesita un servidor HTTP persistente. Vercel soporta WebSockets crudos, pero no este adapter. `ENABLE_WEBSOCKETS=false`. |
| Rate limit | `@nestjs/throttler` es en memoria: cada instancia cuenta por separado. Para límites globales hace falta Redis/Upstash (no implementado). |
| Cold start | Neon free puede auto-suspender; el primer request tarda más. Mantené el pool chico. |
| Tareas en background | No hay worker ni cron en este backend. Las notificaciones push son best-effort en el request. |
| `synchronize` | No debe quedar activo en producción a largo plazo. |
| Región | `vercel.json` usa `iad1`. Si cambiás la región de Neon, cambiá también `regions`. |

---

## 9. Alternativa con Socket.IO real

Si necesitás `message:new` en tiempo real sin polling, desplegá el backend en un host con proceso Node persistente:

- **Render / Railway / Fly.io**: `npm run build` + `npm run start:prod`, con `DATABASE_URL` y Blob (o disco persistente para archivos).
- Variables: `ENABLE_WEBSOCKETS=true`, `CORS_ORIGIN=https://app.tudominio.com`.
- El cliente usa `wss://TU-HOST/v1/ws/chat` con `auth.token`.
- Podés mantener Vercel para el resto de la API y el host Node solo para el gateway, pero hoy el gateway comparte el mismo proceso y la misma DB; no está separado.

No se agregó Redis: con una sola instancia de Socket.IO alcanza. Si escalás a varias instancias, el broadcast entre nodos necesita un adapter (Redis/Upstash).

---

## 10. Troubleshooting

| Síntoma | Causa / solución |
|---|---|
| `DATABASE_URL es obligatoria en Vercel` | Falta la variable o se agregó después del build. Cargala y redeployá. |
| `type "datetime" does not exist` | El deploy se compiló sin `DATABASE_URL`. Verificá la variable en Production/Preview y redeployá sin caché. |
| `relation "users" does not exist` | Dejá `DB_SYNCHRONIZE=true` y redeployá: el arranque crea el esquema. |
| Login demo responde 401 con `Chamba123!` | La cuenta no se creó en ese arranque o `DEMO_PASSWORD` cambió después. Revisá los logs de la Function (`Planes verificados. Cuentas demo creadas: N`) y redeployá. |
| `self-signed certificate` | `DB_SSL=true` para Postgres gestionado; `false` solo para Postgres local. |
| Upload responde 413 | Superaste los 4.5 MB de Vercel. Bajá `UPLOAD_MAX_MB` o implementá subida directa a Blob. |
| Upload responde 503 | No hay store de Blob conectado ni `BLOB_READ_WRITE_TOKEN`. |
| Blob responde 403 | `BLOB_ACCESS` no coincide con el store (privado vs público) o el store no está conectado al proyecto. |
| CORS bloquea Flutter web | Agregá el origin exacto a `CORS_ORIGIN` (sin barra final) y redeployá. |
| WebSocket 404 | Es esperado con `ENABLE_WEBSOCKETS=false`; usá REST/polling. |
| `/v1/docs/contract` responde 404 | El build no corrió `prebuild`. Los `.md` se embeben con `scripts/generate-docs.js` en `src/docs/docs-content.generated.ts` (`prebuild` lo regenera). Verificá que ese archivo exista y esté importado por `docs.controller.ts`. |

---

## 11. Rollback

- **Código:** Vercel → Deployments → **Instant Rollback** a un deploy anterior.
- **Esquema:** `synchronize` no borra columnas por defecto, pero puede alterarlas. Antes de cambios de entidades en producción, sacá un backup/snapshot en Neon.
- **Archivos:** los blobs no se borran al hacer rollback. Si cambiás de store, quedan en el anterior.
