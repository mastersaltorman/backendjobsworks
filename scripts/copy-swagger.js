const { cpSync, existsSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');

// Vercel empaqueta la Function solo con lo que puede rastrear; los estáticos de
// swagger-ui-dist (CSS/JS/PNG) no entran. Copiamos los necesarios a src/ (siempre
// en el bundle) y a dist/ (entrypoint compilado) para servir Swagger UI offline.
const src = join(process.cwd(), 'node_modules', 'swagger-ui-dist');
const files = [
  'swagger-ui.css',
  'swagger-ui-bundle.js',
  'swagger-ui-standalone-preset.js',
  'favicon-32x32.png',
  'favicon-16x16.png',
];

const targets = [
  join(process.cwd(), 'src', 'swagger-ui'),
  join(process.cwd(), 'dist', 'swagger-ui'),
];

for (const targetRoot of targets) {
  mkdirSync(targetRoot, { recursive: true });
  for (const file of files) {
    const from = join(src, file);
    if (existsSync(from)) {
      cpSync(from, join(targetRoot, file));
    }
  }
}

console.log('Assets de Swagger UI copiados a src/swagger-ui y dist/swagger-ui');
