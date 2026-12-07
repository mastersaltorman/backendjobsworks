/**
 * Captura las pantallas del comercio: búsqueda de talento y chat.
 *
 * La captura de talento filtra por "delivery" para mostrar pocos resultados.
 * El chat abre la conversación con María (creada con setup-chat.js). Puedes
 * cambiar el nombre con la variable CHAT_NAME.
 *
 * Salidas: shots/06-talento.png y shots/04-chat.png
 */
const {
  shotPath,
  sleep,
  enableSemantics,
  text,
  waitText,
  clickLabel,
  login,
  launch,
} = require('./common');

const CHAT_NAME = process.env.CHAT_NAME || 'María';

(async () => {
  const { browser, page } = await launch();
  try {
    console.log('login comercio');
    await login(page, 'Comercio');
    await waitText(page, 'Buscar talento', 40000);
    await sleep(2000);
    await enableSemantics(page);

    const input = page.locator('input[aria-label="cajero, cocinero, electricista..."]');
    await input.click();
    await sleep(600);
    await page.keyboard.type('delivery', { delay: 60 });
    await sleep(600);
    await clickLabel(page, ['Buscar talento']);
    await sleep(4000);
    console.log('talento:', (await text(page)).slice(0, 300));
    await page.screenshot({ path: shotPath('06-talento.png') });

    // Flutter web renderiza en canvas: la tab Chat se toca por coordenada.
    await enableSemantics(page);
    await page.mouse.click(195, 802);
    await sleep(3500);
    await enableSemantics(page);
    await clickLabel(page, [CHAT_NAME]);
    await sleep(4000);
    await enableSemantics(page);
    console.log('chat:', (await text(page)).slice(0, 200));
    await page.screenshot({ path: shotPath('04-chat.png') });
  } finally {
    await browser.close();
  }
})();
