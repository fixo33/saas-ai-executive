import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface StreamGenerateRequest {
  query_text: string;
  tenant_id: string;
  language: 'es' | 'en';
  session_id: string;
  stream: boolean;
}

export interface StreamEvent {
  type: string;
  delta?: string;
  document_id?: string;
  document_name?: string;
  chunk_content?: string;
  relevance_score?: number;
  code?: string;
  message?: string;
  citations_count?: number;
}

@Injectable()
export class AIWorkerClient {
  private readonly logger = new Logger(AIWorkerClient.name);
  private readonly baseUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.baseUrl = this.configService.get<string>('AI_WORKER_URL', 'http://localhost:8001');
    this.logger.log(`AI Worker client initialized with URL: ${this.baseUrl}`);
  }

  /**
   * Stream generate response from AI worker
   *
   * @param request Streaming generation request
   * @param correlationId Request correlation ID for tracking
   * @returns Async iterator of stream events
   */
  async *streamGenerate(
    request: StreamGenerateRequest,
    correlationId?: string
  ): AsyncGenerator<StreamEvent> {
    const url = `${this.baseUrl}/ai/generate`;
    const timeout = 60000; // 60 seconds timeout for streaming

    this.logger.log(
      `Starting streaming request to AI worker: ${url}`,
      {
        correlationId,
        tenant_id: request.tenant_id,
        session_id: request.session_id,
        query_length: request.query_text.length
      }
    );

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
        body: JSON.stringify({
          ...request,
          stream: true // Ensure streaming mode is enabled
        }),
        signal: AbortSignal.timeout(timeout)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`AI worker request failed: ${response.status} ${response.statusText} - ${errorText}`);
      }

      if (!response.body) {
        throw new Error('No response body from AI worker');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      this.logger.log(
        `SSE stream established from AI worker`,
        { correlationId }
      );

      try {
        while (true) {
          const { done, value } = await reader.read();

          if (done) {
            this.logger.log(
              `SSE stream completed from AI worker`,
              { correlationId }
            );
            break;
          }

          buffer += decoder.decode(value, { stream: true });

          // Process complete SSE events
          const lines = buffer.split('\n');
          buffer = lines.pop() || ''; // Keep incomplete line in buffer

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = line.slice(6); // Remove 'data: ' prefix

                if (data === '[DONE]') {
                  // Special case for completion signal
                  yield { type: 'done' };
                  continue;
                }

                const event = JSON.parse(data) as StreamEvent;

                this.logger.debug(
                  `Received event from AI worker: ${event.type}`,
                  {
                    correlationId,
                    eventType: event.type,
                    hasDelta: !!event.delta,
                    hasCitation: event.type === 'citation'
                  }
                );

                yield event;
              } catch (parseError) {
                this.logger.warn(
                  `Failed to parse SSE event from AI worker: ${line}`,
                  {
                    correlationId,
                    error: parseError instanceof Error ? parseError.message : 'Unknown error'
                  }
                );
              }
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

    } catch (error) {
      this.logger.error(
        `Streaming request to AI worker failed`,
        {
          correlationId,
          error: error instanceof Error ? error.message : 'Unknown error',
          stack: error instanceof Error ? error.stack : undefined
        }
      );

      // Re-throw with more context
      if (error instanceof Error) {
        throw new Error(`AI worker streaming failed: ${error.message}`);
      } else {
        throw new Error('AI worker streaming failed with unknown error');
      }
    }
  }

  /**
   * Check if AI worker is healthy
   *
   * @returns Health status of AI worker
   */
  async healthCheck(): Promise<{ status: string; error?: string }> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(`${this.baseUrl}/ai/health`, {
        method: 'GET',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        return {
          status: 'unhealthy',
          error: `HTTP ${response.status}: ${response.statusText}`
        };
      }

      const data = await response.json();
      return {
        status: data.status || 'healthy'
      };
    } catch (error) {
      this.logger.error('AI worker health check failed', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return {
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}