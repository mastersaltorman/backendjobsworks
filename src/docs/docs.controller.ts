import { Controller, Get, Header, NotFoundException } from '@nestjs/common';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { DOCS_CONTENT } from './docs-content.generated';

const ALLOWED = new Set(['BACKEND.md', 'HANDOFF.md', 'README.md']);

/** Documentación legible por humanos y por agentes. */
@Controller('docs')
export class DocsController {
  @Get('contract')
  @Header('Content-Type', 'text/markdown; charset=utf-8')
  contract(): string {
    return this.read('BACKEND.md');
  }

  @Get('handoff')
  @Header('Content-Type', 'text/markdown; charset=utf-8')
  handoff(): string {
    return this.read('HANDOFF.md');
  }

  @Get('readme')
  @Header('Content-Type', 'text/markdown; charset=utf-8')
  readme(): string {
    return this.read('README.md');
  }

  private read(name: string): string {
    if (!ALLOWED.has(name)) throw new NotFoundException('Documento no encontrado');

    // En producción (Vercel) la documentación va embebida en el bundle por
    // scripts/generate-docs.js. El filesystem funciona como fallback local.
    const embedded = DOCS_CONTENT[name];
    if (typeof embedded === 'string') return embedded;

    // Los otros candidatos cubren `nest start` y tests desde la raíz del repo.
    const candidates = [
      join(__dirname, '..', 'docs-content', name),
      join(process.cwd(), name),
      join(process.cwd(), '..', name),
    ];
    const found = candidates.find((candidate) => existsSync(candidate));
    if (!found) throw new NotFoundException(`Documento no disponible: ${name}`);
    return readFileSync(found, 'utf8');
  }
}
