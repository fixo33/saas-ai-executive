# Components

Major logical components across the fullstack architecture, organized by deployment boundaries and responsibilities.

## Frontend Web Application (Next.js)

**Responsibility:** User-facing web interface providing authentication, document management, and chat interaction.

**Key Interfaces:**
- HTTP requests to NestJS API Gateway (REST)
- Server-Side Rendering for authenticated pages
- Client-side state management (Zustand stores)
- Real-time SSE for AI response streaming

**Dependencies:**
- NestJS API Gateway (all backend operations)
- Vercel Edge Network (deployment and CDN)

**Technology Stack:**
- Next.js 15 (App Router), shadcn/ui, AI SDK Elements, Tailwind CSS
- TanStack Query for API state management
- Zustand for client-side state

**Key Sub-Components:**
- **Auth Pages** (`/login`, `/register`) - Static or server-rendered
- **Chat Interface** (`/chat/:sessionId`) - 🔄 PRINCIPAL - Default post-login route, streaming chat with group selector
- **Usage Dashboard** (`/usage`) - 🔄 RENOMBRADO (ex-dashboard) - SSR with usage metrics
- **Document Manager** (`/documents`) - 🔄 UPDATED - Upload UI, document list with group filtering
- **Document Groups** (`/documents/groups`) - 🆕 NEW - Create/manage document groups
- **Payment Success** (`/payment-success`) - 🆕 NEW - Stripe payment confirmation
- **Profile** (`/profile`) - 🔄 UPDATED - User settings + Stripe subscription management

---

## NestJS API Gateway

**Responsibility:** Central API hub handling authentication, authorization, business logic, and orchestration of Python AI Worker.

**Key Interfaces:**
- REST API endpoints (see API Specification section)
- HTTP client calls to Python AI Worker
- PostgreSQL database queries (via Prisma ORM)
- AWS SES email sending

**Dependencies:**
- PostgreSQL database (Prisma ORM)
- Python AI Worker (HTTP/Axios)
- AWS SES (email service)
- Stripe API (payment processing) - 🆕 Epic 7

**Technology Stack:**
- NestJS 10, TypeScript 5.3+, Prisma 5.x
- Passport.js (JWT authentication)
- Winston (structured logging)

**Key Modules (NestJS Architecture):**
- **AuthModule** - Registration, login, JWT generation
- **UsersModule** - User profile management
- **DocumentsModule** - Document upload, metadata CRUD, orchestrates AI processing
- **DocumentGroupsModule** - 🆕 Epic 7 - CRUD for document groups, group membership management
- **ChatModule** - 🔄 UPDATED - Session/message management, proxies RAG queries with group filtering
- **UsageModule** - Limit enforcement, usage tracking, dashboard queries
- **StripeModule** - 🆕 Epic 7 - Checkout sessions, webhook handling, customer portal
- **TenantModule** - Tenant management (future: multi-user per tenant)

**Cross-Cutting Concerns:**
- **TenantGuard** - Middleware extracting `tenant_id` from JWT, injecting into request context
- **UsageLimitGuard** - Pre-request validation of document/message limits
- **GlobalExceptionFilter** - Standardized error response formatting
- **LoggingInterceptor** - Request/response logging with request IDs

---

## Python AI Worker

**Responsibility:** Document processing (text extraction, chunking, embedding generation) and RAG query execution.

**Key Interfaces:**
- `/ai/process-document` - Document ingestion endpoint
- `/ai/rag-query` - RAG retrieval and generation endpoint
- PostgreSQL database (via SQLAlchemy) for vector operations
- OpenAI API (embeddings and GPT-5 completions)

**Dependencies:**
- PostgreSQL with pgvector (vector storage/search)
- OpenAI API (text-embedding-3-large, GPT-5)
- File system access to `/uploads` directory

**Technology Stack:**
- FastAPI (Python 3.11+)
- LangChain 0.1.x (document loaders, text splitters, chains)
- SQLAlchemy (database ORM with pgvector support)
- OpenAI Python SDK

**Key Modules:**
- **DocumentProcessor** - PDF/DOCX/XLSX loaders, text splitting, embedding generation
- **VectorStore** - pgvector database interface for chunk storage/retrieval
- **RAGPipeline** - Retrieval chain, prompt construction, LLM completion with streaming
- **EmbeddingService** - OpenAI embedding generation with retry logic

**Processing Workflow:**
1. Receive document processing request from NestJS
2. Load document with appropriate LangChain loader
3. Split into ~1000 char chunks with 200 char overlap
4. Generate embeddings (batch processing for efficiency)
5. Store chunks in `document_chunks` table with tenant isolation
6. Update document status in PostgreSQL

**RAG Query Workflow:**
1. Receive user query, tenant_id, and optional group_ids (🆕 Epic 7)
2. Generate query embedding
3. Execute pgvector cosine similarity search:
   - If group_ids provided: JOIN with document_group_memberships, filter by groups
   - Else: standard search filtered by tenant_id only
4. Retrieve top 5 chunks (from selected groups if applicable)
5. Construct prompt: system instruction + retrieved context + chat history + user query
6. Stream GPT-5 completion back to NestJS
7. Include citations with group information (🆕 Epic 7)

---

## PostgreSQL Database (with pgvector)

**Responsibility:** Persistent storage for all relational data and vector embeddings.

**Key Interfaces:**
- SQL queries from NestJS (via Prisma)
- SQL queries from Python AI Worker (via SQLAlchemy)
- pgvector extension for vector similarity operations

**Dependencies:** None (foundational data layer)

**Technology Stack:**
- PostgreSQL 15+ on AWS RDS
- pgvector 0.5.x extension

**Schema Design:**
- 10 core tables (🔄 +2 from Epic 7: document_groups, document_group_memberships)
- Strict tenant isolation via `tenant_id` foreign key on all tenant-scoped tables
- Vector index on `document_chunks.embedding` column
- Composite indexes for performance:
  - `(tenant_id, document_id)` on document_chunks
  - `(document_id, group_id)` UNIQUE on document_group_memberships (🆕 Epic 7)
  - `group_id` on document_group_memberships for efficient filtering (🆕 Epic 7)

---

## External Service Integrations

### OpenAI API

**Responsibility:** LLM completions and embedding generation.

**Key Operations:**
- `text-embedding-3-large` - Generate 3072-dim embeddings for documents and queries
- `GPT-5` - Strategic reasoning and response generation with streaming

**Integration Point:** Python AI Worker

**Rate Limits & Handling:**
- MVP: No specific rate limiting (OpenAI default tier limits apply)
- Error handling: Exponential backoff retry (3 attempts) for transient failures

---

### AWS SES (Simple Email Service)

**Responsibility:** Transactional email delivery.

**Key Operations:**
- Welcome email on registration
- Password reset emails (Phase 2)
- Contact form submissions (forwarded to admin)

**Integration Point:** NestJS API Gateway

**Configuration:**
- Sender: `noreply@asistente-ejecutivo.com`
- Templates: HTML email templates stored in NestJS
- Deliverability: Domain verification via DNS records

---

### Stripe API (Epic 7)

**Responsibility:** Payment processing and subscription management.

**Key Operations:**
- Create Checkout Session - Hosted payment page for premium subscriptions
- Process Webhooks - Automated subscription activation/cancellation
- Customer Portal - Self-service subscription management (cancel, update payment)

**Integration Point:** NestJS API Gateway (StripeModule)

**Security:**
- Webhook signature verification (HMAC SHA-256)
- PCI compliance through Stripe's hosted checkout (no card data in our system)
- Metadata for linking Stripe customers to our users

**Configuration:**
- Product: "Executive AI Advisor Premium"
- Pricing: Monthly recurring subscription
- Test mode for development with test cards (4242 4242 4242 4242)

---

## Component Interaction Diagram (Updated Epic 7)

```mermaid
graph TB
    subgraph "Frontend (Vercel)"
        WEB[Next.js App]
    end

    subgraph "Backend Services (AWS ECS)"
        API[NestJS API Gateway]
        AI[Python AI Worker]
    end

    subgraph "Data & Storage"
        DB[(PostgreSQL + pgvector)]
        FS[File System /uploads]
    end

    subgraph "External APIs"
        OPENAI[OpenAI API]
        SES[AWS SES]
        STRIPE[Stripe API]
    end

    WEB -->|REST API<br/>JWT Auth| API
    WEB -->|Redirect to Checkout| STRIPE
    API -->|SQL Queries<br/>Prisma ORM| DB
    API -->|HTTP POST<br/>/ai/process-document| AI
    API -->|HTTP POST<br/>/ai/rag-query<br/>+ group_ids| AI
    API -->|Send Email| SES
    API -->|Create Session<br/>Customer Portal| STRIPE
    STRIPE -->|Webhooks<br/>checkout.session.completed| API
    AI -->|Read Files| FS
    AI -->|Vector Search<br/>+ JOIN groups| DB
    AI -->|Generate Embeddings| OPENAI
    AI -->|RAG Completion| OPENAI

    style WEB fill:#4f46e5
    style API fill:#10b981
    style AI fill:#f59e0b
    style DB fill:#ec4899
    style STRIPE fill:#635bff
```

**Key Changes (Epic 7):**
- Added Stripe API integration for payment processing
- Updated RAG query flow to include group_ids parameter
- Stripe webhooks flow for automated subscription activation
- Vector search now includes JOIN with document_group_memberships when filtering by groups

---
