# Asistente Ejecutivo de IA para PYMEs - Fullstack Architecture Document

---

## Introduction

This document outlines the complete fullstack architecture for **Asistente Ejecutivo de IA para PYMEs**, including backend systems, frontend implementation, and their integration. It serves as the single source of truth for AI-driven development, ensuring consistency across the entire technology stack.

This unified approach combines what would traditionally be separate backend and frontend architecture documents, streamlining the development process for modern fullstack applications where these concerns are increasingly intertwined.

### Starter Template or Existing Project

**N/A - Greenfield Project**

This is a greenfield project with no existing starter template. The architecture is designed from scratch based on the specific requirements outlined in the PRD, optimized for:
- Rapid MVP development (5-6 weeks timeline)
- RAG-powered AI capabilities with Python/LangChain
- Multi-tenant SaaS architecture
- Future scalability toward multi-agent systems

The tech stack has been carefully selected to balance rapid development velocity (leveraging Next.js, NestJS, shadcn/ui) with the specialized AI/ML requirements (Python, LangChain, OpenAI).

### Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2025-10-03 | 1.3 | Updated all configurations: next.config.js → next.config.ts with TypeScript, added complete Prisma schema with driver adapters | Winston (Architect) |
| 2025-10-03 | 1.2 | Added comprehensive best practices sections for Next.js 15.1+, NestJS 11.x, Prisma 5.x, and LangChain (verified with Context7 MCP) | Winston (Architect) |
| 2025-10-03 | 1.1 | Updated tech stack versions: Next.js 15.1+, NestJS 11.x (verified with Context7 MCP) | Winston (Architect) |
| 2025-10-02 | 1.0 | Initial architecture document creation from PRD and brief | Winston (Architect) |

---

## High Level Architecture

### Technical Summary

The **Asistente Ejecutivo de IA para PYMEs** employs a **hybrid microservices architecture** combining a TypeScript-based web tier with a Python-based AI processing tier. The frontend is built with **Next.js 15+ (App Router)** using shadcn/ui components and AI SDK Elements for optimized chat interfaces, deployed to Vercel for edge optimization. The backend consists of a **NestJS API Gateway** handling HTTP requests, authentication, and business logic, alongside a dedicated **Python AI Worker** microservice responsible for document processing, embedding generation, and RAG-powered query execution using LangChain and OpenAI GPT-5.

All services communicate via REST APIs (MVP phase) with a clear migration path to message queues for asynchronous processing. Data persistence leverages a single **PostgreSQL 15+ instance with pgvector extension** for both relational data and vector embeddings, ensuring strict **tenant isolation** via `tenant_id` filtering at the ORM level. This architecture achieves the PRD's core goals: rapid MVP delivery (5-6 weeks), enterprise-grade multi-tenant security, sub-8-second AI response times, and a foundation for future multi-agent orchestration with LangGraph.

The monorepo structure (`/apps/web`, `/apps/api`, `/apps/ai-worker`, `/packages/shared`) enables TypeScript type sharing, unified versioning, and coordinated deployments while maintaining clear service boundaries.

### Platform and Infrastructure Choice

**Platform:** AWS + Vercel Hybrid

**Rationale:**
After evaluating multiple platform options (AWS Full Stack, Vercel + Supabase, GCP AI-focused), we selected a hybrid approach optimizing for both rapid frontend deployment and robust backend/AI infrastructure:

**Vercel (Frontend):**
- **Why:** Next.js optimization out-of-the-box, edge network for global performance, zero-config deployments
- **Services:** Static/SSR hosting, Edge Functions, Analytics
- **Cost:** Free tier for MVP with generous limits

**AWS (Backend + AI + Database):**
- **Why:** Flexible infrastructure for hybrid microservices, PostgreSQL RDS with pgvector support, cost-effective for compute-heavy AI workloads
- **Services:**
  - **ECS Fargate or App Runner:** Container hosting for NestJS API and Python AI Worker
  - **RDS PostgreSQL 15+:** Primary database with pgvector extension
  - **S3:** Document storage (Phase 2 migration from local filesystem)
  - **SES:** Transactional emails (registration, contact form)
  - **CloudWatch:** Logging and basic monitoring
- **Cost Target:** <$100/month during MVP (RDS free tier + Fargate spot instances)

**Alternative Considered (Not Chosen):**
- **Vercel + Supabase:** Rejected due to limited control over Python AI worker deployment and pgvector configuration complexity in Supabase
- **AWS Full Stack (Lambda):** Rejected due to cold start concerns for Python AI worker with large LangChain dependencies

**Deployment Host and Regions:**
- **Frontend (Vercel):** Global edge network with primary region auto-selected (likely EU-West for Spanish market proximity)
- **Backend (AWS):** eu-west-1 (Ireland) - closest AWS region to Spain with full service availability

### Repository Structure

**Structure:** Monorepo with workspace-based package management

**Monorepo Tool:** npm workspaces (native Node.js, zero additional dependencies)

**Rationale:**
- **Simplicity:** npm workspaces provide sufficient monorepo capabilities without Turborepo/Nx overhead for a 3-service architecture
- **Type Sharing:** Enables seamless TypeScript type sharing between Next.js frontend and NestJS backend via `packages/shared`
- **Unified Versioning:** Single `package.json` for dependency management reduces version conflicts
- **Claude Code Optimization:** Single repository context improves AI-assisted development efficiency
- **Migration Path:** Can adopt Turborepo in Phase 2 if build performance becomes a bottleneck

**Package Organization:**

```
saas-ai-executive/
├── apps/
│   ├── web/              # Next.js 15+ frontend (Vercel deployment)
│   ├── api/              # NestJS backend API gateway (AWS ECS)
│   └── ai-worker/        # Python LangChain AI service (AWS ECS)
├── packages/
│   ├── shared/           # Shared TypeScript types, constants, utilities
│   ├── ui/               # Shared UI components (if needed beyond shadcn/ui)
│   └── config/           # Shared ESLint, TypeScript, Jest configs
├── infrastructure/       # AWS CDK or Terraform IaC (Phase 2)
└── docs/                 # PRD, architecture, API specs
```

**Inter-Package Dependencies:**
- `apps/web` → `packages/shared` (API types, constants)
- `apps/api` → `packages/shared` (data models, validation schemas)
- `apps/ai-worker` → Standalone Python service (shares data models via OpenAPI schema or JSON definitions)

### High Level Architecture Diagram

```mermaid
graph TB
    subgraph "User Layer"
        U[SME Executive User]
        B[Web Browser]
    end

    subgraph "Frontend - Vercel Edge"
        WEB[Next.js 15 App<br/>shadcn/ui + AI SDK Elements<br/>SSR + Client Components]
        EDGE[Edge Functions<br/>Middleware]
    end

    subgraph "Backend - AWS ECS"
        API[NestJS API Gateway<br/>Auth, Session, CRUD<br/>JWT Validation]
        AI[Python AI Worker<br/>LangChain RAG Pipeline<br/>OpenAI Integration]
    end

    subgraph "Data Layer - AWS"
        DB[(PostgreSQL 15 + pgvector<br/>Relational Data + Embeddings<br/>Tenant Isolation)]
        FS[S3 Document Storage<br/>Phase 2]
    end

    subgraph "External Services"
        OAI[OpenAI API<br/>GPT-5 + text-embedding-3-large]
        SES[AWS SES<br/>Email Delivery]
    end

    U -->|HTTPS| B
    B -->|HTTPS| EDGE
    EDGE -->|SSR/API Routes| WEB
    WEB -->|REST API| API
    API -->|Document Processing| AI
    API -->|SQL Queries| DB
    AI -->|Vector Search| DB
    AI -->|Generate Embeddings| OAI
    AI -->|RAG Completion| OAI
    API -->|Send Emails| SES
    API -->|Future: Upload Docs| FS

    style WEB fill:#4f46e5
    style API fill:#10b981
    style AI fill:#f59e0b
    style DB fill:#ec4899
    style OAI fill:#8b5cf6
```

### Architectural Patterns

- **Hybrid Microservices Architecture:** Separates web API concerns (NestJS) from AI/ML workloads (Python) while maintaining simplicity for MVP. - _Rationale:_ Leverages language-specific strengths (TypeScript for web robustness, Python for AI ecosystem access) and enables independent scaling of AI-heavy operations.

- **Jamstack + Server-Side Rendering (Next.js App Router):** Static generation for landing pages, SSR for authenticated dashboards, Client Components for interactive chat. - _Rationale:_ Optimizes performance with static content where possible while supporting dynamic, personalized user experiences.

- **Repository Pattern (Backend):** Abstract database access through repository classes in NestJS and SQLAlchemy services. - _Rationale:_ Enables comprehensive testing with mock repositories, facilitates future database migration, enforces tenant isolation at ORM layer.

- **API Gateway Pattern:** NestJS acts as single entry point for all frontend requests, proxying to Python AI worker when needed. - _Rationale:_ Centralizes authentication, rate limiting, request logging, and tenant validation before routing to specialized services.

- **RAG Pipeline Pattern (AI Worker):** Standardized retrieval → augmentation → generation workflow using LangChain components. - _Rationale:_ Proven pattern for grounded AI responses, modular design enables swapping components (e.g., embeddings model, retrieval algorithm) without rewriting core logic.

- **Component-Based UI with Composition:** React components following shadcn/ui patterns, AI SDK Elements for chat-specific patterns (streaming, citations). - _Rationale:_ Reusability, maintainability, and leveraging battle-tested UI patterns accelerates development.

- **JWT-Based Stateless Authentication:** Passport.js JWT strategy with 7-day expiration, payload includes `user_id`, `tenant_id`, `email`. - _Rationale:_ Stateless design scales horizontally, tenant_id in token enables automatic multi-tenant filtering in all API requests.

- **Tenant Isolation by Design:** Every database query filtered by `tenant_id` at ORM level (Prisma middleware, SQLAlchemy query filters). - _Rationale:_ Critical for multi-tenant SaaS security, preventing cross-tenant data leaks through systematic enforcement.

- **Optimistic UI Updates (Frontend):** UI updates immediately on user action, rolls back if API fails. - _Rationale:_ Perceived performance improvement, better UX during document uploads and chat interactions.

- **Error Boundary Pattern (React):** Component-level error boundaries prevent entire app crashes, graceful degradation. - _Rationale:_ Resilience, especially important for streaming AI responses that may encounter mid-stream failures.

---

## Tech Stack

This is the **DEFINITIVE** technology selection for the entire project. All development must use these exact versions and technologies.

### Technology Stack Table

| Category | Technology | Version | Purpose | Rationale |
|----------|-----------|---------|---------|-----------|
| **Frontend Language** | TypeScript | 5.3+ | Type-safe frontend development | Static typing prevents runtime errors, improves IDE support, enables shared types with backend |
| **Frontend Framework** | Next.js | 15.1+ | React framework with SSR/SSG | App Router for modern patterns, built-in optimization, Vercel deployment synergy, streaming support for AI responses |
| **UI Component Library** | shadcn/ui | Latest | Headless component primitives | Radix UI foundation, full customization, copy-paste components eliminate dependency bloat, professional aesthetic |
| **AI UI Components** | AI SDK Elements | Latest (@ai-sdk/react) | Pre-built chat UI patterns | Optimized for streaming LLM responses, citation display, markdown rendering, reduces custom chat UI development |
| **State Management** | React Context + Zustand | Zustand 4.x | Client state management | Context for global auth state, Zustand for complex chat/document state, avoids Redux complexity for MVP |
| **Styling** | Tailwind CSS | 3.4+ | Utility-first CSS framework | Included with Next.js and shadcn/ui, rapid styling, consistent design system, optimized for production |
| **Internationalization** | next-intl | 3.x | Spanish/English i18n | Next.js App Router native support, type-safe translations, locale-based routing |
| **Backend Language** | TypeScript | 5.3+ | Type-safe backend development | Consistency with frontend, shared types via monorepo, reduces context switching |
| **Backend Framework** | NestJS | 11.x | Enterprise Node.js framework | Modular architecture, built-in DI, Passport integration, TypeScript-first, production-ready patterns |
| **API Style** | REST | - | HTTP API design | Simpler than GraphQL for MVP, well-understood patterns, easy debugging, clear caching semantics |
| **ORM (TypeScript)** | Prisma | 5.x | Database access layer | Type-safe queries, migration management, excellent Next.js/NestJS integration, auto-generated types |
| **AI/ML Language** | Python | 3.11+ | AI worker service | LangChain ecosystem requirement, best-in-class AI/ML libraries, OpenAI SDK native support |
| **AI/ML Framework** | LangChain | 0.1.x (Python) | RAG pipeline orchestration | Document loaders, text splitters, vector store integration, proven RAG patterns, active ecosystem |
| **LLM Provider** | OpenAI | GPT-5 (Sept 2025) | Strategic reasoning generation | Latest model with superior reasoning, Spanish language proficiency, function calling for structured outputs |
| **Embedding Model** | OpenAI Embeddings | text-embedding-3-large | Document vectorization | 3072 dimensions for high precision, strong multilingual support (Spanish), production-ready |
| **Database** | PostgreSQL | 15+ | Primary relational database | ACID compliance, JSON support, mature ecosystem, pgvector extension for vector storage |
| **Vector Extension** | pgvector | 0.5.x | Vector similarity search | Native PostgreSQL extension, cosine similarity operators, eliminates separate vector DB complexity |
| **Cache** | Redis | 7.x (Phase 2) | Session and query caching | Not in MVP, planned for Phase 2 to cache embeddings and session data |
| **File Storage** | Local Filesystem (MVP) → S3 (Phase 2) | - | Document uploads | Local `/uploads` for MVP speed, migrate to S3 for durability and multi-instance support |
| **Authentication** | Passport.js + JWT | Passport 0.7.x | User authentication | JWT strategy for stateless auth, bcrypt password hashing, 7-day token expiration |
| **Frontend Testing** | Jest + React Testing Library | Jest 29.x, RTL 14.x | Component and unit tests | Standard React testing stack, shadcn/ui component compatibility, snapshot testing |
| **Backend Testing** | Jest + Supertest | Jest 29.x | API integration tests | NestJS native testing support, HTTP endpoint testing, mock external services |
| **Python Testing** | pytest | 7.x | AI worker unit tests | Python standard, fixture support, async test support for LangChain pipelines |
| **E2E Testing** | Manual (MVP) → Playwright (Phase 2) | - | End-to-end flows | Manual QA for MVP speed, Playwright adoption post-MVP for regression suite |
| **Build Tool** | npm scripts | npm 10.x | Task orchestration | Native Node.js tooling, sufficient for monorepo without Turborepo complexity |
| **Bundler (Frontend)** | Webpack (Next.js default) | 5.x (via Next.js) | Frontend bundling | Next.js abstracts Webpack config, optimized for App Router, zero config required |
| **Bundler (Backend)** | esbuild (via NestJS) | Latest | Backend bundling | Fast TypeScript compilation, NestJS CLI integration |
| **IaC Tool** | AWS CDK or Terraform (Phase 2) | - | Infrastructure as code | Not in MVP (manual ECS/RDS setup), Phase 2 for reproducible deployments |
| **CI/CD** | GitHub Actions | - | Automated testing and deployment | Free for public repos, integrated with GitHub, Vercel and AWS deployment actions available |
| **Monitoring** | AWS CloudWatch + Sentry | Sentry 7.x | Error tracking and metrics | CloudWatch for infra metrics, Sentry for application errors, free tiers for MVP |
| **Logging** | Winston (NestJS) + Python logging | Winston 3.x | Structured application logs | JSON-structured logs, log levels, CloudWatch integration, debugging support |
| **Email Service** | AWS SES | - | Transactional emails | Registration, password reset, contact form, cost-effective ($0.10/1000 emails) |
| **HTTP Client (Frontend)** | fetch API + TanStack Query | TanStack Query 5.x | API communication | Native fetch, TanStack Query for caching/refetching, React Server Components compatible |
| **HTTP Client (Backend)** | Axios | 1.x | Service-to-service calls | NestJS → Python AI worker communication, retry logic, timeout configuration |
| **Validation** | Zod | 3.x | Runtime type validation | Shared validation schemas, TypeScript inference, API request/response validation |
| **Date Handling** | date-fns | 3.x | Date manipulation and formatting | Lightweight, tree-shakeable, i18n support for Spanish/English date formats |

---

## Data Models

Core business entities that drive the multi-tenant RAG-powered assistant. These models are implemented in Prisma (NestJS/TypeScript) and SQLAlchemy (Python AI Worker), with strict tenant isolation enforced at the ORM level.

### Tenant

**Purpose:** Represents a company/organization in the multi-tenant architecture. Every other entity is scoped to a tenant via `tenant_id` foreign key.

**Key Attributes:**
- `id`: UUID - Primary key
- `company_name`: String - Organization name (displayed in UI)
- `created_at`: Timestamp - Registration date
- `updated_at`: Timestamp - Last modification

**TypeScript Interface:**

```typescript
interface Tenant {
  id: string;
  company_name: string;
  created_at: Date;
  updated_at: Date;
}
```

**Relationships:**
- One-to-Many: Users (a tenant has multiple users)
- One-to-Many: Documents (a tenant owns multiple documents)
- One-to-Many: ChatSessions (a tenant has multiple chat sessions)
- One-to-One: TenantLimits (plan configuration)
- One-to-One: TenantUsage (current usage tracking)

---

### User

**Purpose:** Individual user account with authentication credentials. Users belong to a tenant and inherit tenant-scoped permissions.

**Key Attributes:**
- `id`: UUID - Primary key
- `email`: String (unique) - Login identifier and contact
- `password_hash`: String - bcrypt hashed password (salt rounds: 10)
- `name`: String - Display name
- `tenant_id`: UUID - Foreign key to Tenant (multi-tenant isolation)
- `subscription_status`: Enum - 'trial' | 'active' | 'inactive'
- `subscription_expires_at`: Timestamp (nullable) - Trial expiration date
- `language_preference`: String - 'es' | 'en' (default: 'es')
- `created_at`: Timestamp
- `updated_at`: Timestamp

**TypeScript Interface:**

```typescript
type SubscriptionStatus = 'trial' | 'active' | 'inactive';
type LanguagePreference = 'es' | 'en';

interface User {
  id: string;
  email: string;
  password_hash: string; // Never exposed in API responses
  name: string;
  tenant_id: string;
  subscription_status: SubscriptionStatus;
  subscription_expires_at: Date | null;
  language_preference: LanguagePreference;
  created_at: Date;
  updated_at: Date;
}

// Sanitized version for API responses
interface UserResponse {
  id: string;
  email: string;
  name: string;
  tenant_id: string;
  subscription_status: SubscriptionStatus;
  subscription_expires_at: Date | null;
  language_preference: LanguagePreference;
  created_at: Date;
}
```

**Relationships:**
- Many-to-One: Tenant (user belongs to one tenant)
- One-to-Many: ChatSessions (user creates multiple chat sessions)

---

### Document

**Purpose:** Metadata for uploaded business documents (PDF, DOCX, XLSX). Actual file stored in filesystem, embeddings stored in DocumentChunk.

**Key Attributes:**
- `id`: UUID - Primary key
- `tenant_id`: UUID - Foreign key to Tenant (isolation)
- `filename`: String - Original filename with extension
- `file_type`: String - 'pdf' | 'docx' | 'xlsx'
- `file_path`: String - Local storage path (e.g., `/uploads/{tenant_id}/{uuid}-{filename}`)
- `file_size_bytes`: Integer - File size for validation
- `processing_status`: Enum - 'pending' | 'processing' | 'completed' | 'failed'
- `error_message`: String (nullable) - Processing error details if failed
- `metadata`: JSONB - Extensible field for future features (tags, categories, page count)
- `upload_date`: Timestamp
- `updated_at`: Timestamp

**TypeScript Interface:**

```typescript
type DocumentFileType = 'pdf' | 'docx' | 'xlsx';
type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';

interface Document {
  id: string;
  tenant_id: string;
  filename: string;
  file_type: DocumentFileType;
  file_path: string;
  file_size_bytes: number;
  processing_status: ProcessingStatus;
  error_message: string | null;
  metadata: Record<string, any>; // JSONB for extensibility
  upload_date: Date;
  updated_at: Date;
}
```

**Relationships:**
- Many-to-One: Tenant (document belongs to one tenant)
- One-to-Many: DocumentChunks (document split into multiple chunks)

---

### DocumentChunk

**Purpose:** Text fragments from processed documents with vector embeddings for semantic search. Core entity for RAG retrieval.

**Key Attributes:**
- `id`: UUID - Primary key
- `document_id`: UUID - Foreign key to Document
- `tenant_id`: UUID - Foreign key to Tenant (denormalized for fast filtering)
- `chunk_index`: Integer - Position in document (0-based)
- `content`: Text - Extracted text content (max ~1000 chars per chunk)
- `embedding`: Vector(3072) - OpenAI text-embedding-3-large vector
- `metadata`: JSONB - Page number, section, character offsets
- `created_at`: Timestamp

**TypeScript Interface:**

```typescript
interface DocumentChunk {
  id: string;
  document_id: string;
  tenant_id: string;
  chunk_index: number;
  content: string;
  embedding: number[]; // 3072-dimensional vector (pgvector type in DB)
  metadata: {
    page?: number;
    section?: string;
    char_start?: number;
    char_end?: number;
  };
  created_at: Date;
}

// For RAG retrieval results
interface RetrievedChunk {
  chunk_id: string;
  document_id: string;
  document_name: string;
  content: string;
  similarity_score: number; // Cosine similarity (0-1)
  metadata: Record<string, any>;
}
```

**Relationships:**
- Many-to-One: Document (chunk belongs to one document)
- Many-to-One: Tenant (chunk scoped to tenant)

**Index Requirements:**
- Vector index on `embedding` column using pgvector (`vector_cosine_ops`)
- Composite index on `(tenant_id, document_id)` for filtered queries

---

### ChatSession

**Purpose:** Individual chat conversation (similar to ChatGPT conversation threads). Users can have multiple parallel sessions.

**Key Attributes:**
- `id`: UUID - Primary key
- `tenant_id`: UUID - Foreign key to Tenant (isolation)
- `user_id`: UUID - Foreign key to User (session owner)
- `title`: String - Auto-generated from first message or custom
- `created_at`: Timestamp
- `updated_at`: Timestamp - Updates on new message

**TypeScript Interface:**

```typescript
interface ChatSession {
  id: string;
  tenant_id: string;
  user_id: string;
  title: string;
  created_at: Date;
  updated_at: Date;
}

// With message count for UI
interface ChatSessionWithStats {
  id: string;
  tenant_id: string;
  user_id: string;
  title: string;
  message_count: number;
  last_message_preview: string | null;
  created_at: Date;
  updated_at: Date;
}
```

**Relationships:**
- Many-to-One: Tenant (session belongs to tenant)
- Many-to-One: User (session owned by user)
- One-to-Many: ChatMessages (session contains messages)

---

### ChatMessage

**Purpose:** Individual message in a chat session (user query or AI response with citations).

**Key Attributes:**
- `id`: UUID - Primary key
- `session_id`: UUID - Foreign key to ChatSession
- `role`: Enum - 'user' | 'assistant' | 'system'
- `content`: Text - Message text content
- `citations`: JSONB - Array of document references (for assistant messages)
- `created_at`: Timestamp

**TypeScript Interface:**

```typescript
type MessageRole = 'user' | 'assistant' | 'system';

interface Citation {
  document_id: string;
  document_name: string;
  chunk_content: string;
  relevance_score: number;
}

interface ChatMessage {
  id: string;
  session_id: string;
  role: MessageRole;
  content: string;
  citations: Citation[] | null; // Only for assistant messages
  created_at: Date;
}

// For streaming responses (AI SDK format)
interface StreamingMessage {
  id: string;
  role: MessageRole;
  content: string; // Incrementally updated
  citations?: Citation[];
}
```

**Relationships:**
- Many-to-One: ChatSession (message belongs to session)

---

### TenantLimits

**Purpose:** Plan-based usage limits for each tenant (trial vs premium). Enforced before operations.

**Key Attributes:**
- `id`: UUID - Primary key
- `tenant_id`: UUID - Foreign key to Tenant (one-to-one)
- `plan_type`: Enum - 'trial' | 'premium' | 'enterprise' (future)
- `max_documents`: Integer - Document upload limit (trial: 15, premium: 100)
- `max_messages_per_month`: Integer - Chat message limit (trial: 50 total, premium: 1000/month)
- `trial_duration_days`: Integer - Trial length (default: 7)
- `created_at`: Timestamp
- `updated_at`: Timestamp

**TypeScript Interface:**

```typescript
type PlanType = 'trial' | 'premium' | 'enterprise';

interface TenantLimits {
  id: string;
  tenant_id: string;
  plan_type: PlanType;
  max_documents: number;
  max_messages_per_month: number;
  trial_duration_days: number;
  created_at: Date;
  updated_at: Date;
}

// Plan presets
const PLAN_LIMITS: Record<PlanType, Omit<TenantLimits, 'id' | 'tenant_id' | 'created_at' | 'updated_at'>> = {
  trial: {
    plan_type: 'trial',
    max_documents: 15,
    max_messages_per_month: 50, // Total, not monthly
    trial_duration_days: 7,
  },
  premium: {
    plan_type: 'premium',
    max_documents: 100,
    max_messages_per_month: 1000,
    trial_duration_days: 0, // No trial for premium
  },
  enterprise: {
    plan_type: 'enterprise',
    max_documents: -1, // Unlimited
    max_messages_per_month: -1,
    trial_duration_days: 0,
  },
};
```

**Relationships:**
- One-to-One: Tenant (limits configured per tenant)

---

### TenantUsage

**Purpose:** Current usage tracking for enforcement and dashboard display. Updated atomically on operations.

**Key Attributes:**
- `id`: UUID - Primary key
- `tenant_id`: UUID - Foreign key to Tenant (one-to-one)
- `documents_count`: Integer - Current uploaded documents (decrements on delete)
- `messages_this_month`: Integer - Messages sent this month (resets monthly for premium)
- `messages_total`: Integer - All-time message count (for trial absolute limit)
- `usage_reset_date`: Timestamp - Next monthly reset date (1st of next month)
- `last_reset_at`: Timestamp (nullable) - Last monthly reset timestamp
- `updated_at`: Timestamp

**TypeScript Interface:**

```typescript
interface TenantUsage {
  id: string;
  tenant_id: string;
  documents_count: number;
  messages_this_month: number;
  messages_total: number;
  usage_reset_date: Date;
  last_reset_at: Date | null;
  updated_at: Date;
}

// Combined view for UI dashboard
interface UsageDashboard {
  tenant_id: string;
  plan_type: PlanType;
  documents: {
    current: number;
    limit: number;
    percentage: number;
  };
  messages: {
    current: number;
    limit: number;
    percentage: number;
    reset_date: Date | null; // Only for premium
  };
  subscription_status: SubscriptionStatus;
  days_until_trial_expiry: number | null;
}
```

**Relationships:**
- One-to-One: Tenant (usage tracked per tenant)

---

### Entity Relationship Diagram

```mermaid
erDiagram
    Tenant ||--o{ User : "has users"
    Tenant ||--o{ Document : "owns documents"
    Tenant ||--o{ ChatSession : "has sessions"
    Tenant ||--|| TenantLimits : "configured with"
    Tenant ||--|| TenantUsage : "tracks usage"

    User ||--o{ ChatSession : "creates sessions"

    Document ||--o{ DocumentChunk : "split into chunks"

    ChatSession ||--o{ ChatMessage : "contains messages"

    Tenant {
        uuid id PK
        string company_name
        timestamp created_at
        timestamp updated_at
    }

    User {
        uuid id PK
        uuid tenant_id FK
        string email UK
        string password_hash
        string name
        enum subscription_status
        timestamp subscription_expires_at
        enum language_preference
        timestamp created_at
        timestamp updated_at
    }

    Document {
        uuid id PK
        uuid tenant_id FK
        string filename
        enum file_type
        string file_path
        int file_size_bytes
        enum processing_status
        string error_message
        jsonb metadata
        timestamp upload_date
        timestamp updated_at
    }

    DocumentChunk {
        uuid id PK
        uuid document_id FK
        uuid tenant_id FK
        int chunk_index
        text content
        vector_3072 embedding
        jsonb metadata
        timestamp created_at
    }

    ChatSession {
        uuid id PK
        uuid tenant_id FK
        uuid user_id FK
        string title
        timestamp created_at
        timestamp updated_at
    }

    ChatMessage {
        uuid id PK
        uuid session_id FK
        enum role
        text content
        jsonb citations
        timestamp created_at
    }

    TenantLimits {
        uuid id PK
        uuid tenant_id FK
        enum plan_type
        int max_documents
        int max_messages_per_month
        int trial_duration_days
        timestamp created_at
        timestamp updated_at
    }

    TenantUsage {
        uuid id PK
        uuid tenant_id FK
        int documents_count
        int messages_this_month
        int messages_total
        timestamp usage_reset_date
        timestamp last_reset_at
        timestamp updated_at
    }
```

---

## API Specification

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

### Authentication Endpoints

#### POST /auth/register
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

#### POST /auth/login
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

### Document Management Endpoints

#### POST /documents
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

#### GET /documents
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

#### DELETE /documents/:id
Delete document and associated chunks.

**Response (204 No Content)**

---

### Chat Endpoints

#### POST /chat/sessions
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

#### GET /chat/sessions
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

#### POST /chat/sessions/:id/messages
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

#### GET /chat/sessions/:id/messages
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

### Usage Endpoints

#### GET /usage/dashboard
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

### Python AI Worker Internal API

**Base URL:** `http://ai-worker:8000` (internal only)

#### POST /ai/process-document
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

#### POST /ai/rag-query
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

## Components

Major logical components across the fullstack architecture, organized by deployment boundaries and responsibilities.

### Frontend Web Application (Next.js)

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
- **Dashboard** (`/dashboard`) - SSR with usage metrics
- **Document Manager** (`/documents`) - Upload UI, document list with processing status
- **Chat Interface** (`/chat/:sessionId`) - Streaming chat with citations display
- **Settings** (`/settings`) - User profile and preferences

---

### NestJS API Gateway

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

**Technology Stack:**
- NestJS 10, TypeScript 5.3+, Prisma 5.x
- Passport.js (JWT authentication)
- Winston (structured logging)

**Key Modules (NestJS Architecture):**
- **AuthModule** - Registration, login, JWT generation
- **UsersModule** - User profile management
- **DocumentsModule** - Document upload, metadata CRUD, orchestrates AI processing
- **ChatModule** - Session/message management, proxies RAG queries to AI Worker
- **UsageModule** - Limit enforcement, usage tracking, dashboard queries
- **TenantModule** - Tenant management (future: multi-user per tenant)

**Cross-Cutting Concerns:**
- **TenantGuard** - Middleware extracting `tenant_id` from JWT, injecting into request context
- **UsageLimitGuard** - Pre-request validation of document/message limits
- **GlobalExceptionFilter** - Standardized error response formatting
- **LoggingInterceptor** - Request/response logging with request IDs

---

### Python AI Worker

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
1. Receive user query and tenant_id
2. Generate query embedding
3. Execute pgvector cosine similarity search (top 5 chunks, filtered by tenant_id)
4. Construct prompt: system instruction + retrieved context + chat history + user query
5. Stream GPT-5 completion back to NestJS
6. Include citations (document sources) in response

---

### PostgreSQL Database (with pgvector)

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
- 8 core tables (see Data Models section)
- Strict tenant isolation via `tenant_id` foreign key on all tenant-scoped tables
- Vector index on `document_chunks.embedding` column
- Composite indexes for performance (e.g., `(tenant_id, document_id)`)

---

### External Service Integrations

#### OpenAI API

**Responsibility:** LLM completions and embedding generation.

**Key Operations:**
- `text-embedding-3-large` - Generate 3072-dim embeddings for documents and queries
- `GPT-5` - Strategic reasoning and response generation with streaming

**Integration Point:** Python AI Worker

**Rate Limits & Handling:**
- MVP: No specific rate limiting (OpenAI default tier limits apply)
- Error handling: Exponential backoff retry (3 attempts) for transient failures

---

#### AWS SES (Simple Email Service)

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

### Component Interaction Diagram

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
    end

    WEB -->|REST API<br/>JWT Auth| API
    API -->|SQL Queries<br/>Prisma ORM| DB
    API -->|HTTP POST<br/>/ai/process-document| AI
    API -->|HTTP POST<br/>/ai/rag-query| AI
    API -->|Send Email| SES
    AI -->|Read Files| FS
    AI -->|Vector Search<br/>SQLAlchemy| DB
    AI -->|Generate Embeddings| OPENAI
    AI -->|RAG Completion| OPENAI

    style WEB fill:#4f46e5
    style API fill:#10b981
    style AI fill:#f59e0b
    style DB fill:#ec4899
```

---

## Core Workflows

Critical user journeys illustrated with sequence diagrams showing component interactions.

### User Registration Workflow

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

### Document Upload and Processing Workflow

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

### RAG Chat Query Workflow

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

### Usage Limit Enforcement Workflow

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

### Monthly Usage Reset Workflow (Premium Plans)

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

## Database Schema

PostgreSQL 15+ schema definition with pgvector extension for RAG functionality.

### Schema SQL (Prisma Migration Target)

```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Tenants table (root of multi-tenant hierarchy)
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    subscription_status VARCHAR(20) NOT NULL DEFAULT 'trial',
    subscription_expires_at TIMESTAMP WITH TIME ZONE,
    language_preference VARCHAR(2) NOT NULL DEFAULT 'es',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_tenant_id ON users(tenant_id);
CREATE INDEX idx_users_email ON users(email);

-- Tenant limits table
CREATE TABLE tenant_limits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID UNIQUE NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    plan_type VARCHAR(20) NOT NULL DEFAULT 'trial',
    max_documents INTEGER NOT NULL DEFAULT 15,
    max_messages_per_month INTEGER NOT NULL DEFAULT 50,
    trial_duration_days INTEGER NOT NULL DEFAULT 7,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Documents table
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    file_type VARCHAR(10) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size_bytes INTEGER NOT NULL,
    processing_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    error_message TEXT,
    metadata JSONB DEFAULT '{}',
    upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_documents_tenant_id ON documents(tenant_id);

-- Document chunks table (with vector embeddings)
CREATE TABLE document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    chunk_index INTEGER NOT NULL,
    content TEXT NOT NULL,
    embedding vector(3072),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_chunks_tenant_document ON document_chunks(tenant_id, document_id);

-- Vector similarity search index (CRITICAL for RAG performance)
CREATE INDEX idx_chunks_embedding ON document_chunks
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Chat sessions table
CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_sessions_tenant_user ON chat_sessions(tenant_id, user_id);

-- Chat messages table
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    role VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    citations JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_messages_session_created ON chat_messages(session_id, created_at);
```

---

### Prisma Schema Definition

Complete Prisma schema with driver adapters and pgvector support:

```prisma
// prisma/schema.prisma

generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["driverAdapters"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Multi-tenant root
model Tenant {
  id           String   @id @default(uuid())
  companyName  String   @map("company_name") @db.VarChar(255)
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  users        User[]
  documents    Document[]
  chatSessions ChatSession[]
  tenantLimits TenantLimits?
  tenantUsage  TenantUsage?

  @@map("tenants")
}

model User {
  id                     String    @id @default(uuid())
  tenantId               String    @map("tenant_id")
  email                  String    @unique @db.VarChar(255)
  passwordHash           String    @map("password_hash") @db.VarChar(255)
  name                   String    @db.VarChar(255)
  subscriptionStatus     String    @default("trial") @map("subscription_status") @db.VarChar(20)
  subscriptionExpiresAt  DateTime? @map("subscription_expires_at") @db.Timestamptz(6)
  languagePreference     String    @default("es") @map("language_preference") @db.VarChar(2)
  createdAt              DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt              DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  tenant       Tenant        @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  chatSessions ChatSession[]

  @@index([tenantId])
  @@index([email])
  @@map("users")
}

model TenantLimits {
  id                  String   @id @default(uuid())
  tenantId            String   @unique @map("tenant_id")
  planType            String   @default("trial") @map("plan_type") @db.VarChar(20)
  maxDocuments        Int      @default(15) @map("max_documents")
  maxMessagesPerMonth Int      @default(50) @map("max_messages_per_month")
  trialDurationDays   Int      @default(7) @map("trial_duration_days")
  createdAt           DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt           DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@map("tenant_limits")
}

model TenantUsage {
  id                      String   @id @default(uuid())
  tenantId                String   @unique @map("tenant_id")
  documentsUploaded       Int      @default(0) @map("documents_uploaded")
  messagesThisMonth       Int      @default(0) @map("messages_this_month")
  lastMessageAt           DateTime? @map("last_message_at") @db.Timestamptz(6)
  lastMonthlyReset        DateTime @default(now()) @map("last_monthly_reset") @db.Timestamptz(6)
  createdAt               DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt               DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  tenant Tenant @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@map("tenant_usage")
}

model Document {
  id               String   @id @default(uuid())
  tenantId         String   @map("tenant_id")
  filename         String   @db.VarChar(255)
  fileType         String   @map("file_type") @db.VarChar(10)
  filePath         String   @map("file_path") @db.VarChar(500)
  fileSizeBytes    Int      @map("file_size_bytes")
  processingStatus String   @default("pending") @map("processing_status") @db.VarChar(20)
  errorMessage     String?  @map("error_message") @db.Text
  metadata         Json     @default("{}")
  uploadDate       DateTime @default(now()) @map("upload_date") @db.Timestamptz(6)
  updatedAt        DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  tenant Tenant          @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  chunks DocumentChunk[]

  @@index([tenantId])
  @@map("documents")
}

model DocumentChunk {
  id         String   @id @default(uuid())
  documentId String   @map("document_id")
  tenantId   String   @map("tenant_id")
  chunkIndex Int      @map("chunk_index")
  content    String   @db.Text
  // Note: Prisma doesn't natively support pgvector, handle via raw queries or extensions
  // embedding vector(3072)
  metadata   Json     @default("{}")
  createdAt  DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  // Relations
  document Document @relation(fields: [documentId], references: [id], onDelete: Cascade)
  tenant   Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)

  @@index([tenantId, documentId])
  @@map("document_chunks")
}

// Note: For pgvector embeddings, add via migration:
// ALTER TABLE document_chunks ADD COLUMN embedding vector(3072);
// CREATE INDEX idx_chunks_embedding ON document_chunks USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

model ChatSession {
  id        String   @id @default(uuid())
  tenantId  String   @map("tenant_id")
  userId    String   @map("user_id")
  title     String   @db.VarChar(255)
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt DateTime @updatedAt @map("updated_at") @db.Timestamptz(6)

  // Relations
  tenant   Tenant        @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  user     User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  messages ChatMessage[]

  @@index([tenantId, userId])
  @@map("chat_sessions")
}

model ChatMessage {
  id        String   @id @default(uuid())
  sessionId String   @map("session_id")
  role      String   @db.VarChar(20)
  content   String   @db.Text
  citations Json?
  createdAt DateTime @default(now()) @map("created_at") @db.Timestamptz(6)

  // Relations
  session ChatSession @relation(fields: [sessionId], references: [id], onDelete: Cascade)

  @@index([sessionId, createdAt])
  @@map("chat_messages")
}
```

**Important Notes:**
- **pgvector embeddings**: Prisma doesn't natively support the `vector` type. Add the `embedding` column via raw SQL migration after initial schema creation.
- **Driver Adapters**: Enable `previewFeatures = ["driverAdapters"]` for advanced PostgreSQL features and connection pooling.
- **After schema changes**: Always run `npx prisma generate` and `npx prisma migrate dev`.

---

### Key Database Operations

#### Vector Similarity Search (Python AI Worker)

```python
from sqlalchemy import select
from pgvector.sqlalchemy import Vector

# Generate query embedding
query_embedding = openai_client.embeddings.create(
    model="text-embedding-3-large",
    input=user_query
).data[0].embedding

# Vector similarity search with tenant isolation
stmt = (
    select(
        DocumentChunk.id,
        DocumentChunk.content,
        DocumentChunk.metadata,
        DocumentChunk.document_id,
        DocumentChunk.embedding.cosine_distance(query_embedding).label('distance')
    )
    .where(DocumentChunk.tenant_id == tenant_id)
    .order_by('distance')
    .limit(5)
)

results = session.execute(stmt).all()
```

---

## Frontend Architecture

Next.js 15+ App Router architecture with shadcn/ui and AI SDK Elements.

### Component Organization

```
apps/web/src/
├── app/                          # Next.js App Router
│   ├── (marketing)/              # 🆕 Landing pages route group (SEO optimized)
│   │   ├── layout.tsx            # Marketing layout (minimal, SEO-focused)
│   │   ├── page.tsx              # Home / (force-static, metadata completo)
│   │   ├── pricing/
│   │   │   └── page.tsx          # Pricing page (force-static)
│   │   ├── about/
│   │   │   └── page.tsx          # About page (force-static)
│   │   └── contact/
│   │       └── page.tsx          # Contact form (force-static)
│   ├── (auth)/                   # Auth route group
│   │   ├── login/
│   │   │   └── page.tsx          # Login page
│   │   └── register/
│   │       └── page.tsx          # Registration page
│   ├── (dashboard)/              # Protected routes group (dynamic)
│   │   ├── layout.tsx            # Dashboard layout with sidebar
│   │   ├── dashboard/
│   │   │   └── page.tsx          # Usage dashboard (SSR)
│   │   ├── documents/
│   │   │   ├── page.tsx          # Document list
│   │   │   └── upload/
│   │   │       └── page.tsx      # Upload form
│   │   ├── chat/
│   │   │   ├── page.tsx          # Chat session list
│   │   │   └── [sessionId]/
│   │   │       └── page.tsx      # Chat interface (streaming)
│   │   └── settings/
│   │       └── page.tsx          # User settings
│   ├── api/                      # API routes
│   │   └── chat/
│   │       └── [sessionId]/
│   │           └── route.ts      # Streaming chat API route
│   ├── sitemap.ts                # 🆕 Dynamic sitemap generation
│   ├── robots.ts                 # 🆕 Robots.txt configuration
│   ├── layout.tsx                # Root layout
│   └── globals.css               # Tailwind imports
├── components/                   # React components
│   ├── ui/                       # shadcn/ui components
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── dialog.tsx
│   │   └── ...
│   ├── marketing/                # 🆕 Landing page components
│   │   ├── Hero.tsx              # Hero section with CTA
│   │   ├── Features.tsx          # Features grid
│   │   ├── Pricing.tsx           # Pricing cards
│   │   ├── Testimonials.tsx      # Social proof
│   │   ├── FAQ.tsx               # FAQ accordion
│   │   └── CTA.tsx               # Call-to-action
│   ├── chat/                     # Chat components
│   │   ├── ChatInterface.tsx
│   │   ├── MessageList.tsx
│   │   ├── MessageInput.tsx
│   │   └── CitationBadge.tsx
│   ├── documents/
│   │   ├── DocumentList.tsx
│   │   ├── DocumentUpload.tsx
│   │   └── ProcessingStatus.tsx
│   ├── layout/
│   │   ├── MarketingNavbar.tsx  # 🆕 Landing navbar
│   │   ├── DashboardNavbar.tsx  # Dashboard navbar
│   │   ├── Sidebar.tsx
│   │   └── Footer.tsx
│   └── dashboard/
│       ├── UsageCard.tsx
│       └── LimitWarning.tsx
├── lib/
│   ├── api/
│   ├── stores/
│   ├── hooks/
│   └── utils/
├── public/                       # 🆕 Static assets (SEO)
│   ├── og-image.png              # Open Graph (1200x630)
│   ├── logo.svg
│   ├── favicon.ico
│   └── fonts/
│       └── inter-var.woff2
├── middleware.ts
└── types/
```

**Route Groups:**
- `(marketing)`: Landing pages, **force-static**, SEO optimizado
- `(auth)`: Login/Register
- `(dashboard)`: App protegida, **dynamic**

---

### SEO Optimization

#### Landing Page Metadata

```typescript
// app/(marketing)/page.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Asistente Ejecutivo de IA para PYMEs | Análisis de Documentos',
  description: 'Analiza documentos empresariales con IA. Respuestas estratégicas en segundos. Prueba gratis 7 días.',
  keywords: ['asistente IA', 'análisis documentos', 'RAG', 'PYMEs'],

  openGraph: {
    type: 'website',
    locale: 'es_ES',
    url: 'https://asistente-ejecutivo.com',
    title: 'Asistente Ejecutivo de IA',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },

  twitter: {
    card: 'summary_large_image',
    images: ['/og-image.png'],
  },

  alternates: {
    canonical: 'https://asistente-ejecutivo.com',
    languages: {
      'es-ES': 'https://asistente-ejecutivo.com',
      'en-US': 'https://asistente-ejecutivo.com/en',
    },
  },

  robots: { index: true, follow: true },
};

export const dynamic = 'force-static'; // ⚡ CRITICAL
export const revalidate = 3600;

export default function HomePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Asistente Ejecutivo de IA',
    applicationCategory: 'BusinessApplication',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <Features />
      <Pricing />
    </>
  );
}
```

#### Sitemap & Robots

```typescript
// app/sitemap.ts
export default function sitemap() {
  return [
    {
      url: 'https://asistente-ejecutivo.com',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: 'https://asistente-ejecutivo.com/pricing',
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];
}

// app/robots.ts
export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard/', '/api/'],
    },
    sitemap: 'https://asistente-ejecutivo.com/sitemap.xml',
  };
}
```

#### Performance Config

```typescript
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    typedRoutes: true, // Type-safe navigation
    ppr: true, // Partial Prerendering
  },
}

export default nextConfig
```

**SEO Targets:**
- Lighthouse SEO: 100
- FCP: < 0.8s
- LCP: < 2.5s
- CLS: < 0.1

---

---
├── middleware.ts
└── types/
```

**Route Groups:**
- `(marketing)`: Landing pages, **force-static**, SEO optimizado
- `(auth)`: Login/Register
- `(dashboard)`: App protegida, **dynamic**

---

### SEO Optimization

#### Landing Page Metadata

```typescript
// app/(marketing)/page.tsx
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Asistente Ejecutivo de IA para PYMEs | Análisis de Documentos',
  description: 'Analiza documentos empresariales con IA. Respuestas estratégicas en segundos. Prueba gratis 7 días.',
  keywords: ['asistente IA', 'análisis documentos', 'RAG', 'PYMEs'],

  openGraph: {
    type: 'website',
    locale: 'es_ES',
    url: 'https://asistente-ejecutivo.com',
    title: 'Asistente Ejecutivo de IA',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },

  twitter: {
    card: 'summary_large_image',
    images: ['/og-image.png'],
  },

  alternates: {
    canonical: 'https://asistente-ejecutivo.com',
    languages: {
      'es-ES': 'https://asistente-ejecutivo.com',
      'en-US': 'https://asistente-ejecutivo.com/en',
    },
  },

  robots: { index: true, follow: true },
};

export const dynamic = 'force-static'; // ⚡ CRITICAL
export const revalidate = 3600;

export default function HomePage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Asistente Ejecutivo de IA',
    applicationCategory: 'BusinessApplication',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Hero />
      <Features />
      <Pricing />
    </>
  );
}
```

#### Sitemap & Robots

```typescript
// app/sitemap.ts
export default function sitemap() {
  return [
    {
      url: 'https://asistente-ejecutivo.com',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: 'https://asistente-ejecutivo.com/pricing',
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];
}

// app/robots.ts
export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard/', '/api/'],
    },
    sitemap: 'https://asistente-ejecutivo.com/sitemap.xml',
  };
}
```

#### Performance Config

```typescript
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    typedRoutes: true, // Type-safe navigation
    ppr: true, // Partial Prerendering
  },
}

export default nextConfig
```

**SEO Targets:**
- Lighthouse SEO: 100
- FCP: < 0.8s
- LCP: < 2.5s
- CLS: < 0.1

---

---

### State Management Architecture

#### Zustand Store for Chat State

```typescript
// lib/stores/chatStore.ts
import { create } from 'zustand';
import type { ChatSession, ChatMessage } from '@/types/models';

interface ChatState {
  sessions: ChatSession[];
  currentSessionId: string | null;
  messages: ChatMessage[];
  isStreaming: boolean;

  setSessions: (sessions: ChatSession[]) => void;
  setCurrentSession: (sessionId: string) => void;
  addMessage: (message: ChatMessage) => void;
  updateStreamingMessage: (delta: string) => void;
  setStreaming: (isStreaming: boolean) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  sessions: [],
  currentSessionId: null,
  messages: [],
  isStreaming: false,

  setSessions: (sessions) => set({ sessions }),
  setCurrentSession: (sessionId) => set({ currentSessionId: sessionId }),
  addMessage: (message) => set((state) => ({
    messages: [...state.messages, message]
  })),
  updateStreamingMessage: (delta) => set((state) => {
    const lastMessage = state.messages[state.messages.length - 1];
    if (lastMessage?.role === 'assistant') {
      return {
        messages: [
          ...state.messages.slice(0, -1),
          { ...lastMessage, content: lastMessage.content + delta }
        ]
      };
    }
    return state;
  }),
  setStreaming: (isStreaming) => set({ isStreaming }),
}));
```

---

### Routing Architecture

#### Protected Route Middleware

```typescript
// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('auth_token')?.value;
  const isAuthPage = request.nextUrl.pathname.startsWith('/login') ||
                     request.nextUrl.pathname.startsWith('/register');
  const isProtectedPage = request.nextUrl.pathname.startsWith('/dashboard') ||
                          request.nextUrl.pathname.startsWith('/documents') ||
                          request.nextUrl.pathname.startsWith('/chat');

  // Redirect to login if accessing protected page without token
  if (isProtectedPage && !token) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Redirect to dashboard if accessing auth page with valid token
  if (isAuthPage && token) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
```

---

### Frontend Services Layer

#### API Client Setup (with TanStack Query)

```typescript
// lib/api/api-client.ts
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/v1';

export async function apiClient<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const token = localStorage.getItem('auth_token');

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'API request failed');
  }

  return response.json();
}

// TanStack Query setup
// lib/api/documents.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export function useDocuments() {
  return useQuery({
    queryKey: ['documents'],
    queryFn: () => apiClient<{ documents: Document[] }>('/documents'),
  });
}

export function useUploadDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch(`${API_BASE_URL}/documents`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: formData,
      });

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    },
  });
}
```

---

### Chat Interface with AI SDK

```typescript
// components/chat/ChatInterface.tsx
'use client';

import { useChat } from 'ai/react';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';

export function ChatInterface({ sessionId }: { sessionId: string }) {
  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: `/api/chat/${sessionId}`,
    initialMessages: [], // Load from API
  });

  return (
    <div className="flex flex-col h-full">
      <MessageList messages={messages} isLoading={isLoading} />
      <MessageInput
        value={input}
        onChange={handleInputChange}
        onSubmit={handleSubmit}
        disabled={isLoading}
      />
    </div>
  );
}
```

---

## Backend Architecture

NestJS 10 modular architecture with Prisma ORM and microservice integration.

### Service Architecture (NestJS Modules)

```
apps/api/src/
├── main.ts                       # Application bootstrap
├── app.module.ts                 # Root module
├── common/                       # Shared utilities
│   ├── decorators/
│   │   ├── current-tenant.decorator.ts
│   │   └── current-user.decorator.ts
│   ├── filters/
│   │   └── http-exception.filter.ts
│   ├── guards/
│   │   ├── jwt-auth.guard.ts
│   │   ├── tenant.guard.ts
│   │   └── usage-limit.guard.ts
│   ├── interceptors/
│   │   ├── logging.interceptor.ts
│   │   └── transform.interceptor.ts
│   └── middleware/
│       └── tenant-context.middleware.ts
├── modules/
│   ├── auth/
│   │   ├── auth.module.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── strategies/
│   │   │   └── jwt.strategy.ts
│   │   └── dto/
│   │       ├── register.dto.ts
│   │       └── login.dto.ts
│   ├── users/
│   │   ├── users.module.ts
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   └── dto/
│   │       └── update-user.dto.ts
│   ├── documents/
│   │   ├── documents.module.ts
│   │   ├── documents.controller.ts
│   │   ├── documents.service.ts
│   │   ├── ai-worker.client.ts   # HTTP client to Python AI Worker
│   │   └── dto/
│   │       └── upload-document.dto.ts
│   ├── chat/
│   │   ├── chat.module.ts
│   │   ├── chat.controller.ts
│   │   ├── chat.service.ts
│   │   ├── sse.service.ts        # Server-Sent Events streaming
│   │   └── dto/
│   │       ├── create-session.dto.ts
│   │       └── send-message.dto.ts
│   ├── usage/
│   │   ├── usage.module.ts
│   │   ├── usage.controller.ts
│   │   └── usage.service.ts
│   └── tenant/
│       ├── tenant.module.ts
│       └── tenant.service.ts
├── config/
│   ├── database.config.ts
│   └── jwt.config.ts
└── prisma/
    ├── prisma.service.ts
    └── schema.prisma
```

---

### NestJS Module Example (Documents Module)

```typescript
// modules/documents/documents.module.ts
import { Module } from '@nestjs/common';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';
import { AIWorkerClient } from './ai-worker.client';
import { PrismaService } from '../../prisma/prisma.service';
import { UsageModule } from '../usage/usage.module';

@Module({
  imports: [UsageModule],
  controllers: [DocumentsController],
  providers: [DocumentsService, AIWorkerClient, PrismaService],
  exports: [DocumentsService],
})
export class DocumentsModule {}

// modules/documents/documents.controller.ts
import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { UsageLimitGuard } from '../../common/guards/usage-limit.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { DocumentsService } from './documents.service';

@Controller('documents')
@UseGuards(JwtAuthGuard)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post()
  @UseGuards(UsageLimitGuard)
  @UseInterceptors(FileInterceptor('file'))
  async uploadDocument(
    @UploadedFile() file: Express.Multer.File,
    @CurrentTenant() tenantId: string,
  ) {
    return this.documentsService.uploadDocument(file, tenantId);
  }

  @Get()
  async getDocuments(@CurrentTenant() tenantId: string) {
    return this.documentsService.findAllByTenant(tenantId);
  }

  @Delete(':id')
  async deleteDocument(
    @Param('id') id: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.documentsService.deleteDocument(id, tenantId);
  }
}
```

---

### Authentication Implementation

#### JWT Strategy

```typescript
// modules/auth/strategies/jwt.strategy.ts
import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET,
    });
  }

  async validate(payload: any) {
    return {
      userId: payload.sub,
      tenantId: payload.tenant_id,
      email: payload.email,
    };
  }
}
```

#### Tenant Isolation Guard

```typescript
// common/guards/tenant.guard.ts
import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Extract tenant_id from JWT and inject into request
    if (user?.tenantId) {
      request.tenantId = user.tenantId;
      return true;
    }

    return false;
  }
}
```

---

### AI Worker Integration

```typescript
// modules/documents/ai-worker.client.ts
import { Injectable, HttpService } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AIWorkerClient {
  private readonly baseUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.baseUrl = this.configService.get('AI_WORKER_URL') || 'http://ai-worker:8000';
  }

  async processDocument(documentId: string, tenantId: string, filePath: string, fileType: string) {
    const response = await this.httpService.post(`${this.baseUrl}/ai/process-document`, {
      document_id: documentId,
      tenant_id: tenantId,
      file_path: filePath,
      file_type: fileType,
    }).toPromise();

    return response.data;
  }

  async queryRAG(query: string, tenantId: string, sessionHistory: any[], stream = true) {
    // Return readable stream for SSE
    const response = await fetch(`${this.baseUrl}/ai/rag-query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        tenant_id: tenantId,
        session_history: sessionHistory,
        stream,
      }),
    });

    return response.body; // Return ReadableStream
  }
}
```

---

## Unified Project Structure

Monorepo structure using npm workspaces for the fullstack application.

```
saas-ai-executive/
├── .github/                          # CI/CD workflows
│   └── workflows/
│       ├── ci.yml                    # Run tests on PR
│       ├── deploy-web.yml            # Deploy Next.js to Vercel
│       └── deploy-backend.yml        # Deploy NestJS + Python to AWS
├── apps/
│   ├── web/                          # Next.js 15+ frontend
│   │   ├── src/
│   │   │   ├── app/                  # App Router pages
│   │   │   ├── components/           # React components
│   │   │   ├── lib/                  # Utils, API clients, stores
│   │   │   └── types/                # TypeScript types
│   │   ├── public/                   # Static assets
│   │   ├── .env.local.example
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   ├── api/                          # NestJS backend
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── modules/              # Feature modules
│   │   │   ├── common/               # Guards, interceptors, filters
│   │   │   ├── config/               # Configuration
│   │   │   └── prisma/               # Prisma service
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   ├── test/                     # E2E tests
│   │   ├── uploads/                  # Local file storage (MVP)
│   │   ├── .env.example
│   │   ├── nest-cli.json
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── ai-worker/                    # Python AI service
│       ├── app/
│       │   ├── main.py               # FastAPI app
│       │   ├── routers/              # API routes
│       │   ├── services/             # Business logic
│       │   │   ├── document_processor.py
│       │   │   ├── vector_store.py
│       │   │   ├── rag_pipeline.py
│       │   │   └── embedding_service.py
│       │   ├── models.py             # SQLAlchemy models
│       │   └── config.py
│       ├── tests/                    # pytest tests
│       ├── requirements.txt
│       ├── Dockerfile
│       └── .env.example
├── packages/                         # Shared packages
│   ├── shared/                       # Shared TypeScript code
│   │   ├── src/
│   │   │   ├── types/                # Shared types
│   │   │   │   ├── user.ts
│   │   │   │   ├── document.ts
│   │   │   │   ├── chat.ts
│   │   │   │   └── index.ts
│   │   │   ├── constants/            # Shared constants
│   │   │   │   ├── plans.ts
│   │   │   │   ├── limits.ts
│   │   │   │   └── index.ts
│   │   │   └── utils/                # Shared utilities
│   │   │       ├── validators.ts
│   │   │       └── formatters.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── config/                       # Shared configs
│       ├── eslint/
│       │   └── .eslintrc.js
│       ├── typescript/
│       │   └── tsconfig.base.json
│       └── jest/
│           └── jest.config.js
├── infrastructure/                   # IaC (Phase 2)
│   ├── aws/
│   │   ├── ecs.tf                    # ECS cluster, services
│   │   ├── rds.tf                    # PostgreSQL database
│   │   ├── s3.tf                     # S3 buckets
│   │   └── ses.tf                    # Email service
│   └── terraform.tfvars.example
├── docs/                             # Documentation
│   ├── prd.md                        # Product Requirements
│   ├── architecture.md               # This document
│   ├── brief.md                      # Project brief
│   └── api/                          # API documentation
│       └── openapi.yaml
├── scripts/                          # Utility scripts
│   ├── setup.sh                      # Local setup script
│   ├── seed-db.ts                    # Database seeding
│   └── migrate.sh                    # Run migrations
├── .env.example                      # Root env template
├── .gitignore
├── package.json                      # Root package.json (workspaces)
├── package-lock.json
├── tsconfig.json                     # Root TypeScript config
└── README.md
```

---

## Development Workflow

### Local Development Setup

#### Prerequisites

```bash
# Install Node.js 20+
node --version  # v20.x.x

# Install Python 3.11+
python --version  # 3.11.x

# Install PostgreSQL 15+ with pgvector
psql --version  # 15.x

# Install Docker (optional, for containerized services)
docker --version
```

#### Initial Setup

```bash
# 1. Clone repository
git clone https://github.com/your-org/saas-ai-executive.git
cd saas-ai-executive

# 2. Install all dependencies (monorepo)
npm install

# 3. Setup environment variables
cp .env.example .env
cp apps/web/.env.local.example apps/web/.env.local
cp apps/api/.env.example apps/api/.env
cp apps/ai-worker/.env.example apps/ai-worker/.env

# Edit .env files with your credentials:
# - DATABASE_URL (PostgreSQL connection string)
# - JWT_SECRET (generate with: openssl rand -hex 32)
# - OPENAI_API_KEY
# - AWS_SES credentials (if testing emails)

# 4. Setup PostgreSQL database
createdb saas_ai_executive
psql saas_ai_executive -c "CREATE EXTENSION vector;"

# 5. Run database migrations
cd apps/api
npx prisma migrate dev --name init
npx prisma generate

# 6. Setup Python virtual environment
cd ../ai-worker
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# 7. Seed database with test data (optional)
cd ../..
npm run db:seed
```

---

### Development Commands

#### Start All Services (Recommended)

```bash
# From root directory - starts all services concurrently
npm run dev

# Starts:
# - Next.js web app on http://localhost:3000
# - NestJS API on http://localhost:3001
# - Python AI Worker on http://localhost:8000
```

#### Start Individual Services

```bash
# Frontend only
npm run dev:web
# or
cd apps/web && npm run dev

# Backend API only
npm run dev:api
# or
cd apps/api && npm run start:dev

# AI Worker only
npm run dev:ai
# or
cd apps/ai-worker && source venv/bin/activate && uvicorn app.main:app --reload
```

#### Testing Commands

```bash
# Run all tests
npm run test

# Frontend tests (Jest + React Testing Library)
npm run test:web

# Backend tests (Jest + Supertest)
npm run test:api

# AI Worker tests (pytest)
npm run test:ai
# or
cd apps/ai-worker && pytest

# E2E tests (manual for MVP, Playwright in Phase 2)
# npm run test:e2e
```

#### Database Commands

```bash
# Create new migration
cd apps/api
npx prisma migrate dev --name <migration_name>

# Apply migrations
npx prisma migrate deploy

# Reset database (development only!)
npx prisma migrate reset

# Open Prisma Studio (database GUI)
npx prisma studio
```

#### Linting and Formatting

```bash
# Lint all code
npm run lint

# Fix linting issues
npm run lint:fix

# Format with Prettier
npm run format
```

---

### Environment Configuration

#### Frontend Environment Variables (.env.local)

```bash
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3001/v1

# Feature Flags (Phase 2)
# NEXT_PUBLIC_ENABLE_ANALYTICS=false
```

#### Backend Environment Variables (.env)

```bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/saas_ai_executive?schema=public"

# JWT Authentication
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRATION=7d

# Python AI Worker
AI_WORKER_URL=http://localhost:8000

# AWS SES (Email)
AWS_REGION=eu-west-1
AWS_SES_ACCESS_KEY=your-access-key
AWS_SES_SECRET_KEY=your-secret-key
AWS_SES_SENDER_EMAIL=noreply@asistente-ejecutivo.com

# OpenAI (for direct calls if needed)
OPENAI_API_KEY=sk-...

# File Upload
MAX_FILE_SIZE_MB=10
UPLOAD_DIR=./uploads
```

#### AI Worker Environment Variables (.env)

```bash
# Database (same as backend)
DATABASE_URL="postgresql://user:password@localhost:5432/saas_ai_executive?schema=public"

# OpenAI
OPENAI_API_KEY=sk-...

# LangChain Configuration
LANGCHAIN_CHUNK_SIZE=1000
LANGCHAIN_CHUNK_OVERLAP=200
LANGCHAIN_EMBEDDING_MODEL=text-embedding-3-large
LANGCHAIN_LLM_MODEL=gpt-4
```

---

## Deployment Architecture

### Deployment Strategy

#### Frontend Deployment (Vercel)

- **Platform:** Vercel
- **Build Command:** `cd apps/web && npm run build`
- **Output Directory:** `apps/web/.next`
- **Environment:** Serverless Edge Functions
- **CDN:** Vercel Edge Network (global)
- **Regions:** Auto (closest to user)

**Vercel Configuration (vercel.json):**

```json
{
  "buildCommand": "cd apps/web && npm run build",
  "outputDirectory": "apps/web/.next",
  "framework": "nextjs",
  "installCommand": "npm install",
  "env": {
    "NEXT_PUBLIC_API_URL": "@api-url"
  }
}
```

**Deployment Process:**
1. Push to `main` branch triggers automatic deployment
2. Vercel builds Next.js app
3. Static assets deployed to Edge CDN
4. Serverless functions deployed to Edge Network
5. Preview deployments for PR branches

---

#### Backend Deployment (AWS ECS Fargate)

**NestJS API:**
- **Platform:** AWS ECS Fargate
- **Build:** Docker container
- **Deployment Method:** Blue/Green via GitHub Actions
- **Load Balancer:** Application Load Balancer (ALB)
- **Auto-Scaling:** CPU-based (target: 70%)

**Python AI Worker:**
- **Platform:** AWS ECS Fargate
- **Build:** Docker container
- **Internal Service:** Not exposed to internet, ALB internal only
- **Auto-Scaling:** Request count-based

**Database:**
- **Platform:** AWS RDS PostgreSQL 15
- **Instance Type:** db.t4g.medium (MVP), scale to db.r6g for production
- **Multi-AZ:** No (MVP), Yes (Production)
- **Backups:** Daily automated snapshots (7-day retention)

**File Storage:**
- **MVP:** Local filesystem in ECS task (`/uploads` volume)
- **Phase 2:** Migrate to S3 with EFS for shared volume

---

### CI/CD Pipeline

#### GitHub Actions Workflow (Deploy Backend)

```yaml
# .github/workflows/deploy-backend.yml
name: Deploy Backend to AWS ECS

on:
  push:
    branches: [main]
    paths:
      - 'apps/api/**'
      - 'apps/ai-worker/**'
      - 'packages/shared/**'

jobs:
  deploy-api:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: eu-west-1

      - name: Login to Amazon ECR
        id: login-ecr
        uses: aws-actions/amazon-ecr-login@v2

      - name: Build, tag, and push NestJS API image
        env:
          ECR_REGISTRY: ${{ steps.login-ecr.outputs.registry }}
          ECR_REPOSITORY: saas-ai-api
          IMAGE_TAG: ${{ github.sha }}
        run: |
          docker build -f apps/api/Dockerfile -t $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG .
          docker push $ECR_REGISTRY/$ECR_REPOSITORY:$IMAGE_TAG

      - name: Deploy to ECS
        run: |
          aws ecs update-service \
            --cluster saas-ai-cluster \
            --service api-service \
            --force-new-deployment

  deploy-ai-worker:
    runs-on: ubuntu-latest
    steps:
      # Similar steps for Python AI Worker
      - uses: actions/checkout@v4
      - name: Build and deploy AI worker
        # ... (similar to above)
```

---

### Deployment Environments

| Environment | Frontend URL | Backend URL | Purpose | Database |
|-------------|--------------|-------------|---------|----------|
| **Development** | http://localhost:3000 | http://localhost:3001 | Local development | Local PostgreSQL |
| **Staging** | https://staging.asistente-ejecutivo.com | https://api-staging.asistente-ejecutivo.com | Pre-production testing | AWS RDS (staging) |
| **Production** | https://asistente-ejecutivo.com | https://api.asistente-ejecutivo.com | Live environment | AWS RDS (production, Multi-AZ) |

**Environment-Specific Configs:**
- **Development:** Debug logs, hot reload, test data
- **Staging:** Production-like config, real API keys, subset of production data
- **Production:** Optimized builds, minimal logging, real user data, backups enabled

---

### Scaling Strategy

#### Horizontal Scaling (MVP)

**Frontend (Vercel):**
- Auto-scales with Edge Network
- No manual configuration needed

**Backend (AWS ECS):**
- **NestJS API:** 2-10 tasks (CPU threshold: 70%)
- **Python AI Worker:** 1-5 tasks (Request count: > 100 requests/min)

#### Vertical Scaling (Phase 2)

- **Database:** Upgrade to db.r6g.xlarge for high traffic
- **AI Worker:** Increase task memory for larger documents

---

## Security and Performance

### Security Requirements

#### Frontend Security

**Content Security Policy (CSP):**
```typescript
// next.config.ts
import type { NextConfig } from 'next'

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: `
      default-src 'self';
      script-src 'self' 'unsafe-eval' 'unsafe-inline' https://vercel.live;
      style-src 'self' 'unsafe-inline';
      img-src 'self' data: https:;
      font-src 'self';
      connect-src 'self' https://api.asistente-ejecutivo.com https://api.openai.com;
      frame-ancestors 'none';
    `.replace(/\s{2,}/g, ' ').trim()
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY'
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff'
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin'
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()'
  }
]

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ]
  },
}

export default nextConfig
```

**XSS Prevention:**
- React automatic escaping (JSX)
- DOMPurify for user-generated content (markdown rendering)
- No `dangerouslySetInnerHTML` usage
- Zod validation for all user inputs

**Secure Storage:**
- JWT tokens in httpOnly cookies (not localStorage for production)
- Sensitive data encrypted in transit (HTTPS only)
- No sensitive data in localStorage/sessionStorage

---

#### Backend Security

**Input Validation:**
```typescript
// Zod schema example
import { z } from 'zod';

export const UploadDocumentDto = z.object({
  file: z.custom<Express.Multer.File>(),
  metadata: z.object({
    tags: z.array(z.string()).optional(),
  }).optional(),
});

// Usage in controller
@Post()
async uploadDocument(
  @Body(new ZodValidationPipe(UploadDocumentDto)) dto: any
) {
  // Validated input
}
```

**Rate Limiting:**
```typescript
// main.ts
import rateLimit from 'express-rate-limit';

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP',
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// Specific limits for sensitive endpoints
app.use('/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many login attempts',
}));
```

**CORS Policy:**
```typescript
// main.ts
app.enableCors({
  origin: [
    'https://asistente-ejecutivo.com',
    'https://staging.asistente-ejecutivo.com',
    process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : '',
  ].filter(Boolean),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
});
```

---

#### Authentication Security

**Token Strategy:**
- JWT with 7-day expiration
- Refresh token mechanism (Phase 2)
- Token rotation on sensitive operations
- Blacklist for revoked tokens (Redis in Phase 2)

**Session Management:**
```typescript
// JWT payload structure
interface JWTPayload {
  sub: string;        // user_id
  tenant_id: string;
  email: string;
  iat: number;        // Issued at
  exp: number;        // Expiration
}

// Token generation
const token = this.jwtService.sign(
  { sub: user.id, tenant_id: user.tenant_id, email: user.email },
  { expiresIn: '7d', secret: process.env.JWT_SECRET }
);
```

**Password Policy:**
- Minimum 8 characters
- Must contain: uppercase, lowercase, number, special character
- bcrypt hashing with 10 salt rounds
- Password reset via email (AWS SES)

---

### Performance Optimization

#### Frontend Performance

**Bundle Size Target:**
- Initial bundle: < 200 KB (gzipped)
- Route-based code splitting (automatic with Next.js App Router)
- Dynamic imports for heavy components

```typescript
// Dynamic import example
const HeavyChatComponent = dynamic(() => import('@/components/chat/ChatInterface'), {
  loading: () => <LoadingSpinner />,
  ssr: false,
});
```

**Loading Strategy:**
- Critical CSS inlined
- Images lazy-loaded with next/image
- Fonts preloaded (local fonts preferred)
- Prefetch for likely navigation paths

```typescript
// Link with prefetch
<Link href="/chat" prefetch={true}>
  Go to Chat
</Link>
```

**Caching Strategy (Frontend):**
```typescript
// TanStack Query cache config
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
```

---

#### Backend Performance

**Response Time Target:**
- API endpoints: < 200ms (p95)
- RAG queries: < 8 seconds (p95)
- Document processing: Async (no timeout)

**Database Optimization:**
- Indexed queries (tenant_id, created_at, etc.)
- Connection pooling (Prisma: 10 connections)
- Query result pagination (max 100 items)
- N+1 query prevention (Prisma includes)

```typescript
// Optimized query with includes
const sessions = await prisma.chatSession.findMany({
  where: { tenant_id: tenantId },
  include: {
    _count: {
      select: { messages: true }
    }
  },
  take: 20,
  orderBy: { updated_at: 'desc' }
});
```

**Caching Strategy (Backend):**
- **MVP:** No caching (simplicity)
- **Phase 2:** Redis for:
  - Session data (7-day TTL)
  - Frequently accessed embeddings
  - Usage counters (avoid DB reads)

---

## Testing Strategy

### Testing Pyramid

```
        /\
       /  \      E2E Tests (Manual → Playwright)
      /    \     - Critical user flows
     /------\    - Cross-browser compatibility
    /        \
   /          \  Integration Tests
  /            \ - API endpoints (Supertest)
 /              \- Component integration
/----------------\
   Unit Tests
   - Business logic
   - Utilities
   - React components
```

**Test Distribution Goal:**
- **70%** Unit tests
- **20%** Integration tests
- **10%** E2E tests

---

### Test Organization

#### Frontend Tests

```
apps/web/
├── __tests__/
│   ├── components/
│   │   ├── ChatInterface.test.tsx
│   │   ├── DocumentUpload.test.tsx
│   │   └── UsageCard.test.tsx
│   ├── lib/
│   │   ├── api-client.test.ts
│   │   └── formatters.test.ts
│   └── integration/
│       └── chat-flow.test.tsx
└── jest.config.js
```

**Jest Configuration:**
```javascript
// jest.config.js
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/app/**', // Exclude App Router files
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
};
```

---

#### Backend Tests

```
apps/api/
├── src/
│   └── modules/
│       └── documents/
│           ├── documents.service.ts
│           └── documents.service.spec.ts
└── test/
    ├── auth.e2e-spec.ts
    ├── documents.e2e-spec.ts
    └── chat.e2e-spec.ts
```

**NestJS Test Setup:**
```typescript
// documents.service.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { DocumentsService } from './documents.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('DocumentsService', () => {
  let service: DocumentsService;
  let prisma: PrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DocumentsService,
        {
          provide: PrismaService,
          useValue: {
            document: {
              create: jest.fn(),
              findMany: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<DocumentsService>(DocumentsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should create a document', async () => {
    const mockDocument = { id: 'uuid', filename: 'test.pdf' };
    jest.spyOn(prisma.document, 'create').mockResolvedValue(mockDocument as any);

    const result = await service.create({ /* ... */ });
    expect(result).toEqual(mockDocument);
  });
});
```

---

#### E2E Tests (Phase 2 - Playwright)

```
apps/web/e2e/
├── auth.spec.ts
├── document-upload.spec.ts
└── chat-interaction.spec.ts
```

---

### Test Examples

#### Frontend Component Test

```typescript
// components/chat/ChatInterface.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ChatInterface } from './ChatInterface';

jest.mock('ai/react', () => ({
  useChat: () => ({
    messages: [],
    input: '',
    handleInputChange: jest.fn(),
    handleSubmit: jest.fn(),
    isLoading: false,
  }),
}));

describe('ChatInterface', () => {
  it('renders message input', () => {
    render(<ChatInterface sessionId="test-session" />);
    expect(screen.getByPlaceholderText(/type your message/i)).toBeInTheDocument();
  });

  it('submits message on Enter key', async () => {
    const user = userEvent.setup();
    render(<ChatInterface sessionId="test-session" />);

    const input = screen.getByPlaceholderText(/type your message/i);
    await user.type(input, 'Hello{Enter}');

    await waitFor(() => {
      expect(screen.getByText('Hello')).toBeInTheDocument();
    });
  });
});
```

---

#### Backend API Test

```typescript
// test/documents.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('DocumentsController (e2e)', () => {
  let app: INestApplication;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Get auth token
    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'test@example.com', password: 'Test123!' });
    authToken = loginRes.body.access_token;
  });

  it('/documents (POST) - should upload document', () => {
    return request(app.getHttpServer())
      .post('/documents')
      .set('Authorization', `Bearer ${authToken}`)
      .attach('file', './test/fixtures/test.pdf')
      .expect(201)
      .expect((res) => {
        expect(res.body.document.filename).toBe('test.pdf');
        expect(res.body.document.processing_status).toBe('pending');
      });
  });

  afterAll(async () => {
    await app.close();
  });
});
```

---

#### Python AI Worker Test

```python
# tests/test_rag_pipeline.py
import pytest
from app.services.rag_pipeline import RAGPipeline

@pytest.fixture
def rag_pipeline():
    return RAGPipeline()

def test_generate_embedding(rag_pipeline):
    query = "What are the Q3 revenues?"
    embedding = rag_pipeline.generate_embedding(query)

    assert len(embedding) == 3072  # text-embedding-3-large dimension
    assert all(isinstance(x, float) for x in embedding)

@pytest.mark.asyncio
async def test_rag_query_with_tenant_isolation(rag_pipeline, mock_db):
    tenant_id = "test-tenant-uuid"
    query = "What are the revenues?"

    result = await rag_pipeline.query(
        query=query,
        tenant_id=tenant_id,
        top_k=5
    )

    assert result['tenant_id'] == tenant_id
    assert len(result['citations']) <= 5
    assert 'content' in result
```

---

## Coding Standards

### Critical Fullstack Rules

- **Type Sharing:** Always define types in `packages/shared` and import from there. Never duplicate type definitions across frontend/backend.

- **API Calls:** Never make direct HTTP calls - always use the service layer (`lib/api/*` in frontend, service classes in backend).

- **Environment Variables:** Access only through config objects, never `process.env` directly in business logic.

- **Error Handling:** All API routes must use the standard error handler. Frontend must catch and display errors gracefully.

- **State Updates:** Never mutate state directly - use proper state management patterns (Zustand `set()`, React `setState()`).

- **Tenant Isolation:** Every database query MUST filter by `tenant_id`. Use Prisma middleware or guards to enforce this.

- **Authentication:** Never skip JWT validation. All protected routes must use `@UseGuards(JwtAuthGuard)`.

- **File Uploads:** Always validate file type and size. Never trust client-side validation.

- **SQL Injection Prevention:** Use Prisma/SQLAlchemy ORM only. Never construct raw SQL queries with user input.

---

### Naming Conventions

| Element | Frontend | Backend | Example |
|---------|----------|---------|---------|
| **Components** | PascalCase | - | `ChatInterface.tsx` |
| **Hooks** | camelCase with 'use' | - | `useAuth.ts` |
| **Pages (App Router)** | kebab-case folders | - | `app/(dashboard)/chat/page.tsx` |
| **API Routes** | - | kebab-case | `/api/user-profile` |
| **NestJS Controllers** | - | PascalCase + 'Controller' | `DocumentsController` |
| **NestJS Services** | - | PascalCase + 'Service' | `DocumentsService` |
| **Database Tables** | - | snake_case | `document_chunks` |
| **Database Columns** | - | snake_case | `tenant_id`, `created_at` |
| **Environment Variables** | UPPER_SNAKE_CASE | UPPER_SNAKE_CASE | `DATABASE_URL` |
| **Constants** | UPPER_SNAKE_CASE | UPPER_SNAKE_CASE | `MAX_FILE_SIZE_MB` |

---

### Next.js 15.1+ Best Practices

**Verified with Context7 - Official Next.js Repository v15.1.8**

- **Server Components by Default:** Use Server Components for data fetching and static content. Only mark components as Client Components (`'use client'`) when they need interactivity, browser APIs, or React hooks.

- **TypeScript Configuration:** Use `next.config.ts` (TypeScript) instead of `next.config.js` for type safety and autocompletion.

```typescript
// next.config.ts (recommended)
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  experimental: {
    typedRoutes: true, // Enable type-safe navigation
  },
}

export default nextConfig
```

- **Typed Routes:** Enable `experimental.typedRoutes: true` for compile-time route validation and autocomplete.

- **Dynamic Rendering:** Use `connection()` from `next/server` to opt into dynamic rendering when reading runtime environment variables:

```typescript
import { connection } from 'next/server'

export default async function Component() {
  await connection()
  // This ensures runtime evaluation
  const value = process.env.MY_VALUE
  // ...
}
```

- **Loading UI and Streaming:** Implement progressive rendering with `loading.tsx` files and React Suspense to prevent route blocking:

```typescript
// app/dashboard/loading.tsx
export default function Loading() {
  return <DashboardSkeleton />
}

// app/dashboard/page.tsx
import { Suspense } from 'react'

export default function Page() {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <ChatInterface />
    </Suspense>
  )
}
```

- **Parallel Data Fetching:** Fetch data in parallel to reduce network waterfalls:

```typescript
// Good - parallel fetching
const [user, documents] = await Promise.all([
  fetchUser(),
  fetchDocuments(),
])

// Bad - sequential fetching
const user = await fetchUser()
const documents = await fetchDocuments() // Waits for user first
```

- **Incremental Static Regeneration (ISR):** Use `revalidate` for cached pages that need periodic updates:

```typescript
export const revalidate = 60 // Revalidate every 60 seconds

export default async function Page() {
  const data = await fetch('https://api.example.com/data')
  return <div>{/* ... */}</div>
}
```

- **Error Boundaries:** Implement `error.tsx` files for graceful error handling at route segment level.

- **Metadata API:** Use the Metadata API for SEO instead of manual `<head>` tags:

```typescript
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Asistente Ejecutivo IA',
  description: 'Tu asistente de negocio impulsado por IA',
}
```

---

### NestJS 11.x Best Practices

**Verified with Context7 - Official NestJS Repository v11.1.6**

- **DTOs for Validation:** Always create Data Transfer Objects (DTOs) for request/response validation:

```typescript
import { IsEmail, IsNotEmpty, MinLength } from 'class-validator'

export class CreateUserDto {
  @IsEmail()
  @IsNotEmpty()
  email: string

  @MinLength(8)
  @IsNotEmpty()
  password: string

  @IsNotEmpty()
  name: string
}
```

- **Dependency Injection Scopes:** Use appropriate injection scopes (`@Injectable({ scope: Scope.DEFAULT })` for singletons, `Scope.REQUEST` for per-request instances).

- **Guards Before Interceptors:** Guards execute before interceptors in the request pipeline. Place authentication/authorization guards first:

```typescript
@Controller('documents')
@UseGuards(JwtAuthGuard, TenantGuard) // Guards first
@UseInterceptors(LoggingInterceptor)    // Then interceptors
export class DocumentsController {
  // ...
}
```

- **Exception Filters:** Use custom exception filters for centralized error handling:

```typescript
@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const response = ctx.getResponse()
    const status = exception.getStatus()

    response.status(status).json({
      error: {
        code: exception.name,
        message: exception.message,
        timestamp: new Date().toISOString(),
      },
    })
  }
}
```

- **Module Organization:** Follow modular architecture - one module per feature domain (users, documents, chat, etc.).

- **Service Layer Separation:** Controllers handle HTTP concerns only. Move all business logic to services.

- **Validation Pipes:** Enable global validation pipe in `main.ts`:

```typescript
app.useGlobalPipes(new ValidationPipe({
  whitelist: true,       // Strip non-whitelisted properties
  forbidNonWhitelisted: true, // Throw error if non-whitelisted
  transform: true,       // Auto-transform payloads to DTO instances
}))
```

---

### Prisma 5.x Best Practices

**Verified with Context7 - Official Prisma Repository**

- **Always Regenerate Client:** Run `npx prisma generate` after every schema change. Add to your workflow:

```bash
# After modifying schema.prisma
npx prisma generate
npx prisma migrate dev --name descriptive_change_name
```

- **Driver Adapters (Preview):** Enable driver adapters for advanced PostgreSQL features:

```prisma
generator client {
  provider        = "prisma-client-js"
  previewFeatures = ["driverAdapters"]
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

- **Transaction Handling:** Use transactions for multi-table operations to ensure data consistency:

```typescript
await prisma.$transaction(async (tx) => {
  const document = await tx.document.create({ data: documentData })
  await tx.documentChunk.createMany({
    data: chunks.map(chunk => ({
      documentId: document.id,
      content: chunk.content,
      tenantId: document.tenantId,
    })),
  })
})
```

- **Tenant Isolation Middleware:** Implement Prisma middleware for automatic tenant filtering:

```typescript
prisma.$use(async (params, next) => {
  // Get tenant_id from context (request)
  const tenantId = getTenantIdFromContext()

  if (params.model && params.action !== 'count') {
    // Inject tenant_id into all queries
    if (!params.args) params.args = {}
    if (params.action === 'findMany' || params.action === 'findFirst') {
      params.args.where = { ...params.args.where, tenantId }
    }
  }

  return next(params)
})
```

- **Soft Deletes:** Implement soft deletes with `deleted_at` field instead of hard deletes:

```prisma
model Document {
  id         String    @id @default(uuid())
  deletedAt  DateTime? @map("deleted_at")
  // ...
}
```

```typescript
// Soft delete
await prisma.document.update({
  where: { id },
  data: { deletedAt: new Date() },
})

// Filter out soft-deleted records
await prisma.document.findMany({
  where: { deletedAt: null },
})
```

- **Prisma Studio for Debugging:** Use `npx prisma studio` to visualize and debug database content during development.

- **Index Optimization:** Add indexes for frequently queried fields, especially foreign keys and tenant_id:

```prisma
model Document {
  // ...
  tenantId String @map("tenant_id")

  @@index([tenantId])
  @@index([tenantId, createdAt])
}
```

---

### LangChain Python Best Practices

**Verified with Context7 - Official LangChain Repository**

- **Vector Store Selection:** NEVER use `InMemoryVectorStore` in production. Use `PGVector` for PostgreSQL integration:

```python
from langchain_community.vectorstores.pgvector import PGVector
from langchain_openai import OpenAIEmbeddings

# Production-ready vector store
vector_store = PGVector(
    collection_name="document_chunks",
    connection_string=DATABASE_URL,
    embedding_function=OpenAIEmbeddings(
        model="text-embedding-3-large"
    ),
)
```

- **Similarity Threshold:** Configure appropriate similarity thresholds for document retrieval (typically 0.3-0.5):

```python
retriever = vector_store.as_retriever(
    search_kwargs={
        "k": 5,                        # Limit to top 5 documents
        "score_threshold": 0.3,        # Minimum similarity score
    }
)
```

- **RAG Pipeline Structure:** Follow the standard RAG pattern - Retrieval → Augmentation → Generation:

```python
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage

# 1. Retrieval
docs = retriever.invoke(question)
context = "\n".join(d.page_content for d in docs)

# 2. Augmentation
system_prompt = f"""Use the following context to answer the question.
Context: {context}"""

# 3. Generation
model = ChatOpenAI(model="gpt-4o", temperature=0)
response = model.invoke([
    SystemMessage(content=system_prompt),
    HumanMessage(content=question)
])
```

- **Error Handling for OpenAI API:** Implement retry logic for rate limits and transient errors:

```python
from tenacity import retry, stop_after_attempt, wait_exponential

@retry(
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=1, min=2, max=10)
)
async def generate_with_retry(prompt: str):
    return await model.ainvoke(prompt)
```

- **Document Chunking:** Use appropriate chunk sizes for embeddings (typically 500-1000 tokens):

```python
from langchain.text_splitter import RecursiveCharacterTextSplitter

text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=200,  # 20% overlap for context preservation
    separators=["\n\n", "\n", ". ", " ", ""]
)
```

- **Streaming Responses:** Implement streaming for better UX with long AI responses:

```python
async for chunk in model.astream(messages):
    print(chunk.content, end="", flush=True)
```

- **Metadata Filtering:** Include metadata in vector store for advanced filtering:

```python
vector_store.add_documents([
    Document(
        page_content=chunk.content,
        metadata={
            "document_id": doc.id,
            "tenant_id": doc.tenant_id,
            "chunk_index": i,
            "source": doc.filename,
        }
    )
    for i, chunk in enumerate(chunks)
])

# Filter by metadata during retrieval
docs = vector_store.similarity_search(
    query,
    filter={"tenant_id": current_tenant_id}
)
```

---

## Error Handling Strategy

### Error Flow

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

### Error Response Format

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

### Frontend Error Handling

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

### Backend Error Handling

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

## Monitoring and Observability

### Monitoring Stack

- **Frontend Monitoring:** Vercel Analytics + Sentry
- **Backend Monitoring:** AWS CloudWatch + Sentry
- **Error Tracking:** Sentry (all layers)
- **Performance Monitoring:** Sentry Performance + CloudWatch Insights

**Sentry Configuration:**
```typescript
// Frontend (Next.js)
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1, // 10% of transactions
  enabled: process.env.NODE_ENV === 'production',
});

// Backend (NestJS)
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  integrations: [
    new Sentry.Integrations.Http({ tracing: true }),
    new Sentry.Integrations.Express({ app }),
  ],
  tracesSampleRate: 0.2, // 20% of transactions
});
```

---

### Key Metrics

#### Frontend Metrics

**Core Web Vitals:**
- **LCP (Largest Contentful Paint):** < 2.5s
- **FID (First Input Delay):** < 100ms
- **CLS (Cumulative Layout Shift):** < 0.1

**Custom Metrics:**
- Chat message send → response time (p95 < 8s)
- Document upload → processing completion time
- Page load time by route

**Error Tracking:**
- JavaScript errors (stack traces)
- Failed API calls (endpoint, status, error message)
- User interaction errors (component, action)

---

#### Backend Metrics

**Request Metrics:**
- Request rate (requests/min)
- Error rate (4xx/5xx as %)
- Response time (p50, p95, p99)
- Throughput (bytes/sec)

**Database Metrics:**
- Query execution time (p95)
- Connection pool usage (%)
- Slow queries (> 1s)

**AI Worker Metrics:**
- Document processing time (avg, p95)
- RAG query latency (p95)
- OpenAI API latency
- Embedding generation rate (embeddings/min)

**CloudWatch Dashboards:**
```typescript
// Custom CloudWatch metrics
const metrics = new CloudWatch({
  namespace: 'SaasAIExecutive',
  dimensions: [
    { Name: 'Environment', Value: process.env.NODE_ENV },
    { Name: 'Service', Value: 'api' },
  ],
});

// Track custom metric
await metrics.putMetricData({
  MetricData: [{
    MetricName: 'DocumentProcessingTime',
    Value: processingTimeMs,
    Unit: 'Milliseconds',
    Timestamp: new Date(),
  }],
});
```

---

### Alerting Strategy

**Critical Alerts (PagerDuty/Email):**
- Error rate > 5% (5-minute window)
- Response time p95 > 5s (10-minute window)
- Database connections > 80% (5-minute window)
- AI Worker failure rate > 10%

**Warning Alerts (Slack):**
- Error rate > 2%
- Response time p95 > 2s
- Disk usage > 70%
- OpenAI API errors

**Usage Alerts (Email):**
- Tenant approaching limits (90% usage)
- Trial expiration in 2 days
- Unusual spike in API calls (possible attack)

---

### Logging Standards

**Structured JSON Logging:**
```typescript
// Winston logger configuration
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'api',
    environment: process.env.NODE_ENV,
  },
  transports: [
    new winston.transports.Console(),
    new winston.transports.CloudWatch({
      logGroupName: '/aws/ecs/saas-ai-api',
      logStreamName: process.env.ECS_TASK_ID,
    }),
  ],
});

// Usage
logger.info('Document uploaded', {
  tenant_id: tenantId,
  document_id: documentId,
  file_size: fileSize,
  duration_ms: processingTime,
});

logger.error('RAG query failed', {
  tenant_id: tenantId,
  error: error.message,
  stack: error.stack,
});
```

---

**Document Complete** 🎉

