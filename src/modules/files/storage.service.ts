import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { get, put } from '@vercel/blob';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'fs';
import { basename, dirname, join } from 'path';
import { Readable } from 'stream';

type StorageDriver = 'local' | 'blob';

/**
 * Almacenamiento de archivos.
 *
 * - `local`: escribe en `LOCAL_STORAGE_PATH` (modo local/autoalojado).
 * - `blob`: usa Vercel Blob (recomendado en Vercel). Autentica con OIDC si el
 *   store está conectado al proyecto, o con `BLOB_READ_WRITE_TOKEN`.
 *
 * En la DB, `FileRecord.storageKey` guarda la ruta relativa (local) o la URL
 * del blob. La URL es opaca; el acceso sigue pasando por `/files/:id/...`.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly driver: StorageDriver;
  private readonly blobAccess: 'private' | 'public';

  constructor(private readonly config: ConfigService) {
    const explicit = this.config.get<string>('STORAGE_DRIVER');
    const hasBlobToken = Boolean(
      this.config.get<string>('BLOB_READ_WRITE_TOKEN') ?? process.env.BLOB_READ_WRITE_TOKEN,
    );
    // En Vercel, si el store está conectado al proyecto, el SDK usa OIDC.
    const hasOidc = Boolean(process.env.VERCEL && process.env.BLOB_STORE_ID);

    this.driver =
      explicit === 'blob' || (!explicit && (hasBlobToken || hasOidc)) ? 'blob' : 'local';
    // El store de Blob es privado o público en su totalidad. La visibilidad por
    // archivo (CV privado vs avatar público) la controla la API con `FileRecord.public`.
    this.blobAccess = this.config.get<string>('BLOB_ACCESS') === 'public' ? 'public' : 'private';

    this.logger.log(
      this.driver === 'blob'
        ? `Almacenamiento: Vercel Blob (${this.blobAccess})`
        : `Almacenamiento local: ${this.root}`,
    );
  }

  async save(storageKey: string, body: Buffer, contentType: string): Promise<string> {
    if (this.driver === 'blob') {
      const result = await put(storageKey, body, {
        access: this.blobAccess,
        contentType,
        // El key ya incluye un UUID; no hace falta otro sufijo aleatorio.
        addRandomSuffix: false,
      });
      return result.url;
    }

    if (process.env.VERCEL) {
      throw new ServiceUnavailableException(
        'Configurá Vercel Blob (store conectado o BLOB_READ_WRITE_TOKEN) para subir archivos en Vercel',
      );
    }

    const target = this.localPath(storageKey);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, body);
    return storageKey;
  }

  async open(storageKey: string): Promise<Readable> {
    if (this.isBlobKey(storageKey)) {
      const result = await get(storageKey, { access: this.blobAccess });
      if (!result || result.statusCode !== 200 || !result.stream) {
        throw new NotFoundException('Archivo no disponible');
      }
      return Readable.fromWeb(result.stream as never);
    }

    const target = this.localPath(storageKey);
    if (!existsSync(target)) throw new NotFoundException('Archivo no disponible');
    return createReadStream(target);
  }

  private isBlobKey(storageKey: string): boolean {
    return /^https?:\/\//i.test(storageKey);
  }

  private get root(): string {
    return this.config.get<string>('LOCAL_STORAGE_PATH') ?? './storage';
  }

  private localPath(storageKey: string): string {
    // storageKey se genera internamente; igualmente se blinda contra path traversal.
    const safe = basename(dirname(storageKey)) + '/' + basename(storageKey);
    return join(this.root, safe);
  }
}
