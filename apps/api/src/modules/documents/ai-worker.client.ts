import {
  Injectable,
  Logger,
  InternalServerErrorException,
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

// Retry configuration constants
const PROCESSING_TIMEOUT = 300_000; // 5 minutes for document processing (increased from 60s)
const RETRY_DELAYS = [1000, 2000, 4000]; // 1s, 2s, 4s (milliseconds)
const MAX_RETRIES = 3;

export interface ProcessDocumentRequest {
  document_id: string;
  tenant_id: string;
  file_path: string;
  file_type: string;
}

export interface ProcessDocumentResponse {
  status: string;
  jobId: string;
}

@Injectable()
export class AiWorkerClient {
  private readonly logger = new Logger(AiWorkerClient.name);
  private readonly aiWorkerUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.aiWorkerUrl = this.configService.get<string>(
      'AI_WORKER_URL',
      'http://localhost:8009',
    );
  }

  async processDocument(
    documentId: string,
    tenantId: string,
    filePath: string,
    fileType: string,
    correlationId?: string,
  ): Promise<ProcessDocumentResponse> {
    const startTime = Date.now();
    const endpoint = `${this.aiWorkerUrl}/ai/process-document`;

    this.logger.log(
      `Initiating document processing for documentId: ${documentId}, endpoint: ${endpoint}`,
      { correlationId },
    );

    const payload: ProcessDocumentRequest = {
      document_id: documentId,
      tenant_id: tenantId,
      file_path: filePath,
      file_type: fileType,
    };

    // Retry logic with exponential backoff
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        this.logger.debug(
          `Document processing request attempt ${attempt + 1}/${MAX_RETRIES + 1}`,
          { correlationId, documentId },
        );

        const response = await firstValueFrom(
          this.httpService.post<ProcessDocumentResponse>(endpoint, payload, {
            timeout: PROCESSING_TIMEOUT,
            headers: {
              'Content-Type': 'application/json',
              ...(correlationId && { 'X-Correlation-ID': correlationId }),
            },
          }),
        );

        const duration = Date.now() - startTime;
        this.logger.log(
          `Document processing initiated successfully for documentId: ${documentId}, ` +
            `jobId: ${response.data.jobId}, duration: ${duration}ms`,
          { correlationId },
        );

        return response.data;
      } catch (error) {
        const duration = Date.now() - startTime;

        // Check if this is a retryable error
        if (this.isRetryableError(error) && attempt < MAX_RETRIES) {
          const delay = RETRY_DELAYS[attempt];
          this.logger.warn(
            `Document processing request failed, retrying in ${delay}ms (attempt ${attempt + 1}/${MAX_RETRIES + 1})`,
            {
              correlationId,
              documentId,
              error: error instanceof Error ? error.message : 'Unknown error',
              retryDelay: delay,
              duration,
            },
          );
          await this.sleep(delay);
          continue;
        }

        // All retries exhausted or non-retryable error
        const errorMessage = this.formatError(error);
        this.logger.error(
          `Document processing failed after ${attempt + 1} attempts for documentId: ${documentId}, ` +
            `duration: ${duration}ms, error: ${errorMessage}`,
          {
            correlationId,
            documentId,
            error: error instanceof Error ? error.stack : 'Unknown error',
            duration,
          },
        );

        // Handle connection/timeout errors with ServiceUnavailableException
        if (this.isConnectionError(error)) {
          throw new ServiceUnavailableException(
            'Document processing service unavailable',
          );
        }

        // Handle other HTTP errors
        if (error instanceof AxiosError && error.response) {
          const status = error.response.status;
          const message =
            error.response.data?.message || 'Unknown error from AI Worker';

          if (status >= 400 && status < 500) {
            throw new BadRequestException(`AI Worker error: ${message}`);
          } else {
            throw new InternalServerErrorException(
              `AI Worker service error: ${message}`,
            );
          }
        }

        throw new InternalServerErrorException(
          'Failed to initiate document processing due to an unexpected error.',
        );
      }
    }

    // This should never be reached, but TypeScript requires it
    throw new InternalServerErrorException(
      'Failed to initiate document processing after maximum retries.',
    );
  }

  /**
   * Check if an error is retryable
   */
  private isRetryableError(error: unknown): boolean {
    if (error instanceof AxiosError) {
      // Connection errors, timeouts, and service unavailable errors are retryable
      if (
        error.code === 'ECONNREFUSED' ||
        error.code === 'ECONNRESET' ||
        error.code === 'ETIMEDOUT' ||
        error.code === 'ECONNABORTED' ||
        error.message?.includes('timeout')
      ) {
        return true;
      }

      // HTTP status codes that are retryable
      if (error.response) {
        return (
          error.response.status === 503 ||
          error.response.status === 502 ||
          error.response.status === 504
        );
      }
    }

    return false;
  }

  /**
   * Check if an error is a connection error
   */
  private isConnectionError(error: unknown): boolean {
    if (error instanceof AxiosError) {
      return (
        error.code === 'ECONNREFUSED' ||
        error.code === 'ECONNRESET' ||
        error.code === 'ETIMEDOUT' ||
        error.code === 'ECONNABORTED' ||
        error.message?.includes('timeout')
      );
    }

    return false;
  }

  /**
   * Format error for logging
   */
  private formatError(error: unknown): string {
    if (error instanceof AxiosError) {
      return this.formatAxiosError(error);
    }
    if (error instanceof Error) {
      return error.message;
    }
    return 'Unknown error';
  }

  /**
   * Format Axios error for logging
   */
  private formatAxiosError(error: AxiosError): string {
    if (error.response) {
      return `HTTP ${error.response.status}: ${JSON.stringify(error.response.data)}`;
    }
    if (error.request) {
      return `Network error: ${error.code || 'Unknown'}`;
    }
    return `Request setup error: ${error.message}`;
  }

  /**
   * Sleep for the specified number of milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
