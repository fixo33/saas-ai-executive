import {
  Injectable,
  Logger,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { AxiosError } from 'axios';

export interface ProcessDocumentRequest {
  documentId: string;
  filePath: string;
  fileType: string;
}

export interface ProcessDocumentResponse {
  status: string;
  jobId: string;
}

@Injectable()
export class AiWorkerClient {
  private readonly logger = new Logger(AiWorkerClient.name);
  private readonly aiWorkerUrl: string;
  private readonly timeout = 30000; // 30 seconds

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.aiWorkerUrl = this.configService.get<string>('AI_WORKER_URL', 'http://localhost:8000');
  }

  async processDocument(
    documentId: string,
    filePath: string,
    fileType: string,
  ): Promise<ProcessDocumentResponse> {
    const startTime = Date.now();
    const endpoint = `${this.aiWorkerUrl}/ai/process-document`;

    this.logger.log(
      `Initiating document processing for documentId: ${documentId}, endpoint: ${endpoint}`,
    );

    const payload: ProcessDocumentRequest = {
      documentId,
      filePath,
      fileType,
    };

    try {
      const response = await firstValueFrom(
        this.httpService.post<ProcessDocumentResponse>(endpoint, payload, {
          timeout: this.timeout,
          headers: {
            'Content-Type': 'application/json',
          },
        }),
      );

      const duration = Date.now() - startTime;
      this.logger.log(
        `Document processing initiated successfully for documentId: ${documentId}, ` +
        `jobId: ${response.data.jobId}, duration: ${duration}ms`,
      );

      return response.data;
    } catch (error) {
      const duration = Date.now() - startTime;

      if (error instanceof AxiosError) {
        const errorMessage = this.formatAxiosError(error);
        this.logger.error(
          `Failed to initiate document processing for documentId: ${documentId}, ` +
          `duration: ${duration}ms, error: ${errorMessage}`,
          error.stack,
        );

        // Handle different HTTP error scenarios
        if (error.code === 'ECONNREFUSED') {
          throw new InternalServerErrorException(
            'AI Worker service is unavailable. Please try again later.',
          );
        }

        if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
          throw new InternalServerErrorException(
            'AI Worker service request timed out. Please try again later.',
          );
        }

        if (error.response) {
          const status = error.response.status;
          const message = error.response.data?.message || 'Unknown error from AI Worker';

          if (status >= 400 && status < 500) {
            throw new BadRequestException(`AI Worker error: ${message}`);
          } else {
            throw new InternalServerErrorException(`AI Worker service error: ${message}`);
          }
        }
      }

      this.logger.error(
        `Unexpected error initiating document processing for documentId: ${documentId}, ` +
        `duration: ${duration}ms`,
        error,
      );

      throw new InternalServerErrorException(
        'Failed to initiate document processing due to an unexpected error.',
      );
    }
  }

  private formatAxiosError(error: AxiosError): string {
    if (error.response) {
      return `HTTP ${error.response.status}: ${JSON.stringify(error.response.data)}`;
    }
    if (error.request) {
      return `Network error: ${error.code || 'Unknown'}`;
    }
    return `Request setup error: ${error.message}`;
  }
}