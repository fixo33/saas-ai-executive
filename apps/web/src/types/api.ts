import { Citation } from './models';

export interface ChatHistoryResponse {
  messages: Array<{
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    citations?: Citation[];
    created_at: string;
  }>;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    timestamp?: string;
    details?: Record<string, unknown>;
  };
}

export interface StreamChatRequest {
  session_id: string;
  content: string;
  language: 'es' | 'en';
}

export interface StreamChatResponse {
  message_id: string;
  delta?: string;
  citations?: Citation[];
  finish_reason?: string;
}

// Error response types for different HTTP status codes
export interface UnauthorizedError extends ApiError {
  error: {
    code: 'UNAUTHORIZED';
    message: string;
  };
}

export interface ForbiddenError extends ApiError {
  error: {
    code: 'FORBIDDEN';
    message: string;
  };
}

export interface BadRequestError extends ApiError {
  error: {
    code: 'BAD_REQUEST';
    message: string;
    details?: {
      field?: string;
      value?: unknown;
    };
  };
}

export interface ServiceUnavailableError extends ApiError {
  error: {
    code: 'SERVICE_UNAVAILABLE';
    message: string;
  };
}

export interface NetworkError {
  message: string;
  code?: string;
  status?: number;
}