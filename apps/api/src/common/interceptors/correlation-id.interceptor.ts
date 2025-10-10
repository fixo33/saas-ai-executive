import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { randomUUID } from 'crypto';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { Inject } from '@nestjs/common';
import { Logger } from 'winston';

@Injectable()
export class CorrelationIdInterceptor implements NestInterceptor {
  constructor(@Inject(WINSTON_MODULE_NEST_PROVIDER) private readonly logger: Logger) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();

    // Get correlation ID from request headers or generate a new one
    const correlationId = request.headers['x-correlation-id'] as string || randomUUID();

    // Inject correlation ID into request context
    request['correlationId'] = correlationId;

    // Add correlation ID to response headers
    response.setHeader('X-Correlation-ID', correlationId);

    // Add correlation ID to Winston logger context
    this.logger.defaultMeta = {
      ...this.logger.defaultMeta,
      correlationId,
    };

    return next.handle();
  }
}