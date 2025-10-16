import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Observable } from 'rxjs';
import { randomUUID } from 'crypto';
import { ExtendedRequest } from '../interfaces/extended-request.interface';

@Injectable()
export class CorrelationIdInterceptor implements NestInterceptor {
  constructor() {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<ExtendedRequest>();
    const response = context.switchToHttp().getResponse<Response>();

    // Get correlation ID from request headers or generate a new one
    const correlationId =
      (request.headers['x-correlation-id'] as string) || randomUUID();

    // Inject correlation ID into request context
    request.correlationId = correlationId;

    // Add correlation ID to response headers
    response.setHeader('X-Correlation-ID', correlationId);

    return next.handle();
  }
}
