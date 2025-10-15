# Tech Stack

This is the **DEFINITIVE** technology selection for the entire project. All development must use these exact versions and technologies.

## Technology Stack Table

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
| **Payment Processing** | Stripe | API 2024-04-10, SDK 12.x (Node), stripe-js 1.x (Frontend) | Subscription payments & billing | Industry standard for SaaS, hosted checkout (PCI compliant), webhooks for automation, test mode for development, customer portal for self-service |
| **HTTP Client (Frontend)** | fetch API + TanStack Query | TanStack Query 5.x | API communication | Native fetch, TanStack Query for caching/refetching, React Server Components compatible |
| **HTTP Client (Backend)** | Axios | 1.x | Service-to-service calls | NestJS → Python AI worker communication, retry logic, timeout configuration |
| **Validation** | Zod | 3.x | Runtime type validation | Shared validation schemas, TypeScript inference, API request/response validation |
| **Date Handling** | date-fns | 3.x | Date manipulation and formatting | Lightweight, tree-shakeable, i18n support for Spanish/English date formats |

---
