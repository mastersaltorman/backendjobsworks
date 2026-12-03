import {
  BadRequestException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { apiPrefix } from '../../common/api-prefix';
import { FileRecord } from '../../database/entities';
import { StorageService } from './storage.service';

const ALLOWED: Record<string, string[]> = {
  cv: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  avatar: ['image/jpeg', 'image/png', 'image/webp'],
  job_image: ['image/jpeg', 'image/png', 'image/webp'],
};

@Injectable()
export class FilesService {
  constructor(
    @InjectRepository(FileRecord) private readonly files: Repository<FileRecord>,
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
    private readonly storage: StorageService,
  ) {}

  async upload(userId: string, kind: string, file: Express.Multer.File) {
    if (!ALLOWED[kind]) throw new BadRequestException('kind inválido');
    if (!ALLOWED[kind].includes(file.mimetype)) {
      throw new BadRequestException(`Tipo no permitido: ${file.mimetype}`);
    }
    if (file.size > this.maxBytes) {
      throw new BadRequestException(`Archivo demasiado grande (máx. ${this.maxMb} MB)`);
    }

    const ext = file.mimetype.split('/')[1].replace('+', '-').slice(0, 10);
    const storageKey = `${kind}/${randomUUID()}.${ext}`;
    const isPublic = kind !== 'cv';
    const persistedKey = await this.storage.save(
      storageKey,
      file.buffer,
      file.mimetype,
    );

    const saved = await this.files.save(
      this.files.create({
        ownerId: userId,
        kind,
        storageKey: persistedKey,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        public: isPublic,
      }),
    );

    const prefix = apiPrefix();
    return {
      id: saved.id,
      kind: saved.kind,
      url: isPublic
        ? `/${prefix}/files/${saved.id}/raw`
        : `/${prefix}/files/${saved.id}/download?token=${this.signToken(saved.id)}`,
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

    const stream = await this.storage.open(record.storageKey);
    return { file: new StreamableFile(stream), mimeType: record.mimeType };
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

  private get maxMb(): number {
    return Number(this.config.get('UPLOAD_MAX_MB') ?? 10);
  }

  private get maxBytes(): number {
    return this.maxMb * 1024 * 1024;
  }
}
