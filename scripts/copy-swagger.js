const { readFileSync, writeFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');

// Vercel empaqueta la Function solo con lo que puede rastrear; los estáticos de
// swagger-ui-dist (CSS/JS/PNG) no entran. Los embebemos como base64 en un módulo
// TS generado para servirlos desde memoria, sin depender del filesystem.
const src = join(process.cwd(), 'node_modules', 'swagger-ui-dist');
const assets = {
  'swagger-ui.css': { contentType: 'text/css; charset=utf-8', file: 'swagger-ui.css' },
  'swagger-ui-bundle.js': { contentType: 'application/javascript; charset=utf-8', file: 'swagger-ui-bundle.js' },
  'swagger-ui-standalone-preset.js': { contentType: 'application/javascript; charset=utf-8', file: 'swagger-ui-standalone-preset.js' },
  'favicon-32x32.png': { contentType: 'image/png', file: 'favicon-32x32.png' },
  'favicon-16x16.png': { contentType: 'image/png', file: 'favicon-16x16.png' },
};

const out = {};
for (const [name, { contentType, file }] of Object.entries(assets)) {
  const path = join(src, file);
  if (!existsSync(path)) continue;
  out[name] = { contentType, base64: readFileSync(path).toString('base64') };
}

const target = join(process.cwd(), 'src', 'swagger-assets.generated.ts');
const body =
  '// Archivo generado por scripts/copy-swagger.js. No editar a mano.\n' +
  'export const SWAGGER_ASSETS: Record<string, { contentType: string; base64: string }> = ' +
  JSON.stringify(out, null, 2) +
  ';\n';

writeFileSync(target, body, 'utf8');
console.log(`Assets de Swagger UI embebidos en ${target}`);
