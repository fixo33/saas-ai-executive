import { env } from '../env';
import { handleSessionExpired, isSessionExpired } from './session-handler';

const API_BASE_URL = env.apiUrl;

// Error code to user-friendly message mapping
const ERROR_MESSAGES: Record<string, string> = {
  'VALIDATION_ERROR': 'Invalid input provided. Please check your data and try again.',
  'UNAUTHORIZED': 'Authentication required. Please log in.', // Fallback only if backend message is not specific
  'SESSION_EXPIRED': 'Your session has expired. Please log in again.',
  'FORBIDDEN': 'You do not have permission to perform this action.',
  'NOT_FOUND': 'The requested resource was not found.',
  'RATE_LIMIT_EXCEEDED': 'Too many requests. Please wait a moment and try again.',
  'REQUEST_TIMEOUT': 'Request timed out. Please try again.',
  'CONFLICT': 'Resource conflict detected. Please refresh and try again.',
  'UNPROCESSABLE_ENTITY': 'Unable to process the provided data.',
  'WORKER_UNAVAILABLE': 'Document processing service unavailable. Please try again later.',
  'SERVICE_UNAVAILABLE': 'Service temporarily unavailable. Please try again in a moment.',
  'GATEWAY_TIMEOUT': 'External service timeout. Please try again.',
  'OPENAI_RATE_LIMIT': 'AI service temporarily unavailable. Please try again in a moment.',
  'OPENAI_TIMEOUT': 'AI service temporarily unavailable. Please try again in a moment.',
  'OPENAI_UNAVAILABLE': 'AI service temporarily unavailable. Please try again in a moment.',
  'SERVICE_TIMEOUT': 'Service request timed out. Please try again.',
  'INTERNAL_SERVER_ERROR': 'An unexpected error occurred. Please try again.',
  'STREAM_INTERRUPTED': 'Connection lost. Please refresh and try again.',
  'PROCESSING_FAILED': 'File processing failed. Please try a different file.',
  'FILE_NOT_FOUND': 'The requested file could not be found.',
  'TENANT_MISMATCH': 'You do not have permission to access this resource.',
  'INTERNAL_ERROR': 'An unexpected error occurred during processing.',
};

export interface ApiError {
  error: {
    code: string;
    message: string;
    timestamp: string;
    request_id: string;
    details?: Record<string, unknown>;
  };
}

export interface EnhancedApiError extends Error {
  statusCode: number;
  errorCode: string;
  correlationId: string;
  userMessage: string;
  details?: Record<string, unknown>;
}

export async function apiClient<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  let token = null;
  let correlationId = generateCorrelationId();

  if (typeof window !== 'undefined') {
    // Check localStorage first
    token = localStorage.getItem('auth_token');

    // Fallback to cookies if localStorage is empty
    if (!token) {
      const getCookie = (name: string): string | null => {
        const value = `; ${document.cookie}`;
        const parts = value.split(`; ${name}=`);
        if (parts.length === 2) {
          return parts.pop()?.split(';').shift() || null;
        }
        return null;
      };
      token = getCookie('auth_token');
    }
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Correlation-ID': correlationId,
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options?.headers,
    },
  });

  if (!response.ok) {
    let errorData: ApiError;
    let errorMessage: string;
    let errorCode: string;

    try {
      // First try to parse as JSON
      const responseText = await response.text();

      // Try to parse the response text as JSON
      try {
        errorData = JSON.parse(responseText) as ApiError;
        errorCode = errorData.error?.code || 'UNKNOWN_ERROR';
        errorMessage = errorData.error?.message || 'API request failed';
      } catch (jsonError) {
        // If JSON parsing fails, check if it's a plain text error
        if (responseText.toLowerCase().includes('invalid credentials')) {
          errorMessage = 'Invalid credentials';
          errorCode = 'UNAUTHORIZED';
        } else {
          errorMessage = 'API request failed';
          errorCode = 'UNKNOWN_ERROR';
        }
        errorData = {
          error: {
            code: errorCode,
            message: errorMessage,
            timestamp: new Date().toISOString(),
            request_id: correlationId,
          }
        };
      }

      // Check for session expiration (401 Unauthorized)
      if (isSessionExpired(response.status)) {
        handleSessionExpired();
        errorCode = 'SESSION_EXPIRED';
        errorMessage = 'Your session has expired. Please log in again.';
      }

      // For authentication errors, prefer backend message if it's specific and security-conscious
      let userMessage: string;
      if (errorCode === 'UNAUTHORIZED' && errorMessage?.trim() === 'Invalid credentials') {
        userMessage = errorMessage; // Use the specific backend message
      } else {
        userMessage = ERROR_MESSAGES[errorCode] || errorMessage;
      }

      const enhancedError = new Error(userMessage) as EnhancedApiError;
      enhancedError.statusCode = response.status;
      enhancedError.errorCode = errorCode;
      enhancedError.correlationId = errorData.error?.request_id || correlationId;
      enhancedError.userMessage = userMessage;
      enhancedError.details = errorData.error?.details;

      // Log error with correlation ID for debugging
      console.error('API Error:', {
        status: response.status,
        errorCode,
        correlationId: enhancedError.correlationId,
        message: errorMessage,
        userMessage,
        endpoint,
        originalResponse: responseText,
      });

      // Send critical errors to Sentry if configured
      if (response.status >= 500 && typeof window !== 'undefined' && (window as any).Sentry) {
        const sentry = (window as any).Sentry;
        sentry.captureException(enhancedError, {
          extra: {
            correlationId: enhancedError.correlationId,
            errorCode,
            endpoint,
            statusCode: response.status,
          },
        });
      }

      throw enhancedError;
    } catch (error: any) {
      // Final fallback
      const genericError = new Error(errorMessage! || 'API request failed') as EnhancedApiError;
      genericError.statusCode = response.status;
      genericError.errorCode = errorCode! || 'UNKNOWN_ERROR';
      genericError.correlationId = correlationId;
      genericError.userMessage = errorMessage! || 'API request failed';

      console.error('API Error (fallback):', {
        status: response.status,
        correlationId,
        endpoint,
        error,
      });

      throw genericError;
    }
  }

  // Extract correlation ID from response headers for successful requests
  const responseCorrelationId = response.headers.get('X-Correlation-ID');
  if (responseCorrelationId) {
    correlationId = responseCorrelationId;
  }

  // Log successful request correlation ID (only in development)
  if (process.env.NODE_ENV === 'development') {
    console.debug('API Success:', {
      endpoint,
      correlationId,
      status: response.status,
    });
  }

  // Handle 204 No Content responses (e.g., DELETE operations)
  if (response.status === 204) {
    return undefined as T;
  }

  // Check if response has content before parsing
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return response.json();
  }

  // If no content-type or not JSON, try to parse anyway (fallback for missing headers)
  const text = await response.text();
  if (!text || text.trim() === '') {
    return undefined as T;
  }

  try {
    return JSON.parse(text);
  } catch {
    // If parsing fails, return the text as-is wrapped in a generic object
    return { data: text } as T;
  }
}

// Helper function to generate correlation ID
function generateCorrelationId(): string {
  return `web_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// Helper function to check if error is retryable
export function isRetryableError(error: EnhancedApiError): boolean {
  const retryableCodes = [
    'RATE_LIMIT_EXCEEDED',
    'REQUEST_TIMEOUT',
    'WORKER_UNAVAILABLE',
    'SERVICE_UNAVAILABLE',
    'GATEWAY_TIMEOUT',
    'OPENAI_RATE_LIMIT',
    'OPENAI_TIMEOUT',
    'OPENAI_UNAVAILABLE',
    'SERVICE_TIMEOUT',
  ];

  return retryableCodes.includes(error.errorCode) && error.statusCode >= 500;
}

// Helper function to get retry delay
export function getRetryDelay(error: EnhancedApiError, attempt: number): number {
  const baseDelays: Record<string, number> = {
    'RATE_LIMIT_EXCEEDED': 5000, // 5 seconds
    'REQUEST_TIMEOUT': 1000,    // 1 second
    'WORKER_UNAVAILABLE': 2000,  // 2 seconds
    'SERVICE_UNAVAILABLE': 2000, // 2 seconds
    'GATEWAY_TIMEOUT': 1000,     // 1 second
    'OPENAI_RATE_LIMIT': 5000,    // 5 seconds
    'OPENAI_TIMEOUT': 1000,       // 1 second
  };

  const baseDelay = baseDelays[error.errorCode] || 1000;
  return baseDelay * Math.pow(2, Math.min(attempt - 1, 3)); // Exponential backoff, max 8x
}
