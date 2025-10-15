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
    Web->>Web: Redirect to /chat
    Web-->>User: Chat interface displayed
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

## Selective RAG with Document Groups Workflow (Epic 7)

```mermaid
sequenceDiagram
    actor User
    participant Web as Next.js Web App
    participant API as NestJS API Gateway
    participant DB as PostgreSQL
    participant AI as Python AI Worker
    participant OpenAI

    User->>Web: Select document groups<br/>(e.g., "Marketing", "Finance")
    Web->>Web: Update selectedGroupIds state

    User->>Web: Type query: "Analyze Q3 revenue"
    Web->>API: POST /chat/sessions/{id}/messages<br/>{content, group_ids: ["uuid1", "uuid2"]}

    API->>DB: SELECT tenant_usage, tenant_limits

    alt Within Limit
        API->>DB: INSERT INTO chat_messages<br/>(role='user', content)
        API->>DB: UPDATE tenant_usage

        API->>AI: POST /ai/rag-query<br/>{query, tenant_id, group_ids: ["uuid1", "uuid2"]}

        AI->>OpenAI: Generate query embedding
        OpenAI-->>AI: Vector[3072]

        Note over AI,DB: Selective RAG - Filter by groups
        AI->>DB: SELECT dc.* FROM document_chunks dc<br/>JOIN document_group_memberships dgm ON dc.document_id = dgm.document_id<br/>WHERE dc.tenant_id = {tenant}<br/>AND dgm.group_id IN ('uuid1', 'uuid2')<br/>ORDER BY dc.embedding <=> query_vector<br/>LIMIT 5
        DB-->>AI: Top 5 chunks from selected groups only

        AI->>AI: Construct prompt with filtered context

        AI->>OpenAI: Stream GPT-5 completion

        loop Streaming response
            OpenAI-->>AI: Content delta
            AI-->>API: SSE: {type: "content", delta: "..."}
            API-->>Web: SSE: Forward delta
            Web-->>User: Display response
        end

        AI-->>API: SSE: {type: "citation", document_id, group_id}
        API-->>Web: SSE: Forward citation with group badge
        Web-->>User: Show citation with group color

        AI-->>API: SSE: {type: "done"}
        API->>DB: INSERT INTO chat_messages<br/>(role='assistant', content, citations)
    end
```

**Key Differences from Standard RAG:**
- User selects specific document groups before querying
- Vector search includes JOIN with `document_group_memberships` table
- Only chunks from documents in selected groups are retrieved
- Citations include group information for UI display

**Performance Considerations:**
- Composite index on `(tenant_id, group_id)` in `document_group_memberships`
- Query execution time: typically <100ms additional overhead vs standard RAG

---

## Stripe Checkout and Subscription Activation Workflow (Epic 7)

```mermaid
sequenceDiagram
    actor User
    participant Web as Next.js Web App
    participant API as NestJS API Gateway
    participant DB as PostgreSQL
    participant Stripe as Stripe API
    participant Webhook as Stripe Webhook

    Note over User: Trial user reaches usage limit

    User->>Web: Click "Upgrade to Premium"
    Web->>API: POST /stripe/create-checkout-session<br/>{price_id, success_url, cancel_url}

    API->>API: Extract user info from JWT<br/>(user_id, tenant_id, email)

    API->>Stripe: Create Checkout Session<br/>{customer_email, metadata: {user_id, tenant_id}}
    Stripe-->>API: {checkout_url, session_id}

    API-->>Web: 200 OK {checkout_url}
    Web->>Web: Redirect to Stripe Checkout
    Web-->>User: Stripe payment page displayed

    User->>Stripe: Enter payment details<br/>(test: 4242 4242 4242 4242)
    Stripe->>Stripe: Process payment

    alt Payment Successful
        Stripe->>User: Redirect to success_url
        User->>Web: Navigate to /payment-success

        Note over Stripe,API: Async Webhook (critical path)
        Stripe->>Webhook: POST /stripe/webhooks<br/>Event: checkout.session.completed

        Webhook->>Webhook: Verify signature<br/>(STRIPE_WEBHOOK_SECRET)

        Webhook->>Webhook: Extract metadata<br/>{user_id, tenant_id}

        Webhook->>DB: Begin Transaction
        Webhook->>DB: UPDATE users SET<br/>subscription_status='active',<br/>subscription_expires_at=NULL,<br/>stripe_customer_id='cus_xxx'
        Webhook->>DB: UPDATE tenant_limits SET<br/>max_documents=100,<br/>max_messages_per_month=1000
        Webhook->>DB: Commit Transaction

        Webhook-->>Stripe: 200 OK {received: true}

        Note over Web,User: User polls for activation
        Web->>API: GET /auth/me (check subscription_status)
        API->>DB: SELECT users WHERE id={user_id}
        DB-->>API: {subscription_status: 'active'}
        API-->>Web: {user: {subscription_status: 'active'}}

        Web->>Web: Redirect to /chat
        Web-->>User: "Premium activated! Enjoy unlimited features"

    else Payment Failed
        Stripe->>User: Show error message
        User->>Web: Redirect to cancel_url
        Web-->>User: "Payment cancelled. Try again?"
    end
```

**Security Notes:**
- Webhook endpoint is PUBLIC (no JWT auth)
- Signature verification is MANDATORY using `stripe-signature` header
- Idempotency: Use `event.id` to prevent duplicate processing
- Metadata validation: Ensure `user_id` exists before updating

**Failure Handling:**
- If webhook fails: User can retry payment or contact support
- Manual activation fallback: Admin API can activate user manually
- Webhook retry: Stripe automatically retries failed webhooks (exponential backoff)

---

## Document Group Management Workflow (Epic 7)

```mermaid
sequenceDiagram
    actor User
    participant Web as Next.js Web App
    participant API as NestJS API Gateway
    participant DB as PostgreSQL

    Note over User: User navigates to Documents page

    User->>Web: Click "+ New Group"
    Web->>Web: Show CreateGroupModal

    User->>Web: Fill form: name="Marketing", color="#3B82F6", icon="briefcase"
    Web->>API: POST /document-groups<br/>{name, description, color, icon}

    API->>API: Validate: color is valid hex, tenant_id from JWT
    API->>DB: INSERT INTO document_groups<br/>(tenant_id, name, description, color, icon)
    DB-->>API: {group: {id, name, ...}}

    API-->>Web: 201 Created {group}
    Web->>Web: Add group to local state<br/>(useDocumentGroupsStore)
    Web-->>User: Show success toast: "Group created"

    Note over User: User assigns documents to group

    User->>Web: Select documents (multi-select checkboxes)
    User->>Web: Click "Add to Group" → Select "Marketing"

    Web->>API: POST /documents/{doc1}/groups<br/>{group_ids: ["marketing_uuid"]}
    API->>DB: INSERT INTO document_group_memberships<br/>(document_id, group_id)<br/>ON CONFLICT DO NOTHING

    Web->>API: POST /documents/{doc2}/groups<br/>{group_ids: ["marketing_uuid"]}
    API->>DB: INSERT INTO document_group_memberships<br/>(document_id, group_id)

    API-->>Web: 200 OK {groups_assigned: 2}
    Web->>Web: Update document list UI<br/>(show group badges)
    Web-->>User: "2 documents added to Marketing"

    Note over User: User filters documents by group

    User->>Web: Click on "Marketing" group
    Web->>Web: Set selectedGroupId = "marketing_uuid"

    Web->>API: GET /documents?group_id=marketing_uuid
    API->>DB: SELECT d.* FROM documents d<br/>JOIN document_group_memberships dgm ON d.id = dgm.document_id<br/>WHERE dgm.group_id = 'marketing_uuid'<br/>AND d.tenant_id = {tenant}

    DB-->>API: Filtered document list
    API-->>Web: {documents: [...]}
    Web-->>User: Show only Marketing documents
```

**Business Rules:**
- Documents can belong to multiple groups (many-to-many)
- UNIQUE constraint prevents duplicate assignments
- Deleting a group does NOT delete documents (only memberships)
- Group colors/icons are optional (UI uses defaults if null)

---
