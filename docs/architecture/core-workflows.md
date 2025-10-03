# Core Workflows

Critical user journeys illustrated with sequence diagrams showing component interactions.

## User Registration Workflow

```mermaid
sequenceDiagram
    actor User
    participant Web as Next.js Web App
    participant API as NestJS API Gateway
    participant DB as PostgreSQL
    participant SES as AWS SES

    User->>Web: Fill registration form
    Web->>API: POST /auth/register<br/>{company_name, email, password, name}
    
    API->>DB: Begin Transaction
    API->>DB: INSERT INTO tenants
    API->>DB: INSERT INTO users (bcrypt hash)
    API->>DB: INSERT INTO tenant_limits (trial plan)
    API->>DB: INSERT INTO tenant_usage (zeros)
    API->>DB: Commit Transaction
    
    API->>API: Generate JWT token<br/>(user_id, tenant_id, email)
    
    API->>SES: Send welcome email (async)
    
    API-->>Web: 201 Created<br/>{user, tenant, access_token}
    Web->>Web: Store JWT in localStorage
    Web->>Web: Redirect to /dashboard
    Web-->>User: Dashboard displayed
```

---

## Document Upload and Processing Workflow

```mermaid
sequenceDiagram
    actor User
    participant Web as Next.js Web App
    participant API as NestJS API Gateway
    participant DB as PostgreSQL
    participant AI as Python AI Worker
    participant OpenAI

    User->>Web: Select PDF file and upload
    Web->>API: POST /documents<br/>(multipart/form-data)
    
    API->>DB: SELECT tenant_usage, tenant_limits<br/>(check document limit)
    alt Limit Exceeded
        API-->>Web: 403 Forbidden<br/>{error: "LIMIT_EXCEEDED"}
        Web-->>User: Show limit warning
    else Within Limit
        API->>API: Validate file (type, size)
        API->>API: Save to /uploads/{tenant_id}/{uuid}-{filename}
        API->>DB: INSERT INTO documents<br/>(status='pending')
        API->>DB: UPDATE tenant_usage<br/>(increment documents_count)
        
        API-->>Web: 201 Created<br/>{document: {id, status='pending'}}
        Web-->>User: Show "Processing..." status
        
        Note over API,AI: Async Processing (Background)
        API->>AI: POST /ai/process-document<br/>{document_id, tenant_id, file_path}
        
        AI->>AI: Load PDF with PyPDFLoader
        AI->>AI: Split text into chunks<br/>(size=1000, overlap=200)
        
        loop For each chunk
            AI->>OpenAI: Generate embedding<br/>(text-embedding-3-large)
            OpenAI-->>AI: Vector[3072]
            AI->>DB: INSERT INTO document_chunks<br/>(content, embedding, tenant_id)
        end
        
        AI->>DB: UPDATE documents<br/>(status='completed', chunks_count=78)
        AI-->>API: 200 OK {status='completed', chunks_created=78}
        
        Note over Web,User: User refreshes or polls
        Web->>API: GET /documents/{id}
        API->>DB: SELECT document
        API-->>Web: {status='completed'}
        Web-->>User: Show "Ready for queries"
    end
```

---

## RAG Chat Query Workflow

```mermaid
sequenceDiagram
    actor User
    participant Web as Next.js Web App
    participant API as NestJS API Gateway
    participant DB as PostgreSQL
    participant AI as Python AI Worker
    participant OpenAI

    User->>Web: Type query: "¿Cuáles fueron los ingresos en Q3?"
    Web->>API: POST /chat/sessions/{id}/messages<br/>(SSE stream connection)
    
    API->>DB: SELECT tenant_usage, tenant_limits<br/>(check message limit)
    alt Limit Exceeded
        API-->>Web: 403 Forbidden
        Web-->>User: Show upgrade prompt
    else Within Limit
        API->>DB: INSERT INTO chat_messages<br/>(role='user', content=query)
        API->>DB: UPDATE tenant_usage<br/>(increment messages_this_month, messages_total)
        
        API->>DB: SELECT last 5 messages FROM chat_messages<br/>(for context)
        
        API->>AI: POST /ai/rag-query (streaming)<br/>{query, tenant_id, session_history}
        
        AI->>OpenAI: Generate query embedding
        OpenAI-->>AI: Vector[3072]
        
        AI->>DB: SELECT * FROM document_chunks<br/>WHERE tenant_id = {tenant}<br/>ORDER BY embedding <=> query_vector<br/>LIMIT 5
        DB-->>AI: Top 5 relevant chunks with scores
        
        AI->>AI: Construct prompt:<br/>System + Context + History + Query
        
        AI->>OpenAI: Stream GPT-5 completion
        
        loop Streaming response
            OpenAI-->>AI: Content delta
            AI-->>API: SSE: {type: "content", delta: "..."}
            API-->>Web: SSE: Forward delta
            Web-->>User: Append to chat UI
        end
        
        AI-->>API: SSE: {type: "citation", document_id, score}
        API-->>Web: SSE: Forward citation
        Web-->>User: Display citation badge
        
        AI-->>API: SSE: {type: "done"}
        
        API->>DB: INSERT INTO chat_messages<br/>(role='assistant', content, citations)
        
        API-->>Web: SSE: message_complete
        Web-->>User: Enable input
    end
```

---

## Usage Limit Enforcement Workflow

```mermaid
sequenceDiagram
    participant API as NestJS API Gateway
    participant Guard as UsageLimitGuard
    participant DB as PostgreSQL
    participant Handler as Request Handler

    API->>Guard: Pre-request check<br/>(document upload or chat message)
    Guard->>DB: SELECT tenant_usage, tenant_limits<br/>WHERE tenant_id = {from JWT}
    DB-->>Guard: {usage, limits}
    
    alt Document Upload Request
        Guard->>Guard: Check: usage.documents_count < limits.max_documents
        alt Limit OK
            Guard->>Handler: Allow request
        else Limit Exceeded
            Guard-->>API: Throw ForbiddenException<br/>("LIMIT_EXCEEDED")
        end
    else Chat Message Request
        Guard->>Guard: If trial: check messages_total < 50
        Guard->>Guard: If premium: check messages_this_month < 1000
        alt Limit OK
            Guard->>Handler: Allow request
        else Limit Exceeded
            Guard-->>API: Throw ForbiddenException<br/>("LIMIT_EXCEEDED")
        end
    end
```

---

## Monthly Usage Reset Workflow (Premium Plans)

```mermaid
sequenceDiagram
    participant Cron as Scheduled Job<br/>(Phase 2)
    participant DB as PostgreSQL

    Note over Cron: Runs on 1st of every month at 00:00 UTC
    
    Cron->>DB: SELECT * FROM tenant_usage<br/>WHERE usage_reset_date <= NOW()<br/>AND tenant.plan_type = 'premium'
    
    loop For each tenant
        Cron->>DB: UPDATE tenant_usage SET<br/>messages_this_month = 0,<br/>usage_reset_date = DATE_ADD(NOW(), 1 MONTH),<br/>last_reset_at = NOW()
    end
    
    Cron->>Cron: Log reset count
```

**Note:** For MVP, monthly reset is NOT implemented. Only absolute limits enforced for trial users.

---
