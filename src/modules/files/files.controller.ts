import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import multer from 'multer';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../common/decorators';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { FilesService } from './files.service';

// Vercel limita el body de una Function a 4.5 MB; en Vercel conviene UPLOAD_MAX_MB=4.
const MAX_UPLOAD_BYTES = Number(process.env.UPLOAD_MAX_MB ?? 10) * 1024 * 1024;

@UseGuards(JwtAuthGuard)
@Controller('files')
export class FilesController {
  constructor(private readonly files: FilesService) {}

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: multer.memoryStorage(),
      limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
    }),
  )
  upload(
    @CurrentUser('id') userId: string,
    @UploadedFile() file: Express.Multer.File,
    @Query('kind') kind: string,
  ) {
    if (!file) throw new BadRequestException('Falta el archivo');
    return this.files.upload(userId, kind, file);
  }

  @Get(':id/raw')
  async raw(
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { file, mimeType } = await this.files.stream(id);
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return file;
  }

  @Get(':id/download')
  async download(
    @Param('id') id: string,
    @Query('token') token: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { file, mimeType } = await this.files.stream(id, token);
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'private, no-store');
    return file;
  }
}
