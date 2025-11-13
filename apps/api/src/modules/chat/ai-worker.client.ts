import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// Retry configuration constants
const QUERY_TIMEOUT = 120_000; // 120 seconds (2 minutes) for streaming queries - allows LLM processing time
const STREAM_CHUNK_TIMEOUT = 30_000; // 30 seconds max between stream chunks - detects stalled streams
const RETRY_DELAYS = [1000, 2000, 4000]; // 1s, 2s, 4s (milliseconds)
const MAX_RETRIES = 3;

/**
 * Response type enum - distinguishes RAG from general knowledge responses
 */
export enum ResponseType {
  RAG_ANSWER = 'RAG_ANSWER',
  GENERAL_KNOWLEDGE = 'GENERAL_KNOWLEDGE',
}

/**
 * Fallback reason enum - why fallback mode was triggered
 */
export enum FallbackReason {
  NO_DOCUMENTS = 'NO_DOCUMENTS',
  LOW_RELEVANCE = 'LOW_RELEVANCE',
}

export interface StreamGenerateRequest {
  query_text: string;
  tenant_id: string;
  language?: 'es' | 'en'; // User's preferred language (defaults to 'es')
  session_id: string;
  group_ids?: string[]; // 🆕 Epic 7: Selected document groups for RAG
  chat_history?: Array<{ role: string; content: string }>; // 🆕 Bug #12: Conversation history for context
  stream: boolean;
}

export interface StreamEvent {
  type: 'content' | 'citation' | 'metadata' | 'done' | 'error';

  // Content events
  delta?: string;

  // Citation events (only for RAG responses)
  document_id?: string;
  document_name?: string;
  group_id?: string; // 🆕 Epic 7: Group information
  group_name?: string; // 🆕 Epic 7: Group name
  group_color?: string; // 🆕 Epic 7: Group color
  chunk_content?: string;
  relevance_score?: number;

  // Metadata events (NEW in Story 2)
  response_type?: ResponseType;
  fallback_reason?: FallbackReason;
  similarity_scores?: number[];
  threshold_used?: number;

  // Done events
  citations_count?: number;

  // Error events
  code?: string;
  message?: string;
}

@Injectable()
export class AIWorkerClient {
  private readonly logger = new Logger(AIWorkerClient.name);
  private readonly baseUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.baseUrl = this.configService.get<string>(
      'AI_WORKER_URL',
      'http://localhost:8001',
    );
    this.logger.log(`AI Worker client initialized with URL: ${this.baseUrl}`);
  }

  /**
   * Stream generate response from AI worker with retry logic
   *
   * @param request Streaming generation request
   * @param correlationId Request correlation ID for tracking
   * @returns Async iterator of stream events
   */
  async *streamGenerate(
    request: StreamGenerateRequest,
    correlationId?: string,
  ): AsyncGenerator<StreamEvent> {
    const url = `${this.baseUrl}/ai/generate`;

    this.logger.log(`Starting streaming request to AI worker: ${url}`, {
      correlationId,
      tenant_id: request.tenant_id,
      session_id: request.session_id,
      query_length: request.query_text.length,
      group_ids_count: request.group_ids?.length || 0,
    });

    // Retry logic with exponential backoff
    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        this.logger.debug(
          `AI worker request attempt ${attempt + 1}/${MAX_RETRIES + 1}`,
          { correlationId },
        );

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
            'Cache-Control': 'no-cache',
            ...(correlationId && { 'X-Correlation-ID': correlationId }),
          },
          body: JSON.stringify({
            ...request,
            stream: true, // Ensure streaming mode is enabled
          }),
          signal: AbortSignal.timeout(QUERY_TIMEOUT),
        });

        if (!response.ok) {
          const errorText = await response.text();
          const error = new Error(
            `AI worker request failed: ${response.status} ${response.statusText} - ${errorText}`,
          );

          // Check if this is a connection error that should trigger retry
          if (this.isRetryableError(response.status, error)) {
            if (attempt < MAX_RETRIES) {
              const delay = RETRY_DELAYS[attempt];
              this.logger.warn(
                `AI worker request failed, retrying in ${delay}ms (attempt ${attempt + 1}/${MAX_RETRIES + 1})`,
                {
                  correlationId,
                  status: response.status,
                  error: error.message,
                  retryDelay: delay,
                },
              );
              await this.sleep(delay);
              continue;
            }
          }
          throw error;
        }

        if (!response.body) {
          throw new Error('No response body from AI worker');
        }

        // Success - process the stream
        yield* this.processStream(response, correlationId);
        return; // Exit the retry loop on success
      } catch (error) {
        // Check if this is a connection/timeout error that should trigger retry
        if (this.isRetryableError(0, error) && attempt < MAX_RETRIES) {
          const delay = RETRY_DELAYS[attempt];
          this.logger.warn(
            `AI worker connection failed, retrying in ${delay}ms (attempt ${attempt + 1}/${MAX_RETRIES + 1})`,
            {
              correlationId,
              error: error instanceof Error ? error.message : 'Unknown error',
              retryDelay: delay,
            },
          );
          await this.sleep(delay);
          continue;
        }

        // All retries exhausted or non-retryable error
        this.logger.error(
          `AI worker request failed after ${attempt + 1} attempts`,
          {
            correlationId,
            error: error instanceof Error ? error.message : 'Unknown error',
            stack: error instanceof Error ? error.stack : undefined,
          },
        );

        // Throw ServiceUnavailableException for worker connection issues
        throw new ServiceUnavailableException(
          'Document processing service unavailable',
        );
      }
    }
  }

  /**
   * Process Server-Sent Events stream with chunk timeout detection
   */
  private async *processStream(
    response: Response,
    correlationId?: string,
  ): AsyncGenerator<StreamEvent> {
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    this.logger.log(`SSE stream established from AI worker`, { correlationId });

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          this.logger.log(`SSE stream completed from AI worker`, {
            correlationId,
          });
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
                  hasCitation: event.type === 'citation',
                },
              );

              yield event;
            } catch (parseError) {
              this.logger.warn(
                `Failed to parse SSE event from AI worker: ${line}`,
                {
                  correlationId,
                  error:
                    parseError instanceof Error
                      ? parseError.message
                      : 'Unknown error',
                },
              );
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  /**
   * Check if an error is retryable
   */
  private isRetryableError(status: number, error: unknown): boolean {
    if (error instanceof Error) {
      // Connection errors, timeouts, and service unavailable errors are retryable
      if (
        error.message.includes('ECONNREFUSED') ||
        error.message.includes('ECONNRESET') ||
        error.message.includes('timeout') ||
        error.message.includes('ETIMEDOUT') ||
        error.name === 'AbortError'
      ) {
        return true;
      }
    }

    // HTTP status codes that are retryable
    return status === 503 || status === 502 || status === 504;
  }

  /**
   * Sleep for the specified number of milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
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
          error: `HTTP ${response.status}: ${response.statusText}`,
        };
      }

      const data = await response.json();
      return {
        status: data.status || 'healthy',
      };
    } catch (error) {
      this.logger.error('AI worker health check failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      return {
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
