# API Specification

REST API design for the NestJS backend. All endpoints require JWT authentication (except auth endpoints) and enforce tenant isolation via `tenant_id` in JWT payload.

**Base URL:** `https://api.asistente-ejecutivo.com/v1` (production) | `http://localhost:3001/v1` (development)

**Authentication:** Bearer token in `Authorization` header
```
Authorization: Bearer <jwt_token>
```

**Standard Error Response Format:**
```typescript
interface ApiError {
  error: {
    code: string;           // Machine-readable error code
    message: string;        // Human-readable message (localized)
    details?: any;          // Additional context
    timestamp: string;      // ISO 8601 timestamp
    request_id: string;     // Unique request ID for debugging
  };
}
```

## Authentication Endpoints

### POST /auth/register
Register new tenant and initial user account.

**Request:**
```json
{
  "company_name": "Mi Empresa PYME",
  "email": "admin@miempresa.com",
  "password": "SecurePass123!",
  "name": "Juan Pérez",
  "language_preference": "es"
}
```

**Response (201 Created):**
```json
{
  "user": {
    "id": "uuid",
    "email": "admin@miempresa.com",
    "name": "Juan Pérez",
    "tenant_id": "uuid",
    "subscription_status": "trial",
    "subscription_expires_at": "2025-10-09T00:00:00Z"
  },
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Business Logic:**
- Creates Tenant, User, TenantLimits (trial plan), TenantUsage (initialized to 0)
- Password hashed with bcrypt (10 rounds)
- Trial expires 7 days from registration

---

### POST /auth/login
Authenticate existing user.

**Request:**
```json
{
  "email": "admin@miempresa.com",
  "password": "SecurePass123!"
}
```

**Response (200 OK):**
```json
{
  "user": {
    "id": "uuid",
    "email": "admin@miempresa.com",
    "name": "Juan Pérez",
    "tenant_id": "uuid"
  },
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

## Document Management Endpoints

### POST /documents
Upload new document for processing.

**Request:** Multipart form data
```
file: <binary>
metadata: {"tags": ["financial"]} (optional JSON)
```

**Response (201 Created):**
```json
{
  "document": {
    "id": "uuid",
    "filename": "informe_financiero_2024.pdf",
    "file_type": "pdf",
    "processing_status": "pending",
    "upload_date": "2025-10-02T14:30:00Z"
  }
}
```

**Business Logic:**
1. Validate file type (pdf, docx, xlsx) and size (max 10MB)
2. Check document limit (TenantLimits.max_documents)
3. Save to `/uploads/{tenant_id}/{uuid}-{filename}`
4. Queue for processing (Python AI Worker)
5. Increment TenantUsage.documents_count

---

### GET /documents
List all documents for current tenant.

**Query Parameters:**
- `status`: Filter by processing_status
- `limit`: Max results (default: 50)
- `offset`: Pagination offset

**Response (200 OK):**
```json
{
  "documents": [
    {
      "id": "uuid",
      "filename": "informe.pdf",
      "processing_status": "completed",
      "upload_date": "2025-10-02T14:30:00Z"
    }
  ],
  "pagination": {
    "total": 15,
    "limit": 50,
    "offset": 0
  }
}
```

---

### DELETE /documents/:id
Delete document and associated chunks.

**Response (204 No Content)**

---

## Chat Endpoints

### POST /chat/sessions
Create new chat session.

**Request:**
```json
{
  "title": "Análisis financiero Q3"
}
```

**Response (201 Created):**
```json
{
  "session": {
    "id": "uuid",
    "title": "Análisis financiero Q3",
    "created_at": "2025-10-02T15:00:00Z"
  }
}
```

---

### GET /chat/sessions
List all chat sessions.

**Response (200 OK):**
```json
{
  "sessions": [
    {
      "id": "uuid",
      "title": "Análisis Q3",
      "message_count": 12,
      "created_at": "2025-10-02T15:00:00Z"
    }
  ]
}
```

---

### POST /chat/sessions/:id/messages
Send message and get AI response (streaming).

**Request:**
```json
{
  "content": "¿Cuáles fueron los ingresos en Q3?"
}
```

**Response (200 OK - Server-Sent Events):**
```
event: message_start
data: {"message_id": "uuid"}

event: content_delta
data: {"delta": "Según los documentos"}

event: citation
data: {"document_id": "uuid", "relevance_score": 0.92}

event: message_complete
data: {"finish_reason": "stop"}
```

**Business Logic:**
1. Validate message limit
2. Save user message
3. Increment TenantUsage counters
4. Call Python AI Worker for RAG query
5. Stream response with citations

---

### GET /chat/sessions/:id/messages
Get all messages in session.

**Response (200 OK):**
```json
{
  "messages": [
    {
      "id": "uuid",
      "role": "user",
      "content": "¿Cuáles fueron los ingresos?",
      "created_at": "2025-10-02T15:01:00Z"
    },
    {
      "id": "uuid",
      "role": "assistant",
      "content": "Según los documentos...",
      "citations": [
        {
          "document_id": "uuid",
          "document_name": "informe.pdf",
          "relevance_score": 0.92
        }
      ],
      "created_at": "2025-10-02T15:01:05Z"
    }
  ]
}
```

---

## Usage Endpoints

### GET /usage/dashboard
Get current usage statistics.

**Response (200 OK):**
```json
{
  "plan_type": "trial",
  "documents": {
    "current": 8,
    "limit": 15,
    "percentage": 53.3
  },
  "messages": {
    "current": 23,
    "limit": 50,
    "percentage": 46.0
  },
  "subscription": {
    "status": "trial",
    "expires_at": "2025-10-09T00:00:00Z",
    "days_remaining": 7
  }
}
```

---

## Python AI Worker Internal API

**Base URL:** `http://ai-worker:8000` (internal only)

### POST /ai/process-document
Process uploaded document.

**Request:**
```json
{
  "document_id": "uuid",
  "tenant_id": "uuid",
  "file_path": "/uploads/tenant/doc.pdf",
  "file_type": "pdf"
}
```

**Response (200 OK):**
```json
{
  "document_id": "uuid",
  "status": "completed",
  "chunks_created": 78
}
```

**Processing Steps:**
1. Load document (LangChain loaders)
2. Split text (chunk_size=1000, overlap=200)
3. Generate embeddings (text-embedding-3-large)
4. Store chunks with pgvector embeddings

---

### POST /ai/rag-query
Execute RAG query.

**Request:**
```json
{
  "query": "¿Cuáles fueron los ingresos?",
  "tenant_id": "uuid",
  "top_k": 5,
  "stream": true
}
```

**Response (Streaming):**
```
data: {"type": "content", "delta": "Según"}
data: {"type": "citation", "document_id": "uuid"}
data: {"type": "done"}
```

**Processing Steps:**
1. Generate query embedding
2. Vector similarity search (pgvector, filtered by tenant_id)
3. Retrieve top_k chunks
4. Build prompt with context
5. Stream OpenAI GPT-5 response

---
