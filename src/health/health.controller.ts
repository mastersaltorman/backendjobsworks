import { Controller, Get } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

@Controller('health')
export class HealthController {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  @Get()
  live() {
    return {
      status: 'ok',
      uptime: process.uptime(),
      // El cliente Flutter puede decidir entre Socket.IO y polling REST.
      realtime: process.env.ENABLE_WEBSOCKETS === 'false' ? 'rest' : 'socket',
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
