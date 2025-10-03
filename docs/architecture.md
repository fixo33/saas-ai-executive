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
| **Frontend Framework** | Next.js | 15.0+ | React framework with SSR/SSG | App Router for modern patterns, built-in optimization, Vercel deployment synergy, streaming support for AI responses |
| **UI Component Library** | shadcn/ui | Latest | Headless component primitives | Radix UI foundation, full customization, copy-paste components eliminate dependency bloat, professional aesthetic |
| **AI UI Components** | AI SDK Elements | Latest (@ai-sdk/react) | Pre-built chat UI patterns | Optimized for streaming LLM responses, citation display, markdown rendering, reduces custom chat UI development |
| **State Management** | React Context + Zustand | Zustand 4.x | Client state management | Context for global auth state, Zustand for complex chat/document state, avoids Redux complexity for MVP |
| **Styling** | Tailwind CSS | 3.4+ | Utility-first CSS framework | Included with Next.js and shadcn/ui, rapid styling, consistent design system, optimized for production |
| **Internationalization** | next-intl | 3.x | Spanish/English i18n | Next.js App Router native support, type-safe translations, locale-based routing |
| **Backend Language** | TypeScript | 5.3+ | Type-safe backend development | Consistency with frontend, shared types via monorepo, reduces context switching |
| **Backend Framework** | NestJS | 10.x | Enterprise Node.js framework | Modular architecture, built-in DI, Passport integration, TypeScript-first, production-ready patterns |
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

