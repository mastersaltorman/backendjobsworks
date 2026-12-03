const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

// Vercel empaqueta la Function rastreando imports/servidores. El `.wasm` de
// sql.js se carga en runtime y el rastreador no lo incluye. Para que la base
// funcione igual en local y en Vercel, lo embebemos como base64 y se lo pasamos
// a sql.js con `wasmBinary` (ver src/database/db.config.ts).
const root = process.cwd();
const wasm = readFileSync(join(root, 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm'));
const target = join(root, 'src', 'database', 'sqljs-wasm.generated.ts');

const output = `// Archivo generado por scripts/generate-sqljs-wasm.js. No editar a mano.
// sql.js necesita este binario en runtime; embebido viaja dentro de la Function.
export const SQLJS_WASM_BASE64 =
  '${wasm.toString('base64')}';
`;

writeFileSync(target, output, 'utf8');
console.log(`WASM de sql.js embebido en ${target} (${wasm.length} bytes)`);
