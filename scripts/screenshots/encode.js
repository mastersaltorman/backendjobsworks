/**
 * Comprime las capturas de shots/ (WebP, 520 px de ancho) y regenera
 * src/landing/shots.generated.ts con las imágenes como data URI.
 *
 * No requiere Flutter ni la app encendida: usa los PNG ya guardados.
 *
 * Uso:
 *   npm run encode
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const CHROME =
  process.env.CHROME_PATH ||
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const WIDTH = 520;
const QUALITY = 0.82;
const OUTPUT = path.resolve(__dirname, '../../src/landing/shots.generated.ts');

/** Orden en que se muestran las capturas en la landing. */
const SHOTS = [
  {
    file: '01-mapa.png',
    id: 'mapa',
    title: 'Inicio',
    caption: 'Ofertas cerca de ti en el mapa.',
    alt: 'Pantalla de inicio de ChambaYa con el mapa y las ofertas cercanas.',
  },
  {
    file: '06-talento.png',
    id: 'talento',
    title: 'Talento',
    caption: 'Busca trabajadores cerca de ti.',
    alt: 'Pantalla de búsqueda de talento con candidatos y su distancia.',
  },
  {
    file: '04-chat.png',
    id: 'chat',
    title: 'Chat',
    caption: 'Conversa y coordina los detalles.',
    alt: 'Pantalla de chat entre un comercio y una candidata.',
  },
  {
    file: '09-pedidos.png',
    id: 'pedidos',
    title: 'Pedidos',
    caption: 'Toma pedidos de delivery.',
    alt: 'Pantalla de pedidos de delivery con la opción de tomar un pedido.',
  },
];

(async () => {
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent('<html><body></body></html>');

    const entries = [];
    for (const shot of SHOTS) {
      const file = path.join(__dirname, 'shots', shot.file);
      if (!fs.existsSync(file)) {
        throw new Error(`Falta ${file}. Ejecuta primero las capturas.`);
      }

      const b64 = fs.readFileSync(file).toString('base64');
      const res = await page.evaluate(
        async ({ dataUrl, width, quality }) => {
          const img = new Image();
          await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
            img.src = dataUrl;
          });
          const height = Math.round((img.height / img.width) * width);
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);
          return canvas.toDataURL('image/webp', quality);
        },
        { dataUrl: `data:image/png;base64,${b64}`, width: WIDTH, quality: QUALITY },
      );

      const bytes = Math.round(((res.length - 'data:image/webp;base64,'.length) * 3) / 4);
      console.log(shot.id, `${WIDTH}px`, `${Math.round(bytes / 1024)} KB`);

      entries.push(`  {
    id: '${shot.id}',
    title: '${shot.title}',
    caption: '${shot.caption}',
    alt: '${shot.alt}',
    dataUri:
      '${res}',
  },`);
    }

    const content = `/**
 * Capturas reales de la app Flutter (versión web) que se muestran en la
 * landing. Archivo generado por scripts/screenshots/encode.js: las imágenes
 * viajan como data URI para no depender de archivos estáticos en el despliegue.
 */

export type LandingShot = {
  id: string;
  title: string;
  caption: string;
  alt: string;
  dataUri: string;
};

export const LANDING_SHOTS: LandingShot[] = [
${entries.join('\n')}
];
`;

    fs.writeFileSync(OUTPUT, content);
    console.log('escrito', OUTPUT, `${Math.round(content.length / 1024)} KB`);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
