import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const payload =
      exception instanceof HttpException ? exception.getResponse() : null;
    const details =
      typeof payload === 'object' && payload !== null && 'message' in payload
        ? (payload as { message?: unknown }).message
        : payload;

    const code =
      typeof payload === 'object' && payload !== null && 'code' in payload
        ? String((payload as { code?: unknown }).code)
        : this.codeFromStatus(status);

    if (status >= 500) {
      this.logger.error(`${request.method} ${request.url}`, exception as Error);
    }

    response.status(status).json({
      error: {
        code,
        message:
          typeof payload === 'object' && payload !== null && 'message' in payload
            ? String((payload as { message?: unknown }).message)
            : status >= 500
              ? 'Error interno del servidor'
              : String(exception),
        details: status >= 500 ? undefined : details,
      },
      meta: { path: request.url, timestamp: new Date().toISOString() },
    });
  }

  private codeFromStatus(status: number): string {
    const map: Record<number, string> = {
      400: 'bad_request',
      401: 'unauthorized',
      403: 'forbidden',
      404: 'not_found',
      409: 'conflict',
      422: 'unprocessable_entity',
      429: 'rate_limited',
      500: 'internal_error',
    };
    return map[status] ?? 'error';
  }
}
