/**
 * Captura la pantalla de Inicio del candidato (mapa con ofertas cercanas).
 * Salida: shots/01-mapa.png
 */
const {
  shotPath,
  sleep,
  enableSemantics,
  waitText,
  login,
  launch,
} = require('./common');

(async () => {
  const { browser, page } = await launch();
  try {
    console.log('login candidato');
    await login(page, 'Candidato');
    await waitText(page, 'oportunidades disponibles', 40000);
    await sleep(2500);
    await enableSemantics(page);
    await page.screenshot({ path: shotPath('01-mapa.png') });
    console.log('mapa ok');
  } finally {
    await browser.close();
  }
})();
