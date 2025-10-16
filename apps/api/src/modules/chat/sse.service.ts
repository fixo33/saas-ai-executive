import { Injectable, Logger } from '@nestjs/common';
import { Observable } from 'rxjs';

// Define custom MessageEvent interface for SSE
// (avoiding incorrect Angular dependency)
export interface SSEMessageEvent {
  data: string;
  type?: string;
  lastEventId?: string;
}

export interface SSEEvent {
  type: string;
  data: any;
}

@Injectable()
export class SSEService {
  private readonly logger = new Logger(SSEService.name);

  /**
   * Transform an async iterator into an Observable of Server-Sent Events
   *
   * @param source Async iterator of events
   * @returns Observable of formatted SSE events
   */
  streamToClient(source: AsyncIterable<any>): Observable<SSEMessageEvent> {
    return new Observable((observer) => {
      this.executeStream(source, observer);
    });
  }

  private async executeStream(
    source: AsyncIterable<any>,
    observer: any,
  ): Promise<void> {
    try {
      this.logger.log('Starting SSE stream transmission');

      for await (const chunk of source) {
        // Format the event as SSE
        const sseEvent = this.formatEvent(chunk);
        observer.next({ data: sseEvent } as SSEMessageEvent);
      }

      // Stream completed successfully
      this.logger.log('SSE stream completed successfully');
      observer.complete();
    } catch (error) {
      this.logger.error('SSE stream error:', error);

      // Send error event before closing
      const errorEvent = this.formatEvent({
        type: 'error',
        code: 'STREAM_ERROR',
        message:
          error instanceof Error ? error.message : 'Unknown streaming error',
      });
      observer.next({ data: errorEvent } as SSEMessageEvent);
      observer.error(error);
    }
  }

  /**
   * Format an event as Server-Sent Event
   *
   * @param event Event data to format
   * @returns Formatted SSE string
   */
  formatEvent(event: any): string {
    const eventType = event.type || 'message';
    const eventData = JSON.stringify(event);

    return `event: ${eventType}\ndata: ${eventData}\n\n`;
  }

  /**
   * Create a heartbeat event to keep the connection alive
   *
   * @returns Heartbeat SSE event
   */
  createHeartbeat(): string {
    return this.formatEvent({
      type: 'heartbeat',
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Create a connection established event
   *
   * @param correlationId Request correlation ID
   * @returns Connection established SSE event
   */
  createConnectionEvent(correlationId: string): string {
    return this.formatEvent({
      type: 'connection',
      status: 'established',
      correlationId,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * Create a completion event
   *
   * @param finalStats Final statistics
   * @returns Completion SSE event
   */
  createCompletionEvent(finalStats?: any): string {
    return this.formatEvent({
      type: 'completion',
      status: 'completed',
      timestamp: new Date().toISOString(),
      ...finalStats,
    });
  }
}
