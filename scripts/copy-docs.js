const { copyFileSync, existsSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');

// Vercel empaqueta la Function desde dist/. Copiamos la documentación para que
// /v1/docs/contract, /v1/docs/handoff y /v1/docs/readme funcionen en producción.
const root = process.cwd();
const target = join(root, 'dist', 'docs-content');
mkdirSync(target, { recursive: true });

for (const name of ['BACKEND.md', 'HANDOFF.md', 'README.md']) {
  const source = join(root, name);
  if (existsSync(source)) copyFileSync(source, join(target, name));
}

console.log(`Documentación copiada a ${target}`);
