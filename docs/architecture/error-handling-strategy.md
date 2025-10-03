# Error Handling Strategy

## Error Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant AI Worker
    participant OpenAI

    User->>Frontend: Action (upload, chat, etc.)
    Frontend->>API: HTTP Request

    alt Validation Error
        API-->>Frontend: 400 Bad Request
        Frontend-->>User: Display validation error
    else Auth Error
        API-->>Frontend: 401 Unauthorized
        Frontend->>Frontend: Clear session
        Frontend-->>User: Redirect to login
    else Limit Exceeded
        API-->>Frontend: 403 Forbidden
        Frontend-->>User: Show upgrade prompt
    else AI Worker Error
        API->>AI Worker: Process request
        AI Worker->>OpenAI: API call
        OpenAI-->>AI Worker: 429 Rate Limit
        AI Worker-->>API: 500 Internal Error
        API-->>Frontend: 500 with retry info
        Frontend-->>User: Show error + retry button
    else Success
        API-->>Frontend: 200 OK
        Frontend-->>User: Display result
    end
```

---

## Error Response Format

```typescript
// Standardized API error response
interface ApiError {
  error: {
    code: string;           // VALIDATION_ERROR, LIMIT_EXCEEDED, etc.
    message: string;        // Human-readable (localized)
    details?: Record<string, any>;
    timestamp: string;
    request_id: string;
  };
}
```

---

## Frontend Error Handling

```typescript
// lib/api/api-client.ts
export async function apiClient<T>(endpoint: string, options?: RequestInit): Promise<T> {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...options?.headers,
      },
    });

    if (!response.ok) {
      const error: ApiError = await response.json();

      // Handle specific error codes
      switch (error.error.code) {
        case 'UNAUTHORIZED':
          // Clear session and redirect to login
          clearAuthToken();
          window.location.href = '/login';
          break;
        case 'LIMIT_EXCEEDED':
          // Show upgrade modal
          showUpgradeModal(error.error.message);
          break;
        default:
          // Generic error toast
          toast.error(error.error.message);
      }

      throw new Error(error.error.message);
    }

    return response.json();
  } catch (err) {
    // Network errors
    if (err instanceof TypeError) {
      toast.error('Network error. Please check your connection.');
    }
    throw err;
  }
}
```

---

## Backend Error Handling

```typescript
// common/filters/http-exception.filter.ts
import { ExceptionFilter, Catch, ArgumentsHost, HttpException } from '@nestjs/common';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();
    const status = exception.getStatus();

    const errorResponse: ApiError = {
      error: {
        code: exception.name || 'INTERNAL_ERROR',
        message: exception.message,
        details: exception.getResponse(),
        timestamp: new Date().toISOString(),
        request_id: request.id || crypto.randomUUID(),
      },
    };

    // Log error with context
    this.logger.error({
      ...errorResponse,
      path: request.url,
      method: request.method,
      ip: request.ip,
    });

    response.status(status).json(errorResponse);
  }
}
```

---
