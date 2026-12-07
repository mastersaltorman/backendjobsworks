# Capturas de la landing

Sistema para generar las capturas reales de la app Flutter (versión web) que se
muestran en la landing de ChambaYa y para regenerar
[`src/landing/shots.generated.ts`](../../src/landing/shots.generated.ts).

Las capturas se toman con Playwright contra la app sirviéndose en
`http://127.0.0.1:8098/`, en un viewport móvil de **390×844** (DPR 3) y con
geolocalización en **Coro, Falcón** (`11.4045, -69.6736`).

> El build **release** web de la app falla al arrancar por
> `flutter_secure_storage_web`; por eso se captura contra `flutter run`.

## Requisitos

- Node.js 22+.
- Google Chrome instalado. Si está en otra ruta, define `CHROME_PATH`.
- La app Flutter web corriendo (ver abajo).
- La API de ChambaYa disponible: la misma que use la app.

## 1. Servir la app

Desde el repo de la app Flutter:

```powershell
flutter run -d web-server --web-hostname 127.0.0.1 --web-port 8098
```

Si prefieres servir un `build/web` ya compilado:

```powershell
cd scripts/screenshots
npm run serve -- "C:\ruta\a\job_search_app\build\web" 8099
```

En ese caso define `APP_URL=http://127.0.0.1:8099/` al capturar.

## 2. Instalar dependencias

```powershell
cd scripts/screenshots
npm install
```

## 3. Preparar el chat de la captura

La captura del chat usa la conversación entre `comercio@chambaya.com` y María
Fernanda Hernández (trabajadora demo). El script la crea o reutiliza y solo
envía los mensajes si faltan:

```powershell
node setup-chat.js
```

Apunta a la misma API que usa la app. Por defecto usa
`http://127.0.0.1:3001/v1`; para producción:

```powershell
$env:API_URL="https://backendjobsworks.vercel.app/v1"; node setup-chat.js
```

En Vercel cada instancia usa su propio SQLite efímero. Si la instancia cambia
(cold start), el hilo puede no existir: vuelve a ejecutar `setup-chat.js` antes
de capturar.

## 4. Capturar

Cada script inicia sesión con una cuenta demo (sin mostrarla en la captura) y
guarda un PNG en `shots/`:

```powershell
npm run capture:candidate   # shots/01-mapa.png
npm run capture:business    # shots/06-talento.png y shots/04-chat.png
npm run capture:delivery    # shots/09-pedidos.png
```

Variables opcionales:

| Variable      | Valor por defecto                                    | Uso                          |
| ------------- | ---------------------------------------------------- | ---------------------------- |
| `APP_URL`     | `http://127.0.0.1:8098/`                             | URL de la app web            |
| `CHROME_PATH` | `C:\Program Files\Google\Chrome\Application\chrome.exe` | Ejecutable de Chrome      |
| `CHAT_NAME`   | `María`                                              | Conversación a abrir         |
| `API_URL`     | `http://127.0.0.1:3001/v1`                           | API para `setup-chat.js`     |
| `DEMO_PASSWORD` | `Chamba123!`                                       | Contraseña de cuentas demo   |

Revisa las imágenes en `shots/` antes de continuar. Si una pantalla salió con
datos de demostración visibles, repite esa captura.

## 5. Regenerar la landing

```powershell
npm run encode
```

`encode.js` comprime las cuatro capturas a WebP (520 px de ancho, calidad 0.82)
y reescribe `src/landing/shots.generated.ts` con las imágenes embebidas como
data URI. Después, en la raíz del backend:

```powershell
npm run typecheck
npm run build
```

## Archivos

```
scripts/screenshots/
  common.js            Utilidades de Playwright (login, semántica, viewport)
  run-candidate.js     Captura Inicio/Mapa (candidato)
  run-business.js      Captura Talento y Chat (comercio)
  run-delivery.js      Captura Pedidos (repartidor)
  setup-chat.js        Crea la conversación comercio ↔ María vía API
  encode.js            Comprime los PNG y regenera shots.generated.ts
  server.js            Servidor estático para build/web
  shots/               PNG originales usados por la landing
```

Las capturas de `shots/` son las que alimentan la landing actual. Si vuelves a
capturar, los archivos se sobrescriben con el mismo nombre.
