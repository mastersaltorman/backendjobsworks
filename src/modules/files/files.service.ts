import {
  BadRequestException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createReadStream, existsSync, mkdirSync, writeFileSync } from 'fs';
import { basename, dirname, join } from 'path';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { FileRecord } from '../../database/entities';

const ALLOWED: Record<string, string[]> = {
  cv: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  avatar: ['image/jpeg', 'image/png', 'image/webp'],
  job_image: ['image/jpeg', 'image/png', 'image/webp'],
};
const MAX_BYTES = 10 * 1024 * 1024;

@Injectable()
export class FilesService {
  constructor(
    @InjectRepository(FileRecord) private readonly files: Repository<FileRecord>,
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
  ) {}

  async upload(userId: string, kind: string, file: Express.Multer.File) {
    if (!ALLOWED[kind]) throw new BadRequestException('kind inválido');
    if (!ALLOWED[kind].includes(file.mimetype)) {
      throw new BadRequestException(`Tipo no permitido: ${file.mimetype}`);
    }
    if (file.size > MAX_BYTES) throw new BadRequestException('Archivo demasiado grande (máx. 10 MB)');

    const ext = file.mimetype.split('/')[1].replace('+', '-').slice(0, 10);
    const storageKey = `${kind}/${randomUUID()}.${ext}`;
    const target = this.pathFor(storageKey);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.buffer);

    const isPublic = kind !== 'cv';
    const saved = await this.files.save(
      this.files.create({
        ownerId: userId,
        kind,
        storageKey,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        public: isPublic,
      }),
    );

    return {
      id: saved.id,
      kind: saved.kind,
      url: isPublic
        ? `/v1/files/${saved.id}/raw`
        : `/v1/files/${saved.id}/download?token=${this.signToken(saved.id)}`,
      signed: !isPublic,
    };
  }

  async stream(id: string, token?: string): Promise<{ file: StreamableFile; mimeType: string }> {
    const record = await this.files.findOne({ where: { id } });
    if (!record) throw new NotFoundException('Archivo no encontrado');

    if (!record.public) {
      if (!token) throw new NotFoundException('Se requiere token');
      try {
        const payload = this.jwt.verify<{ sub: string }>(token, {
          secret: this.config.get<string>('JWT_SECRET'),
        });
        if (payload.sub !== id) throw new Error('token inválido');
      } catch {
        throw new NotFoundException('Token inválido o expirado');
      }
    }

    const path = this.pathFor(record.storageKey);
    if (!existsSync(path)) throw new NotFoundException('Archivo no disponible');
    return { file: new StreamableFile(createReadStream(path)), mimeType: record.mimeType };
  }

  private signToken(fileId: string): string {
    return this.jwt.sign(
      { sub: fileId },
      {
        secret: this.config.get<string>('JWT_SECRET'),
        expiresIn: Number(this.config.get('SIGNED_URL_TTL_SECONDS') ?? 300),
      },
    );
  }

  private pathFor(storageKey: string): string {
    const root = this.config.get<string>('LOCAL_STORAGE_PATH') ?? './storage';
    // storageKey se genera internamente; igualmente se blinda contra path traversal.
    const safe = basename(dirname(storageKey)) + '/' + basename(storageKey);
    return join(root, safe);
  }
}
