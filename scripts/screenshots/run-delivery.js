/**
 * Captura la pantalla de Pedidos del repartidor.
 * Salida: shots/09-pedidos.png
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

(async () => {
  const { browser, page } = await launch();
  try {
    console.log('login repartidor');
    await login(page, 'Repartidor');
    await waitText(page, 'pedidos disponibles', 40000);
    await sleep(2000);
    await enableSemantics(page);

    await clickLabel(page, ['Pedidos']);
    await sleep(4500);
    await enableSemantics(page);
    console.log('pedidos:', (await text(page)).slice(0, 300));
    await page.screenshot({ path: shotPath('09-pedidos.png') });
    console.log('pedidos ok');
  } finally {
    await browser.close();
  }
})();
