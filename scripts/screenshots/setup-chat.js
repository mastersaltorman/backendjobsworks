/**
 * Prepara una conversación limpia (sin nombres "Demo") entre el comercio y
 * María para la captura del chat. Es idempotente: si el hilo ya tiene los
 * mensajes, no los vuelve a enviar.
 *
 * Debe apuntar a la misma API que usa la app (API_URL). En Vercel la base
 * SQLite es efímera y cada instancia siembra la suya: si la instancia cambia,
 * hay que volver a ejecutar este script antes de capturar.
 *
 * Uso:
 *   node setup-chat.js
 *   API_URL=https://backendjobsworks.vercel.app/v1 node setup-chat.js
 */
const API = (process.env.API_URL || 'http://127.0.0.1:3001/v1').replace(/\/$/, '');
const PASSWORD = process.env.DEMO_PASSWORD || 'Chamba123!';

/** ID fijo de María Fernanda Hernández en el seed demo. */
const MARIA_ID = 'c0a00000-0000-4000-8000-000000000011';

const MESSAGES = [
  {
    from: 'business',
    text: 'Hola María, vimos tu perfil y nos interesa tu experiencia en caja y atención al cliente.',
  },
  {
    from: 'maria',
    text: '¡Hola! Gracias por escribir. Me interesa mucho, vivo cerca de la Av. Manaure.',
  },
  {
    from: 'business',
    text: 'Perfecto. ¿Puedes pasar mañana a las 10:00 para una entrevista corta?',
  },
  {
    from: 'maria',
    text: 'Sí, cuenten conmigo. Nos vemos mañana a las 10:00.',
  },
];

async function request(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(`${method} ${path} -> ${res.status}: ${JSON.stringify(data)}`);
  }
  return data;
}

async function login(email) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: { email, password: PASSWORD },
  });
  return data.access_token;
}

(async () => {
  const business = await login('comercio@chambaya.com');
  const maria = await login('maria@chambaya.com');

  const thread = await request('/chat/threads', {
    method: 'POST',
    token: business,
    body: { candidate_id: MARIA_ID },
  });

  const existing = await request(`/chat/threads/${thread.id}/messages?limit=50`, {
    token: business,
  });
  const items = existing.items ?? [];
  if (items.length >= MESSAGES.length) {
    console.log(`hilo ${thread.id} ya tiene ${items.length} mensajes; nada que hacer`);
    return;
  }

  for (const message of MESSAGES) {
    await request(`/chat/threads/${thread.id}/messages`, {
      method: 'POST',
      token: message.from === 'business' ? business : maria,
      body: { text: message.text },
    });
  }

  console.log(`hilo ${thread.id} listo con ${MESSAGES.length} mensajes`);
})().catch((err) => {
  console.error(err.message);
  console.error(`Revisa que la API esté disponible en ${API} (variable API_URL).`);
  process.exit(1);
});
