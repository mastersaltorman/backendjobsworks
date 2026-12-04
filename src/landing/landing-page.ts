/**
 * Página principal del servicio. Se sirve en `/` para presentar ChambaYa
 * a personas y negocios de forma clara, sin detalles técnicos.
 */
export const LANDING_HTML = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ChambaYa — Trabajo y oportunidades cerca de ti</title>
  <meta name="description" content="ChambaYa conecta personas que buscan trabajo con negocios que necesitan ayuda y repartidores listos para entregar." />
  <style>
    :root {
      --night: #0b0d14;
      --night-2: #10141f;
      --night-3: #161b29;
      --yellow: #eab308;
      --yellow-soft: #facc15;
      --green: #10b981;
      --text: #f8fafc;
      --muted: #94a3b8;
      --line: #1e2538;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--night);
      color: var(--text);
      font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      line-height: 1.55;
    }
    .glow {
      position: fixed;
      border-radius: 999px;
      filter: blur(90px);
      opacity: .15;
      pointer-events: none;
      z-index: 0;
    }
    .glow.one { width: 380px; height: 380px; background: var(--yellow); top: -140px; right: -80px; }
    .glow.two { width: 320px; height: 320px; background: var(--green); bottom: -160px; left: -100px; }
    .wrap { position: relative; z-index: 1; max-width: 1040px; margin: 0 auto; padding: 28px 22px 72px; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 22px; letter-spacing: -.5px; }
    .brand span { color: var(--yellow); }
    .mark {
      width: 40px; height: 40px; border-radius: 13px; background: var(--yellow);
      display: grid; place-items: center; color: var(--night); font-size: 24px; font-weight: 900;
    }
    .tag {
      font-size: 12px; color: var(--muted); border: 1px solid var(--line);
      background: var(--night-2); padding: 7px 12px; border-radius: 999px;
    }
    .hero { padding: 72px 0 44px; max-width: 760px; }
    .pill {
      display: inline-block; font-size: 11px; font-weight: 800; letter-spacing: 1.4px;
      color: var(--night); background: var(--yellow); padding: 7px 12px; border-radius: 999px;
      text-transform: uppercase;
    }
    h1 { font-size: clamp(38px, 7vw, 66px); line-height: 1.02; margin: 20px 0 16px; letter-spacing: -2px; }
    h1 span { color: var(--yellow); }
    .lead { font-size: 18px; color: var(--muted); max-width: 660px; margin: 0 0 26px; }
    .actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 12px; }
    .btn {
      display: inline-flex; align-items: center; gap: 10px;
      padding: 12px 18px; border-radius: 14px; font-weight: 700; font-size: 14px;
      border: 1px solid var(--line); cursor: default; user-select: none;
    }
    .btn.primary { background: var(--yellow); color: var(--night); border-color: var(--yellow); }
    .btn.ghost { background: var(--night-2); color: var(--text); }
    .btn small { display: block; font-size: 10px; font-weight: 600; opacity: .8; line-height: 1.2; }
    .btn strong { display: block; font-size: 14px; line-height: 1.2; }
    .btn .ico { font-size: 20px; line-height: 1; }
    .note { font-size: 12px; color: var(--muted); margin: 0; }
    .section { margin-top: 52px; }
    .section h2 { font-size: 28px; margin: 0 0 10px; letter-spacing: -.8px; }
    .section .sub { color: var(--muted); margin: 0 0 22px; max-width: 680px; font-size: 15px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
    .card {
      background: linear-gradient(160deg, var(--night-2), var(--night-3));
      border: 1px solid var(--line); border-radius: 20px; padding: 24px;
    }
    .icon {
      width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center;
      background: rgba(234,179,8,.12); color: var(--yellow); font-size: 22px; margin-bottom: 14px;
    }
    .icon.green { background: rgba(16,185,129,.12); color: #34d399; }
    .card h3 { font-size: 18px; margin: 0 0 8px; }
    .card p { font-size: 14px; color: var(--muted); margin: 0; }
    .steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    .step {
      border: 1px solid var(--line); border-radius: 18px; padding: 22px;
      background: rgba(16,20,31,.7);
    }
    .num {
      width: 30px; height: 30px; border-radius: 9px; background: var(--yellow); color: var(--night);
      display: grid; place-items: center; font-weight: 800; font-size: 14px; margin-bottom: 14px;
    }
    .step h3 { font-size: 16px; margin: 0 0 6px; }
    .step p { font-size: 14px; color: var(--muted); margin: 0; }
    .benefits { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
    .benefit {
      padding: 18px; border-radius: 16px; border: 1px solid var(--line);
      background: var(--night-2);
    }
    .benefit h3 { margin: 0 0 6px; font-size: 15px; }
    .benefit p { margin: 0; font-size: 13px; color: var(--muted); }
    .list { margin: 0; padding-left: 18px; color: var(--muted); font-size: 14px; }
    .list li + li { margin-top: 8px; }
    .split { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px; }
    .panel {
      background: linear-gradient(160deg, var(--night-2), var(--night-3));
      border: 1px solid var(--line); border-radius: 20px; padding: 24px;
    }
    .panel h3 { margin: 0 0 10px; font-size: 18px; }
    .panel p { margin: 0 0 12px; color: var(--muted); font-size: 14px; }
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
    @media (max-width: 600px) {
      .hero { padding-top: 48px; }
      .tag { display: none; }
      .cta { padding: 24px 18px; }
    }
  </style>
</head>
<body>
  <div class="glow one"></div><div class="glow two"></div>
  <main class="wrap">
    <header>
      <div class="brand"><div class="mark">C</div>Chamba<span>Ya</span></div>
      <div class="tag">Trabajo cerca de ti</div>
    </header>

    <section class="hero">
      <span class="pill">La app de chambas</span>
      <h1>Encuentra trabajo cerca.<br /><span>Contrata fácil.</span></h1>
      <p class="lead">
        ChambaYa conecta personas que buscan una oportunidad con negocios que necesitan ayuda
        y repartidores listos para entregar. Todo desde una sola app.
      </p>
      <div class="actions" aria-label="Descarga de la app">
        <span class="btn primary" role="button" aria-label="Próximamente en Google Play">
          <span class="ico">▶</span>
          <span><small>Próximamente</small><strong>Google Play</strong></span>
        </span>
        <span class="btn ghost" role="button" aria-label="Próximamente en App Store">
          <span class="ico"></span>
          <span><small>Próximamente</small><strong>App Store</strong></span>
        </span>
      </div>
    </section>

    <section class="section" aria-label="Para quién es ChambaYa">
      <h2>Hecho para todos</h2>
      <p class="sub">ChambaYa tiene un lugar para ti, sin importar lo que necesites.</p>
      <div class="grid">
        <article class="card">
          <div class="icon">👤</div>
          <h3>Busco trabajo</h3>
          <p>Encuentra chambas cerca de tu zona, revisa los detalles y postúlate en pocos pasos.</p>
        </article>
        <article class="card">
          <div class="icon">🏪</div>
          <h3>Tengo un negocio</h3>
          <p>Publica tus ofertas, recibe postulaciones y encuentra a la persona indicada para tu equipo.</p>
        </article>
        <article class="card">
          <div class="icon green">🛵</div>
          <h3>Hago entregas</h3>
          <p>Recibe pedidos de delivery, conoce el destino y organiza tus entregas con claridad.</p>
        </article>
      </div>
    </section>

    <section class="section" aria-label="Cómo funciona">
      <h2>¿Cómo funciona?</h2>
      <p class="sub">Empezar es rápido y sencillo.</p>
      <div class="steps">
        <article class="step">
          <div class="num">1</div>
          <h3>Crea tu cuenta</h3>
          <p>Elige tu perfil: persona que busca trabajo, negocio o repartidor.</p>
        </article>
        <article class="step">
          <div class="num">2</div>
          <h3>Encuentra o publica</h3>
          <p>Busca ofertas cerca de ti o publica una vacante si necesitas contratar.</p>
        </article>
        <article class="step">
          <div class="num">3</div>
          <h3>Conecta</h3>
          <p>Postúlate, guarda ofertas y habla por chat para coordinar los detalles.</p>
        </article>
        <article class="step">
          <div class="num">4</div>
          <h3>Listo</h3>
          <p>Acuerda el trabajo y sigue todo desde tu perfil.</p>
        </article>
      </div>
    </section>

    <section class="section" aria-label="Qué puedes hacer en la app">
      <h2>¿Qué puedes hacer en la app?</h2>
      <p class="sub">Herramientas simples para moverte rápido, ya seas persona o negocio.</p>
      <div class="split">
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
    </section>

    <section class="section" aria-label="Por qué usar ChambaYa">
      <h2>¿Por qué ChambaYa?</h2>
      <p class="sub">Pensada para que conseguir trabajo o conseguir ayuda sea más fácil.</p>
      <div class="benefits">
        <article class="benefit">
          <h3>Cerca de tu zona</h3>
          <p>Encuentra oportunidades o personas disponibles cerca de donde estás.</p>
        </article>
        <article class="benefit">
          <h3>Rápido y simple</h3>
          <p>Publica, busca y postúlate sin vueltas, desde tu celular.</p>
        </article>
        <article class="benefit">
          <h3>Contacto directo</h3>
          <p>Habla por chat para coordinar horarios, lugar y condiciones.</p>
        </article>
        <article class="benefit">
          <h3>Para personas y negocios</h3>
          <p>Sirve tanto para quien busca una chamba como para quien necesita contratar.</p>
        </article>
        <article class="benefit">
          <h3>Todo en un solo lugar</h3>
          <p>Ofertas, postulaciones, mensajes y perfil en la misma app.</p>
        </article>
        <article class="benefit">
          <h3>Más oportunidades</h3>
          <p>Dale visibilidad a tu búsqueda o a la vacante de tu negocio.</p>
        </article>
      </div>
    </section>

    <section class="cta" aria-label="Descarga">
      <div>
        <h2>Una oportunidad más cerca de lo que piensas</h2>
        <p>Descarga ChambaYa y empieza a conectar con trabajo real cerca de ti.</p>
        <div class="actions" style="margin:16px 0 0;">
          <span class="btn primary" role="button" aria-label="Próximamente en Google Play"><span class="ico">▶</span><span><small>Próximamente</small><strong>Google Play</strong></span></span>
          <span class="btn ghost" role="button" aria-label="Próximamente en App Store"><span class="ico"></span><span><small>Próximamente</small><strong>App Store</strong></span></span>
        </div>
      </div>
    </section>

    <footer>
      <div>© ChambaYa</div>
      <div>Trabajo y oportunidades cerca de ti.</div>
    </footer>
  </main>
</body>
</html>`;
