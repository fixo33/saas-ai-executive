import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { captureException } from '../../config/sentry.config';
import { ExtendedRequest } from '../interfaces/extended-request.interface';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  constructor(private configService: ConfigService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<ExtendedRequest>();

    const correlationId = request.correlationId || 'unknown';
    const tenantId = request.tenantId || 'unknown';

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorCode = 'INTERNAL_SERVER_ERROR';
    let message = 'Internal server error occurred';
    let details: any = undefined;

    // Extract error information based on exception type
    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || responseObj.error || message;

        // Map HTTP status codes to user-friendly error codes
        errorCode = this.mapStatusToErrorCode(status, exception);

        if (responseObj.details) {
          details = responseObj.details;
        }
      }
    } else {
      // Handle non-HTTP exceptions (unexpected errors)
      this.logger.error('Unexpected error occurred', {
        exception,
        correlationId,
        tenantId,
        path: request.url,
        method: request.method,
      });
    }

    // Log error with correlation ID
    this.logger.error('HTTP Exception', {
      status,
      errorCode,
      message,
      path: request.url,
      method: request.method,
      correlationId,
      tenantId,
      userAgent: request.get('User-Agent'),
      ip: request.ip,
    });

    // Send error to Sentry for 5xx errors (if configured)
    if (status >= 500) {
      captureException(exception, {
        correlationId,
        tenantId,
        errorCode,
        path: request.url,
        method: request.method,
        userAgent: request.get('User-Agent'),
      });
    }

    // Construct standardized error response
    const errorResponse = {
      error: {
        code: errorCode,
        message: this.getLocalizedErrorMessage(errorCode, message),
        ...(details && { details }),
        timestamp: new Date().toISOString(),
        request_id: correlationId,
        ...(process.env.NODE_ENV !== 'production' && {
          stack: exception instanceof Error ? exception.stack : undefined,
        }),
      },
    };

    // Add retry-after header for rate limit errors
    if (status === HttpStatus.TOO_MANY_REQUESTS) {
      response.setHeader('Retry-After', '60'); // 60 seconds
    }

    response.status(status).json(errorResponse);
  }

  private mapStatusToErrorCode(
    status: number,
    exception: HttpException,
  ): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'VALIDATION_ERROR';
      case HttpStatus.UNAUTHORIZED:
        return 'UNAUTHORIZED';
      case HttpStatus.FORBIDDEN:
        // Check if it's a subscription-related error
        if (
          exception.message.toLowerCase().includes('subscription') ||
          exception.message.toLowerCase().includes('expired')
        ) {
          return 'SUBSCRIPTION_REQUIRED';
        }
        return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.TOO_MANY_REQUESTS:
        return 'RATE_LIMIT_EXCEEDED';
      case HttpStatus.REQUEST_TIMEOUT:
        return 'REQUEST_TIMEOUT';
      case HttpStatus.CONFLICT:
        return 'CONFLICT';
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return 'UNPROCESSABLE_ENTITY';
      case HttpStatus.SERVICE_UNAVAILABLE:
        // Check if it's a worker availability issue
        if (
          exception.message.toLowerCase().includes('worker') ||
          exception.message.toLowerCase().includes('processing')
        ) {
          return 'WORKER_UNAVAILABLE';
        }
        return 'SERVICE_UNAVAILABLE';
      case HttpStatus.GATEWAY_TIMEOUT:
        return 'GATEWAY_TIMEOUT';
      case HttpStatus.INTERNAL_SERVER_ERROR:
      default:
        // Check for specific OpenAI-related errors
        if (
          exception.message.toLowerCase().includes('openai') ||
          exception.message.toLowerCase().includes('rate limit')
        ) {
          return 'OPENAI_RATE_LIMIT';
        }
        if (exception.message.toLowerCase().includes('timeout')) {
          return 'SERVICE_TIMEOUT';
        }
        return 'INTERNAL_SERVER_ERROR';
    }
  }

  private getLocalizedErrorMessage(
    errorCode: string,
    defaultMessage: string,
  ): string {
    // For authentication errors, preserve security-conscious messages
    if (
      errorCode === 'UNAUTHORIZED' &&
      defaultMessage === 'Invalid credentials'
    ) {
      return defaultMessage; // Keep "Invalid credentials" as it's secure and user-friendly
    }

    // In a real implementation, you would use i18n to get localized messages
    // For now, return user-friendly English messages based on error codes
    const errorMessages: Record<string, string> = {
      VALIDATION_ERROR:
        'Invalid input provided. Please check your data and try again.',
      UNAUTHORIZED: 'Authentication required. Please log in.',
      SUBSCRIPTION_REQUIRED: defaultMessage, // Use the subscription guard's message
      FORBIDDEN: 'You do not have permission to perform this action.',
      NOT_FOUND: 'The requested resource was not found.',
      RATE_LIMIT_EXCEEDED:
        'Too many requests. Please wait a moment and try again.',
      REQUEST_TIMEOUT: 'Request timed out. Please try again.',
      CONFLICT: 'Resource conflict detected. Please refresh and try again.',
      UNPROCESSABLE_ENTITY: 'Unable to process the provided data.',
      WORKER_UNAVAILABLE:
        'Document processing service unavailable. Please try again later.',
      SERVICE_UNAVAILABLE:
        'Service temporarily unavailable. Please try again in a moment.',
      GATEWAY_TIMEOUT: 'External service timeout. Please try again.',
      OPENAI_RATE_LIMIT:
        'AI service temporarily unavailable. Please try again in a moment.',
      SERVICE_TIMEOUT: 'Service request timed out. Please try again.',
      INTERNAL_SERVER_ERROR: 'An unexpected error occurred. Please try again.',
    };

    return errorMessages[errorCode] || defaultMessage;
  }
}
