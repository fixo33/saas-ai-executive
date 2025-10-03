# High Level Architecture

## Technical Summary

The **Asistente Ejecutivo de IA para PYMEs** employs a **hybrid microservices architecture** combining a TypeScript-based web tier with a Python-based AI processing tier. The frontend is built with **Next.js 15+ (App Router)** using shadcn/ui components and AI SDK Elements for optimized chat interfaces, deployed to Vercel for edge optimization. The backend consists of a **NestJS API Gateway** handling HTTP requests, authentication, and business logic, alongside a dedicated **Python AI Worker** microservice responsible for document processing, embedding generation, and RAG-powered query execution using LangChain and OpenAI GPT-5.

All services communicate via REST APIs (MVP phase) with a clear migration path to message queues for asynchronous processing. Data persistence leverages a single **PostgreSQL 15+ instance with pgvector extension** for both relational data and vector embeddings, ensuring strict **tenant isolation** via `tenant_id` filtering at the ORM level. This architecture achieves the PRD's core goals: rapid MVP delivery (5-6 weeks), enterprise-grade multi-tenant security, sub-8-second AI response times, and a foundation for future multi-agent orchestration with LangGraph.

The monorepo structure (`/apps/web`, `/apps/api`, `/apps/ai-worker`, `/packages/shared`) enables TypeScript type sharing, unified versioning, and coordinated deployments while maintaining clear service boundaries.

## Platform and Infrastructure Choice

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

## Repository Structure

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

## High Level Architecture Diagram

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

## Architectural Patterns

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
