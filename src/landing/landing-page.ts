/**
 * Página principal del servicio. Se sirve en `/` para presentar ChambaYa
 * a personas y negocios de forma clara, sin detalles técnicos.
 *
 * Usa Bootstrap 5.3.3 por CDN (con integrity/SRI) para grilla, utilidades y
 * componentes; el tema claro y los acentos son CSS propio que se aplica
 * encima de Bootstrap. La paleta de marca se conserva entre temas.
 */

import { BOOTSTRAP_CRITICAL_CSS } from './bootstrap-critical.generated';
import { LANDING_SHOTS } from './shots.generated';

/** Icono de Google Play (multicolor) para los botones de descarga. */
const PLAY_STORE_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <path fill="#00d3ff" d="M3.6 1.8c-.35.35-.6.85-.6 1.5v17.4c0 .65.25 1.15.6 1.5L13.8 12 3.6 1.8Z" />
  <path fill="#00e676" d="M3.6 1.8 16.55 9.3 13.8 12 3.6 1.8Z" />
  <path fill="#ff3a44" d="M3.6 22.2 16.55 14.7 13.8 12 3.6 22.2Z" />
  <path fill="#ffce00" d="M16.55 9.3 20.85 11.75c.85.49.85 1.01 0 1.5L16.55 14.7 13.8 12l2.75-2.7Z" />
</svg>`;

/** Icono de Apple (App Store) para los botones de descarga. */
const APP_STORE_ICON = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
  <path d="M16.365 1.43c0 1.14-.42 2.2-1.25 3.06-.9.98-1.98 1.55-3.16 1.46-.02-.12-.04-.28-.04-.46 0-1.1.48-2.22 1.28-3.02.82-.82 2.02-1.4 3.12-1.44.02.13.05.27.05.4zM20.7 17.02c-.32.74-.7 1.42-1.14 2.06-.6.9-1.1 1.52-1.48 1.86-.6.54-1.24.82-1.93.84-.5 0-1.1-.14-1.8-.43-.7-.28-1.34-.42-1.93-.42-.62 0-1.28.14-1.99.42-.71.29-1.29.44-1.75.45-.66.03-1.31-.26-1.95-.86-.41-.37-.95-1.01-1.6-1.94-.7-.99-1.27-2.14-1.72-3.45-.48-1.42-.72-2.79-.72-4.12 0-1.53.33-2.84.99-3.94a5.6 5.6 0 0 1 1.98-2.08 5.33 5.33 0 0 1 2.68-.78c.53 0 1.23.16 2.09.48.86.32 1.42.48 1.66.48.18 0 .8-.19 1.84-.57.98-.35 1.8-.5 2.48-.45 1.83.15 3.21.87 4.13 2.16-1.64 1-2.45 2.39-2.43 4.18.01 1.4.51 2.56 1.49 3.48.44.42.94.75 1.49.98-.12.35-.25.68-.39 1z" />
</svg>`;

/** Redes sociales (solo icono, sin enlaces). */
const SOCIAL_FACEBOOK_ICON = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <path fill="currentColor" d="M24 12.073c0-6.627-5.373-12-12-12S0 5.446 0 12.073c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047v-2.645c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953h-1.514c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
</svg>`;

const SOCIAL_INSTAGRAM_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" focusable="false">
  <rect x="3" y="3" width="18" height="18" rx="5" />
  <circle cx="12" cy="12" r="4" />
  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
</svg>`;

const SOCIAL_X_ICON = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
</svg>`;

/** Isotipo de ChambaYa: monograma C con puntero de ubicación (lienzo 320x320). */
const LOGO_PATH_C =
  'M 157.01 77.411 C 161.874 77.042 169.504 77.778 174.266 78.597 C 195.853 82.4 215.042 94.63 227.606 112.591 C 224.342 114.978 220.916 117.256 217.611 119.593 C 211.047 124.25 204.453 128.864 197.828 133.435 C 191.265 124.145 181.534 117.573 170.463 114.955 C 158.728 112.168 146.369 114.136 136.079 120.428 C 125.644 126.928 117.643 137.339 114.869 149.389 C 112.09 161.353 114.183 173.933 120.686 184.353 C 127.298 194.774 137.817 202.521 149.924 205.16 C 160.064 207.447 170.68 206.225 180.037 201.696 C 182.312 200.577 184.132 199.391 186.257 198.027 C 186.923 197.589 187.671 197.036 188.329 196.569 C 187.449 207.56 190.627 212.835 196.456 221.821 C 198.331 224.711 200.373 227.821 202.471 230.546 C 200.898 231.716 198.364 233.071 196.579 233.985 C 186.543 239.068 175.551 241.986 164.314 242.555 C 142.844 243.683 121.791 236.316 105.71 222.044 C 89.093 207.139 78.605 187.41 77.425 164.928 C 76.148 142.991 83.678 121.452 98.344 105.088 C 113.964 87.814 133.827 78.573 157.01 77.411 Z';
const LOGO_PATH_PIN =
  'M 216.403 177.572 C 221.476 177.443 226.458 178.939 230.622 181.84 C 235.637 185.345 239.059 190.695 240.138 196.719 C 240.814 200.436 240.506 204.264 239.242 207.825 C 237.23 213.537 230.384 222.967 226.751 228.1 C 223.606 232.545 220.444 237.544 217.319 241.944 L 217.167 242.116 L 216.914 242.077 C 216.162 241.249 215.219 239.727 214.548 238.748 L 210.451 232.784 C 206.618 227.22 202.579 221.802 199.065 216.028 C 197.948 214.191 196.579 212.017 195.679 210.078 C 194.507 207.553 193.806 204.836 193.609 202.061 C 193.043 193.456 197.448 185.367 204.793 180.922 C 208.523 178.664 212.104 177.822 216.403 177.572 Z';

/** Marca de ChambaYa en SVG (isotipo recortado a su caja real). */
const LOGO_MARK = `<svg viewBox="72 72 176 176" aria-hidden="true" focusable="false">
  <path fill="currentColor" d="${LOGO_PATH_C}" />
  <path fill="currentColor" d="${LOGO_PATH_PIN}" />
</svg>`;

/** Favicon: isotipo en la teja negra de la marca (C amarilla, igual que el icono). */
const LOGO_FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320"><rect width="320" height="320" rx="72" fill="#0B0D14"/><path fill="#EAB308" d="${LOGO_PATH_C}"/><path fill="#EAB308" d="${LOGO_PATH_PIN}"/></svg>`,
)}`;

/** Bootstrap 5.3.3 purged + minified por jsDelivr con hash de integridad (SRI). */
const BOOTSTRAP_HREF =
  'https://cdn.jsdelivr.net/gh/mastersaltorman/chambaya@29f55434668a8166e685e5e2019f9217136c63fd/src/landing/bootstrap-chambaya.min.css';
const BOOTSTRAP_INTEGRITY =
  'sha384-jvQ++X1q3jdIwO+oUVo8hAUa5BUhx9QjPKYWR3A6HTzsvvoUY6PAvIrW3mQqkgII';

/**
 * CSS purged no bloqueante + SRI. `media="print"` descarga Bootstrap fuera
 * de la ruta crítica; `landing-bootstrap.js` lo pasa a `all` cuando está listo.
 * CSS propio ya pinta el primer render; `noscript` conserva la ruta accesible.
 */
const BOOTSTRAP_CSS = `<link
  id="bootstrap-css"
  href="${BOOTSTRAP_HREF}"
  rel="stylesheet"
  integrity="${BOOTSTRAP_INTEGRITY}"
  crossorigin="anonymous"
  media="print"
/>
<noscript><link
  href="${BOOTSTRAP_HREF}"
  rel="stylesheet"
  integrity="${BOOTSTRAP_INTEGRITY}"
  crossorigin="anonymous"
/></noscript>
<script src="/landing-bootstrap.js" defer></script>`;

/** Script externo para activar Bootstrap sin violar CSP `script-src-attr`. */
export const LANDING_BOOTSTRAP_SCRIPT = `(function () {
  var link = document.getElementById('bootstrap-css');
  if (!link) return;
  function activate() { link.media = 'all'; }
  if (link.sheet) activate();
  else link.addEventListener('load', activate, { once: true });
})();`;

export const LANDING_HTML = `<!doctype html>
<html lang="es" data-bs-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="icon" type="image/svg+xml" href="${LOGO_FAVICON}" />
  <title>ChambaYa — Trabajo y oportunidades cerca de ti</title>
  <meta name="description" content="ChambaYa conecta personas que buscan trabajo con negocios que necesitan ayuda y repartidores listos para entregar." />
  <style id="bootstrap-critical">${BOOTSTRAP_CRITICAL_CSS}</style>
  ${BOOTSTRAP_CSS}
  <style>
    /* Identidad de marca (no cambia con el tema). */
    :root {
      --yellow: #eab308;
      --on-yellow: #0b0d14;
      --mark-bg: #0b0d14;
      --mark-fg: #eab308;
      --green: #10b981;
    }

    /* Tema oscuro (soportado, no activado). */
    [data-bs-theme="dark"] {
      --night: #0b0d14;
      --night-2: #10141f;
      --night-3: #161b29;
      --yellow-soft: #facc15;
      --green: #10b981;
      --text: #f8fafc;
      --muted: #94a3b8;
      --line: #1e2538;
      --header-bg: rgba(11, 13, 20, .86);
      --step-bg: rgba(16, 20, 31, .7);
      --glow-opacity: .15;
    }

    /* Tema claro (activo). */
    [data-bs-theme="light"] {
      --night: #f8fafc;
      --night-2: #ffffff;
      --night-3: #f1f5f9;
      --yellow-soft: #a16207;
      --green: #059669;
      --text: #0f172a;
      --muted: #475569;
      --line: #e2e8f0;
      --header-bg: rgba(248, 250, 252, .88);
      --step-bg: rgba(255, 255, 255, .9);
      --glow-opacity: .10;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--night);
      color: var(--text);
      font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      line-height: 1.55;
    }
    /* Bootstrap pisa los títulos con font-weight 500; se recupera el peso real. */
    h1, h2, h3 { font-weight: 700; }
    .glow {
      position: fixed;
      border-radius: 999px;
      filter: blur(90px);
      opacity: var(--glow-opacity);
      pointer-events: none;
      z-index: 0;
    }
    .glow.one { width: 380px; height: 380px; background: var(--yellow); top: -140px; right: -80px; }
    .glow.two { width: 320px; height: 320px; background: var(--green); bottom: -160px; left: -100px; }
    main.container { position: relative; z-index: 1; padding-bottom: 72px; }
    header {
      position: sticky; top: 0; z-index: 20;
      margin-bottom: 8px; padding: 14px 0;
      background: var(--header-bg);
      -webkit-backdrop-filter: blur(14px);
      backdrop-filter: blur(14px);
      border-bottom: 1px solid var(--line);
    }
    .brand { display: flex; align-items: center; gap: 0; font-weight: 800; font-size: 22px; letter-spacing: -.5px; }
    .brand .name { display: block; }
    .brand span { color: var(--yellow-soft); }
    .mark {
      width: 40px; height: 40px; border-radius: 13px; background: var(--mark-bg);
      display: grid; place-items: center; color: var(--mark-fg); font-size: 24px; font-weight: 900;
    }
    .mark svg { width: 26px; height: 26px; display: block; }
    .tag {
      font-size: 12px; color: var(--muted); border: 1px solid var(--line);
      background: var(--night-2); padding: 7px 12px; border-radius: 999px;
    }
    .hero { padding: 72px 0 44px; max-width: 760px; }
    .pill {
      display: inline-block; font-size: 11px; font-weight: 800; letter-spacing: 1.4px;
      color: var(--on-yellow); background: var(--yellow); padding: 7px 12px; border-radius: 999px;
      text-transform: uppercase;
    }
    h1 { font-size: clamp(38px, 7vw, 66px); line-height: 1.02; margin: 20px 0 16px; letter-spacing: -2px; }
    h1 span { color: var(--yellow-soft); }
    .lead { font-size: 18px; color: var(--muted); max-width: 660px; margin: 0 0 26px; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 12px; }
    .btn {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 12px 18px; border-radius: 14px; font-weight: 700; font-size: 14px;
      border: 1px solid var(--line); cursor: default; user-select: none;
    }
    .btn.primary { background: var(--yellow); color: var(--on-yellow); border-color: var(--yellow); }
    .btn.ghost { background: var(--night-2); color: var(--text); }
    .btn small { display: block; font-size: 10px; font-weight: 600; opacity: .8; line-height: 1.2; }
    .btn strong { display: block; font-size: 14px; line-height: 1.2; }
    .btn .ico { font-size: 20px; line-height: 1; display: inline-flex; align-items: center; justify-content: center; }
    .btn .ico svg { width: 22px; height: 22px; display: block; }
    .note { font-size: 12px; color: var(--muted); margin: 0; }
    .section { margin-top: 52px; }
    .section h2 { font-size: 28px; margin: 0 0 10px; letter-spacing: -.8px; }
    .section .sub { color: var(--muted); margin: 0 0 22px; max-width: 680px; font-size: 15px; }
    .card {
      background: linear-gradient(160deg, var(--night-2), var(--night-3));
      border: 1px solid var(--line); border-radius: 20px; padding: 24px;
    }
    .icon {
      width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center;
      background: rgba(234,179,8,.12); color: var(--yellow-soft); font-size: 22px; margin-bottom: 14px;
    }
    .icon.green { background: rgba(16,185,129,.12); color: var(--green); }
    .card h3 { font-size: 18px; margin: 0 0 8px; }
    .card p { font-size: 14px; color: var(--muted); margin: 0; }
    .step {
      border: 1px solid var(--line); border-radius: 18px; padding: 22px;
      background: var(--step-bg);
    }
    .num {
      width: 30px; height: 30px; border-radius: 9px; background: var(--yellow); color: var(--on-yellow);
      display: grid; place-items: center; font-weight: 800; font-size: 14px; margin-bottom: 14px;
    }
    .step h3 { font-size: 16px; margin: 0 0 6px; }
    .step p { font-size: 14px; color: var(--muted); margin: 0; }
    .benefit {
      padding: 18px; border-radius: 16px; border: 1px solid var(--line);
      background: var(--night-2); height: 100%;
    }
    .benefit h3 { margin: 0 0 6px; font-size: 15px; }
    .benefit p { margin: 0; font-size: 13px; color: var(--muted); }
    .list { margin: 0; padding-left: 18px; color: var(--muted); font-size: 14px; }
    .list li + li { margin-top: 8px; }
    a { color: var(--yellow-soft); text-decoration: none; }
    a:hover { text-decoration: underline; }
    footer a { color: var(--text); text-decoration: underline; text-underline-offset: 2px; }
    .panel {
      background: linear-gradient(160deg, var(--night-2), var(--night-3));
      border: 1px solid var(--line); border-radius: 20px; padding: 24px; height: 100%;
    }
    .panel h3 { margin: 0 0 10px; font-size: 18px; }
    .panel p { margin: 0 0 12px; color: var(--muted); font-size: 14px; }
    .shot { margin: 0 auto; max-width: 240px; }
    .phone {
      width: 100%;
      padding: 7px; border-radius: 28px;
      background: #05070c; border: 1px solid #2a3247;
      box-shadow: 0 20px 44px rgba(0,0,0,.45);
    }
    .phone img { display: block; width: 100%; height: auto; border-radius: 22px; }
    .shot figcaption { margin-top: 12px; display: flex; flex-direction: column; gap: 2px; }
    .shot strong { font-size: 14px; }
    .shot span { font-size: 12.5px; color: var(--muted); }
    .cta {
      margin-top: 52px;
      background: linear-gradient(135deg, rgba(234,179,8,.16), rgba(16,185,129,.08));
      border: 1px solid rgba(234,179,8,.28);
      border-radius: 24px; padding: 30px 24px;
      display: flex; align-items: center; justify-content: space-between; gap: 20px; flex-wrap: wrap;
    }
    .cta h2 { margin: 0 0 6px; font-size: 24px; letter-spacing: -.5px; }
    .cta p { margin: 0; color: var(--muted); font-size: 15px; }
    footer { margin-top: 40px; font-size: 13px; color: var(--muted); display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .social {
      margin-left: auto; display: inline-flex; align-items: center; gap: 10px;
      font-size: 12px; color: var(--muted);
    }
    .social-label { white-space: nowrap; }
    .social-icons { display: inline-flex; align-items: center; gap: 8px; }
    .social-icon {
      display: inline-grid; place-items: center;
      width: 30px; height: 30px; border-radius: 999px;
      color: var(--muted); background: var(--night-2); border: 1px solid var(--line);
      cursor: default; user-select: none;
    }
    .social-icon svg { width: 16px; height: 16px; display: block; }
    @media (max-width: 600px) {
      .hero { padding-top: 48px; }
      .tag { display: none; }
      .cta { padding: 24px 18px; }
      .shot { max-width: 100%; }
      .phone { padding: 5px; border-radius: 22px; }
      .phone img { border-radius: 18px; }
      .shot figcaption { margin-top: 9px; }
    }
  </style>
</head>
<body>
  <div class="glow one"></div><div class="glow two"></div>

  <header class="sticky-top">
    <div class="container d-flex align-items-center justify-content-between gap-3">
      <div class="brand d-flex align-items-center"><div class="mark" aria-hidden="true">${LOGO_MARK}</div><div class="name">Chamba<span>Ya</span></div></div>
      <div class="tag">Trabajo cerca de ti</div>
    </div>
  </header>

  <main class="container">
    <section class="hero">
      <span class="pill badge rounded-pill">La app de chambas</span>
      <h1>Encuentra trabajo cerca.<br /><span>Contrata fácil.</span></h1>
      <p class="lead">
        ChambaYa conecta personas que buscan una oportunidad con negocios que necesitan ayuda
        y repartidores listos para entregar. Todo desde una sola app.
      </p>
      <div class="actions" aria-label="Descarga de la app">
        <span class="btn primary" role="button" aria-label="Próximamente Google Play">
          <span class="ico">${PLAY_STORE_ICON}</span>
          <span><small>Próximamente</small> <strong>Google Play</strong></span>
        </span>
        <span class="btn ghost" role="button" aria-label="Próximamente App Store">
          <span class="ico">${APP_STORE_ICON}</span>
          <span><small>Próximamente</small> <strong>App Store</strong></span>
        </span>
      </div>
      <p class="note">Disponible próximamente en Android e iOS.</p>
    </section>

    <section class="section" aria-label="Para quién es ChambaYa">
      <h2>Hecho para todos</h2>
      <p class="sub">ChambaYa tiene un lugar para ti, sin importar lo que necesites.</p>
      <div class="row g-3">
        <div class="col-12 col-md-4">
          <article class="card h-100">
            <div class="icon">👤</div>
            <h3>Busco trabajo</h3>
            <p>Encuentra chambas cerca de tu zona, revisa los detalles y postúlate en pocos pasos.</p>
          </article>
        </div>
        <div class="col-12 col-md-4">
          <article class="card h-100">
            <div class="icon">🏪</div>
            <h3>Tengo un negocio</h3>
            <p>Publica tus ofertas, recibe postulaciones y encuentra a la persona indicada para tu equipo.</p>
          </article>
        </div>
        <div class="col-12 col-md-4">
          <article class="card h-100">
            <div class="icon green">🛵</div>
            <h3>Hago entregas</h3>
            <p>Recibe pedidos de delivery, conoce el destino y organiza tus entregas con claridad.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" aria-label="Cómo funciona">
      <h2>¿Cómo funciona?</h2>
      <p class="sub">Empezar es rápido y sencillo.</p>
      <div class="row g-3">
        <div class="col-12 col-sm-6 col-lg-3">
          <article class="step h-100">
            <div class="num">1</div>
            <h3>Crea tu cuenta</h3>
            <p>Elige tu perfil: persona que busca trabajo, negocio o repartidor.</p>
          </article>
        </div>
        <div class="col-12 col-sm-6 col-lg-3">
          <article class="step h-100">
            <div class="num">2</div>
            <h3>Encuentra o publica</h3>
            <p>Busca ofertas cerca de ti o publica una vacante si necesitas contratar.</p>
          </article>
        </div>
        <div class="col-12 col-sm-6 col-lg-3">
          <article class="step h-100">
            <div class="num">3</div>
            <h3>Conecta</h3>
            <p>Postúlate, guarda ofertas y habla por chat para coordinar los detalles.</p>
          </article>
        </div>
        <div class="col-12 col-sm-6 col-lg-3">
          <article class="step h-100">
            <div class="num">4</div>
            <h3>Listo</h3>
            <p>Acuerda el trabajo y sigue todo desde tu perfil.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" aria-label="Qué puedes hacer en la app">
      <h2>¿Qué puedes hacer en la app?</h2>
      <p class="sub">Herramientas simples para moverte rápido, ya seas persona o negocio.</p>
      <div class="row g-3">
        <div class="col-12 col-lg-6">
          <article class="panel">
            <h3>Si buscas trabajo o haces entregas</h3>
            <p>Todo lo que necesitas para encontrar una oportunidad y coordinarla.</p>
            <ul class="list">
              <li>Ver ofertas cerca de tu ubicación.</li>
              <li>Revisar sueldo, horario, ubicación y requisitos antes de postularte.</li>
              <li>Guardar ofertas para verlas más tarde.</li>
              <li>Postularte y seguir el estado de tus postulaciones.</li>
              <li>Chatear para acordar detalles del trabajo o la entrega.</li>
              <li>Armar tu perfil con tu información y tu foto.</li>
            </ul>
          </article>
        </div>
        <div class="col-12 col-lg-6">
          <article class="panel">
            <h3>Si tienes un negocio</h3>
            <p>Publica vacantes y encuentra ayuda sin complicarte.</p>
            <ul class="list">
              <li>Publicar ofertas de trabajo en minutos.</li>
              <li>Recibir postulaciones y revisar perfiles.</li>
              <li>Gestionar tus publicaciones desde un solo lugar.</li>
              <li>Hablar por chat con candidatos y repartidores.</li>
              <li>Mostrar la información de tu negocio para dar más confianza.</li>
            </ul>
          </article>
        </div>
      </div>
    </section>

    <section class="section" aria-label="Por qué usar ChambaYa">
      <h2>¿Por qué ChambaYa?</h2>
      <p class="sub">Pensada para que conseguir trabajo o conseguir ayuda sea más fácil.</p>
      <div class="row g-3">
        <div class="col-6 col-md-4">
          <article class="benefit">
            <h3>Cerca de tu zona</h3>
            <p>Encuentra oportunidades o personas disponibles cerca de donde estás.</p>
          </article>
        </div>
        <div class="col-6 col-md-4">
          <article class="benefit">
            <h3>Rápido y simple</h3>
            <p>Publica, busca y postúlate sin vueltas, desde tu celular.</p>
          </article>
        </div>
        <div class="col-6 col-md-4">
          <article class="benefit">
            <h3>Contacto directo</h3>
            <p>Habla por chat para coordinar horarios, lugar y condiciones.</p>
          </article>
        </div>
        <div class="col-6 col-md-4">
          <article class="benefit">
            <h3>Para personas y negocios</h3>
            <p>Sirve tanto para quien busca una chamba como para quien necesita contratar.</p>
          </article>
        </div>
        <div class="col-6 col-md-4">
          <article class="benefit">
            <h3>Todo en un solo lugar</h3>
            <p>Ofertas, postulaciones, mensajes y perfil en la misma app.</p>
          </article>
        </div>
        <div class="col-6 col-md-4">
          <article class="benefit">
            <h3>Más oportunidades</h3>
            <p>Dale visibilidad a tu búsqueda o a la vacante de tu negocio.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" aria-label="Capturas de la app">
      <h2>Así se ve ChambaYa</h2>
      <p class="sub">Pantallas reales de la app: ofertas en el mapa, búsqueda de talento, chat y pedidos de delivery.</p>
      <div class="row g-3 align-items-start">
${LANDING_SHOTS.map(
  (shot) => `        <div class="col-6 col-lg-3">
          <figure class="shot">
            <div class="phone"><img class="img-fluid" src="${shot.dataUri}" alt="${shot.alt}" width="520" height="1125" loading="eager" decoding="async" /></div>
            <figcaption><strong>${shot.title}</strong><span>${shot.caption}</span></figcaption>
          </figure>
        </div>`,
).join('\n')}
      </div>
    </section>

    <section class="cta d-flex flex-wrap align-items-center justify-content-between gap-3" aria-label="Descarga">
      <div>
        <h2>Una oportunidad más cerca de lo que piensas</h2>
        <p>Descarga ChambaYa y empieza a conectar con trabajo real cerca de ti.</p>
        <div class="actions" style="margin:16px 0 0;">
          <span class="btn primary" role="button" aria-label="Próximamente Google Play"><span class="ico">${PLAY_STORE_ICON}</span><span><small>Próximamente</small> <strong>Google Play</strong></span></span>
          <span class="btn ghost" role="button" aria-label="Próximamente App Store"><span class="ico">${APP_STORE_ICON}</span><span><small>Próximamente</small> <strong>App Store</strong></span></span>
        </div>
      </div>
    </section>

    <footer class="d-flex justify-content-between flex-wrap gap-2">
      <div>© ChambaYa — demo por Samuel Molina · <a href="mailto:mrmolina2017@gmail.com">mrmolina2017@gmail.com</a></div>
      <div>Trabajo y oportunidades cerca de ti.</div>
      <div class="social" aria-label="Redes sociales">
        <span class="social-label">Síguenos</span>
        <span class="social-icons">
          <span class="social-icon" title="Facebook" aria-label="Facebook" role="img">${SOCIAL_FACEBOOK_ICON}</span>
          <span class="social-icon" title="Instagram" aria-label="Instagram" role="img">${SOCIAL_INSTAGRAM_ICON}</span>
          <span class="social-icon" title="X" aria-label="X" role="img">${SOCIAL_X_ICON}</span>
        </span>
      </div>
    </footer>
  </main>
</body>
</html>`;
