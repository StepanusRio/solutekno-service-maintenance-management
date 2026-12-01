import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Request, Response } from 'express';
import { Observable, tap } from 'rxjs';

@Injectable()
export class RequestLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request & { correlationId?: string }>();
    const response = http.getResponse<Response>();

    const headerId = request.headers['x-correlation-id'];
    const correlationId =
      typeof headerId === 'string' && headerId.trim().length > 0
        ? headerId.trim()
        : randomUUID();

    request.correlationId = correlationId;
    response.setHeader('x-correlation-id', correlationId);

    const startTime = Date.now();
    const { method, url } = request;

    return next.handle().pipe(
      tap({
        next: () => {
          const durationMs = Date.now() - startTime;
          this.logger.log(
            `[${correlationId}] ${method} ${url} ${response.statusCode} ${durationMs}ms`,
          );
        },
        error: () => {
          const durationMs = Date.now() - startTime;
          this.logger.warn(
            `[${correlationId}] ${method} ${url} ${response.statusCode} ${durationMs}ms`,
          );
        },
      }),
    );
  }
}
