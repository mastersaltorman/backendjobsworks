import { Controller, Get } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { isEnvEnabled } from '../common/env-flags';

@Controller('health')
export class HealthController {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  @Get()
  live() {
    return {
      status: 'ok',
      uptime: process.uptime(),
      // El cliente Flutter puede decidir entre Socket.IO y polling REST.
      realtime: isEnvEnabled(process.env.ENABLE_WEBSOCKETS) ? 'socket' : 'rest',
    };
  }

  @Get('ready')
  async ready() {
    try {
      await this.dataSource.query('SELECT 1');
      return {
        status: 'ready',
        database: 'up',
        engine: this.dataSource.options.type,
      };
    } catch {
      return { status: 'degraded', database: 'down' };
    }
  }
}
