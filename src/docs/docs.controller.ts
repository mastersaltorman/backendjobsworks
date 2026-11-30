import { Controller, Get, Header, NotFoundException } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';

const ALLOWED = new Set(['BACKEND.md', 'HANDOFF.md', 'README.md']);

/** Documentación legible por humanos y por agentes, sin depender de archivos locales. */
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
    return readFileSync(join(process.cwd(), name), 'utf8');
  }
}
