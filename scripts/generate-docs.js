const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');

// Vercel empaqueta la Function de NestJS desde el entrypoint y no permite
// `includeFiles` para ese entrypoint (solo para `api/`). Para que /v1/docs/*
// funcione en producción, embebemos los .md como strings en el bundle.
const root = process.cwd();
const targetDir = join(root, 'src', 'docs');
const target = join(targetDir, 'docs-content.generated.ts');

const names = ['BACKEND.md', 'HANDOFF.md', 'README.md'];
const content = {};
for (const name of names) {
  content[name] = readFileSync(join(root, name), 'utf8');
}

const output = `// Archivo generado por scripts/generate-docs.js. No editar a mano.
// Embebe la documentación en el bundle para que Vercel la incluya en la Function.
export const DOCS_CONTENT: Record<string, string> = ${JSON.stringify(content, null, 2)};
`;

mkdirSync(targetDir, { recursive: true });
writeFileSync(target, output, 'utf8');
console.log(`Documentación embebida en ${target}`);
