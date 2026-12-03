# HANDOFF — Agente encargado de la app Flutter (ChambaYa)

Este documento es el brief para **otro agente/sesión** que trabajará en el repositorio de la app Flutter. El backend ya está implementado en este repositorio (`backend_chamba`); **no lo modifiques**.

- Repo a intervenir: `C:\Users\Samuel Molina\Documents\work\appflutter\job_search_app`
- Contrato canónico (única fuente de verdad): [`BACKEND.md`](./BACKEND.md) de este repo
- API local: `http://localhost:3001/v1` · Swagger: `http://localhost:3001/docs` · OpenAPI JSON: `http://localhost:3001/openapi.json` (alias: `/v1/docs`, `/v1/docs-json`)

---

## 1. Misión

Convertir la app Flutter de un prototipo con `MockData` en un cliente real del backend v1. Hoy **no existe ninguna llamada HTTP ni WebSocket**: login, postular, favoritos, chat, calificaciones y planes son `Future.delayed`, `Set` en memoria o `onPressed: () {}`.

## 2. Estado actual confirmado

| Área | Situación actual | Evidencia en la app |
|---|---|---|
| Red | Sin `dio`, `http`, `socket_io_client`, tokens ni FCM | `pubspec.yaml:30-41`, `lib/main.dart:35-48` |
| Login | `Future.delayed` → `/home` | `lib/screens/auth/login_screen.dart:63-75` |
| Postular | `Future.delayed` → `_submitted = true` | `lib/screens/jobs/apply_job_screen.dart:41-49` |
| Favoritos | `Set<String>` volátil | `lib/state/favorites_store.dart:3-20` |
| Chat | Listas `_threads`/`_msgs` en memoria | `lib/screens/chat/chat_screen.dart:16-21`, `chat_detail_screen.dart:17-30` |
| Calificar | Diálogo con `onPressed: () {}` | `chat_detail_screen.dart:32-63` |
| Empresa | Botones estáticos/no-op | `lib/screens/business/business_screen.dart:140-143,216,222-226` |
| Bug | `ApplicationsScreen` no registrada y busca IDs `'1','2','6'` vs `'job_1','job_2','job_6'` | `lib/main.dart:35-48`, `applications_screen.dart:9-13,25`, `mock_data.dart:41,94,148` |

## 3. Reglas de oro

1. **No edites** `BACKEND.md`, el backend ni el esquema de datos SQLite. Si el contrato no alcanza, reportalo al agente padre.
2. **JSON en `snake_case`** en el wire; DTOs Dart en `camelCase` con `fromJson`/`toJson` explícitos (o `json_serializable`).
3. Base URL por entorno (`--dart-define=API_URL=...`), **nunca hardcoded**.
4. Tokens en `flutter_secure_storage`. Refresh con **single-flight** para no disparar varios 401 a la vez.
5. `MockData` solo bajo un flavor `dev`/demo. Ningún flujo de producción puede depender de él.
6. No hay cookie de refresh en Flutter: el backend usa cookie solo para web.
7. IDs de empleo son UUID. `'job_1'` etc. son solo de mock.

## 4. Contrato resumido

### Autenticación
`POST /v1/auth/register` · `POST /v1/auth/login` · `POST /v1/auth/refresh` · `POST /v1/auth/logout` · `POST /v1/auth/oauth/google|apple` · `POST /v1/auth/forgot-password` · `POST /v1/auth/reset-password`.

Respuesta: `{ access_token, refresh_token, token_type: "Bearer" }`. Enviar `Authorization: Bearer <access_token>`.

**La app no tiene registro público** (prototipo). Usar las cuentas demo, que el backend crea automáticamente al arrancar (también en Vercel):

| Tipo | Email | Contraseña |
|---|---|---|
| Candidato | `candidato@chambaya.com` | `Chamba123!` |
| Comercio | `comercio@chambaya.com` | `Chamba123!` |
| Repartidor | `repartidor@chambaya.com` | `Chamba123!` |

No agregar pantallas de registro en la app: las cuentas se administran desde el backend.


### Endpoints principales
- `GET /v1/jobs?q=&category=&type=&lat=&lng=&radius=&page=&limit=` — reemplaza a `/jobs/nearby`.
- `GET /v1/jobs/:id` · `POST /v1/jobs` · `PATCH /v1/jobs/:id` · `DELETE /v1/jobs/:id` (solo empresa).
- `POST /v1/jobs/:id/apply` con `{ cover_letter, cv_url }`.
- `GET /v1/applications/me` · `GET /v1/jobs/:id/applications` · `PATCH /v1/applications/:id/status`.
- `PUT /v1/favorites/:jobId` · `DELETE /v1/favorites/:jobId` · `GET /v1/favorites`.
- `GET /v1/chat/threads` · `GET /v1/chat/threads/:id/messages?before=&limit=` · `POST /v1/chat/threads/:id/messages` · `POST /v1/chat/threads/:id/read`.
- WebSocket `ws://<host>/v1/ws/chat` con `auth.token`; eventos `ready`, `thread:join`, `message:new`, `message:ack`, `message:read`, `typing`, `unauthorized`.
- `POST /v1/ratings` · `GET /v1/users/:id/ratings`.
- `GET /v1/plans` · `POST /v1/subscriptions` · `GET /v1/subscriptions/me` · `GET /v1/business/candidates`.
- `GET /v1/notifications` · `PATCH /v1/notifications/:id/read` · `POST /v1/notifications/push-token`.
- `POST /v1/files/upload` (multipart `file` + `kind=cv|avatar|job_image`), `GET /v1/files/:id/raw`, `GET /v1/files/:id/download?token=`.
- `GET /v1/health` · `GET /v1/health/ready`.

Paginación siempre `{ items, page, limit, total }`. Errores `{ error: { code, message, details? }, meta: {...} }`.

### Entorno de producción (Vercel)

- `API_BASE_URL` se inyecta con `--dart-define=API_BASE_URL=https://TU-PROYECTO.vercel.app/v1` (la app lee esa constante). Si no se define, en móvil cae al backend local por LAN y en web a `localhost`.
- `GET /v1/health` devuelve `realtime: "rest" | "socket"`. En Vercel es `"rest"`: **no abras Socket.IO**; usá polling REST cada 3–5 s en la pantalla de chat y deduplicá por `message.id`.
- En Vercel el body máximo de un upload es 4.5 MB. Validá el tamaño en la app antes de subir.
- Si la app corre en Flutter web, el origin debe estar en `CORS_ORIGIN` del backend.
- Guía completa de deploy: [`DEPLOY.md`](./DEPLOY.md).

### Enums y mapeo de UI

| Wire | Etiqueta UI |
|---|---|
| `candidate \| business \| delivery \| admin` | Candidato / Empresa / Repartidor / Admin |
| `bike \| motorcycle \| car \| walk` | Bicicleta / Moto / Carro / A pie |
| `onsite \| remote \| hybrid \| home_service` | Presencial / Remoto / Híbrido / A domicilio |
| `sent \| reviewing \| interview \| rejected \| accepted` | Enviada / En revisión / Entrevista / Rechazada / Aceptada |
| `active \| filled \| closed` | Activo / Cubierto / Cerrado |

`delivery` **es real**: el registro pide `vehicle_type` y solo puede postularse a `home_service`. El backend ya lo valida.

### Campos del `Job` (esquema completo en `BACKEND.md` §12)
`id, owner_id, title, company, company_logo_url, location, lat, lng, distance_m, salary_min, salary_max, currency, type, category, description, requirements[], benefits[], tags[], skills[], urgent, status, image_url, is_featured, rating, posted_at, updated_at`.

`posted_at` es ISO-8601; calculá “Hace 2h” en el cliente. `image_url` es URL, no path de asset. `requirements`/`benefits` ya son `List<String>`.

## 5. Tareas priorizadas

### P0 — Habilitar la integración
- [ ] Agregar dependencias: `dio`, `flutter_secure_storage`, `socket_io_client`, `json_annotation`/`json_serializable` (y `firebase_core`/`firebase_messaging` en P1).
- [ ] `ApiClient` con `baseUrl` inyectada, interceptor JWT, refresh **single-flight**, retry con backoff y errores centralizados según `{ error: { code } }`.
- [ ] Reemplazar login/registro (`login_screen.dart`, `register_screen.dart`, `forgot_password_screen.dart`) por llamadas reales; capturar `role` y `vehicle_type` y enviarlos al registro.
- [ ] Repositorios para `jobs`, `applications`, `favorites`, `users`, `chat`, `ratings`. Borrar el uso de `MockData` en flujos de producción.
- [ ] `POST /v1/jobs/:id/apply` con `cover_letter` y `cv_url` (subir CV primero a `/v1/files/upload?kind=cv`).
- [ ] Registrar `ApplicationsScreen` y `FavoritesScreen` en `main.dart`; corregir el bug de IDs `'1'` vs `'job_1'`.
- [ ] Favoritos persistentes vía API + caché local (no `Set` volátil).

### P1 — Completar flujos
- [ ] DTOs generados desde §12 con mapeo `snake_case`↔`camelCase`; enums compartidos y tabla de etiquetas.
- [ ] Chat con Socket.IO: `thread:join`, `message:new`, ack, reconexión; si `GET /v1/health` devuelve `realtime: "rest"` (Vercel), usar polling REST y no inicializar `socket_io_client`.
- [ ] `unread_count` por usuario y `POST /v1/chat/threads/:id/read`.
- [ ] `POST /v1/ratings` desde el diálogo de estrellas (ambos sentidos).
- [ ] Modo empresa: `GET /plans`, `POST /subscriptions`, `POST /jobs`, `GET /business/candidates`.
- [ ] Perfil: `PATCH /v1/users/me`, `PATCH /v1/users/me/availability`, upload de avatar.
- [ ] Notificaciones: listado real, `read`/`read-all` y registro de push token (FCM).
- [ ] Búsqueda y paginación en servidor: enviar `q, category, type, lat, lng, radius, page, limit`; usar el `lat/lng` de `geolocator` que ya tiene permisos.

### P2 — Saneamiento antes de release
- [ ] Agregar permiso `INTERNET` al `AndroidManifest.xml` **de release** (hoy solo está en debug): `lib/screens/home/map_home_screen.dart:149` y `google_fonts` lo necesitan.
- [ ] Unificar identidad: `applicationId = com.samuelmolina.job_search_app` vs user-agent `com.chambaya.app` vs label `job_search_app` vs `CFBundleDisplayName = Job Search App` vs `title: 'ChambaYa'`.
- [ ] Eliminar credenciales demo (`login_screen.dart:22-23`) y datos personales embebidos (`apply_job_screen.dart:19-21`, `mock_data.dart:8-19`).
- [ ] Externalizar URL de tiles OSM y coordenadas fijas (`map_home_screen.dart:31-33,149-150`).
- [ ] Quitar la copia deprecada `appflutter/job_search_app/BACKEND.md` y reemplazarla por un puntero a este repo.

## 6. Criterios de aceptación

1. `flutter build apk --release` pasa y la app tiene permiso de red en release.
2. Con el backend local levantado: login real, token en secure storage y refresh automático en 401.
3. `GET /v1/jobs` alimenta el listado con paginación y filtro geoespacial; no hay coordenadas sintéticas.
4. Postular, favoritos y perfil persisten tras reiniciar la app.
5. Chat en tiempo real por WS con fallback REST; contador de no leídos por usuario.
6. Cero secretos/PII hardcoded y cero `MockData` en rutas de producción.
7. Ningún archivo del repo `backend_chamba` fue modificado.

## 7. Cómo validar

```powershell
# Backend (este repo): no requiere Docker, Postgres ni .env
npm install
npm run start:dev
# Swagger: http://localhost:3001/docs  (o http://localhost:3001/v1/docs)

# App Flutter (repo del otro agente)
flutter pub get
flutter run --dart-define=API_URL=http://10.0.2.2:3001/v1
flutter build apk --release
```

Si el agente necesita más contexto, puede usar VoidStack con el proyecto **`chambaya`** (índice ya existente) y `semantic_search` sobre este repo (`backend_chamba`).

## 8. Entregable esperado

Al terminar, reportar: archivos cambiados, endpoints cableados, cualquier discrepancia de contrato encontrada (sin cambiar el backend) y el resultado de `flutter build apk --release`.
