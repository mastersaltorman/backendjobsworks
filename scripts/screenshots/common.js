/**
 * Utilidades compartidas por los scripts de captura.
 *
 * La app se sirve en modo debug con `flutter run -d web-server` porque el
 * build release web falla al arrancar por flutter_secure_storage_web.
 */
const path = require('path');
const { chromium } = require('playwright-core');

const CHROME =
  process.env.CHROME_PATH ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = process.env.APP_URL || 'http://127.0.0.1:8098/';
const SHOTS_DIR = path.join(__dirname, 'shots');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function shotPath(name) {
  return path.join(SHOTS_DIR, name);
}

async function enableSemantics(page) {
  await page.evaluate(() => document.querySelector('flt-semantics-placeholder')?.click());
  await sleep(700);
}

async function text(page) {
  return page.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').trim());
}

async function waitText(page, needle, timeout = 60000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if ((await text(page)).includes(needle)) return;
    await sleep(500);
  }
  throw new Error(`timeout "${needle}": ${(await text(page)).slice(0, 350)}`);
}

async function tryClick(page, el) {
  try {
    await el.click({ timeout: 2000 });
    return true;
  } catch {}
  try {
    await el.click({ force: true, timeout: 2000 });
    return true;
  } catch {}
  try {
    const box = await el.boundingBox();
    if (box) {
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      return true;
    }
  } catch {}
  return false;
}

async function clickLabel(page, names) {
  for (const name of names) {
    const locators = [
      page.locator(`flt-semantics[aria-label="${name}"]`),
      page.getByRole('button', { name, exact: false }),
      page.getByText(name, { exact: false }),
    ];
    for (const loc of locators) {
      const count = await loc.count().catch(() => 0);
      for (let i = 0; i < count; i++) {
        const el = loc.nth(i);
        if (await el.isVisible().catch(() => false)) {
          if (await tryClick(page, el)) return name;
        }
      }
    }
  }
  throw new Error('click not found: ' + names.join(' | '));
}

async function bootLogin(page, who) {
  await page.goto(BASE, { waitUntil: 'load', timeout: 90000 });
  await sleep(12000);
  await enableSemantics(page);
  await waitText(page, 'Saltar');
  await clickLabel(page, ['Saltar']);
  await waitText(page, 'Bienvenido de nuevo', 20000);
  await clickLabel(page, [who]);
  await sleep(9000);
  await enableSemantics(page);
}

async function login(page, who) {
  await bootLogin(page, who);
}

async function resetSession(page) {
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load', timeout: 90000 });
  await sleep(12000);
  await enableSemantics(page);
}

async function launch() {
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    locale: 'es-VE',
    timezoneId: 'America/Caracas',
    geolocation: { latitude: 11.4045, longitude: -69.6736 },
    permissions: ['geolocation'],
  });
  const page = await context.newPage();
  page.on('pageerror', () => {});
  return { browser, context, page };
}

module.exports = {
  BASE,
  SHOTS_DIR,
  sleep,
  shotPath,
  enableSemantics,
  text,
  waitText,
  clickLabel,
  login,
  resetSession,
  launch,
};
