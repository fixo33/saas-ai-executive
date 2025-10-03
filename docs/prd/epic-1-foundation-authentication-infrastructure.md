# Epic 1: Foundation & Authentication Infrastructure

**Goal:** Establish the foundational monorepo structure with Next.js frontend, NestJS API backend, and Python AI worker. Implement secure authentication (email/password with JWT), user registration/login flows, and basic user profile management with multi-tenant isolation (`tenant_id` assignment). This epic delivers a deployable skeleton app with a working health-check endpoint and authentication system, setting the stage for all subsequent features.

## Story 1.1: Initialize Monorepo Structure with Next.js, NestJS, and Python Services

As a developer,
I want to set up the monorepo project structure with all required services and configurations,
so that the team has a solid foundation to build features upon.

### Acceptance Criteria

1. Monorepo is initialized with `/apps/web` (Next.js 15+), `/apps/api` (NestJS), `/apps/ai-worker` (Python), and `/packages/shared` structure
2. Next.js app is created using `npx create-next-app@latest` with App Router, TypeScript, Tailwind CSS
3. NestJS app is created using `nest new api` with TypeScript configuration
4. Python environment is set up with virtual env, LangChain, SQLAlchemy, and required dependencies
5. Git repository is initialized with `.gitignore` configured for Node.js, Python, and environment files
6. README.md documents the repo structure, setup instructions, and how to run each service locally
7. Docker Compose configuration exists for local development (PostgreSQL + pgvector container)
8. Each service has a basic health-check endpoint (`/health` or `/api/health`) that returns 200 OK

## Story 1.2: Configure PostgreSQL with pgvector and Database Schemas

As a developer,
I want to set up PostgreSQL with pgvector extension and define core database schemas,
so that we can store user data, documents, and embeddings with tenant isolation.

### Acceptance Criteria

1. PostgreSQL 15+ is running locally via Docker Compose with pgvector extension installed
2. Prisma schema is defined for NestJS with models: User (id, email, password_hash, name, tenant_id, created_at), Tenant (id, company_name, created_at), Session (id, user_id, token, expires_at)
3. SQLAlchemy models are defined for Python with: Document (id, tenant_id, filename, file_type, upload_date, processing_status, metadata jsonb), DocumentChunk (id, document_id, tenant_id, content, embedding vector(3072), metadata)
4. Database migration is successfully applied using `prisma migrate dev`
5. All tables include `tenant_id` foreign key constraint for multi-tenant isolation
6. Vector index is created on DocumentChunk.embedding column for efficient similarity search
7. Database connection is verified from both NestJS (via Prisma) and Python (via SQLAlchemy)

## Story 1.3: Implement User Registration with Email/Password and Tenant Assignment

As a SME executive,
I want to register for an account with my email and password,
so that I can create a secure account to access the platform.

### Acceptance Criteria

1. POST `/api/auth/register` endpoint accepts email, password, name, company_name in request body
2. Email validation ensures proper format and uniqueness (returns 400 if email already exists)
3. Password is hashed using bcrypt (salt rounds: 10) before storage
4. New Tenant record is created with company_name, new User record is created with tenant_id reference
5. Response returns sanitized user object (excludes password_hash) and JWT token with 7-day expiration
6. JWT payload includes user_id, tenant_id, email for downstream authorization
7. Error handling returns appropriate status codes: 400 for validation errors, 500 for server errors
8. Registration flow is manually tested: user can register and receive valid JWT token

## Story 1.4: Implement User Login with JWT Token Generation

As a registered user,
I want to log in with my email and password,
so that I can access my account and the platform features.

### Acceptance Criteria

1. POST `/api/auth/login` endpoint accepts email and password in request body
2. User is retrieved from database by email, password is verified using bcrypt comparison
3. Login fails with 401 Unauthorized if email not found or password incorrect
4. On successful login, JWT token is generated with same payload structure as registration (user_id, tenant_id, email)
5. Response returns user object (without password_hash) and JWT token
6. JWT token is signed with environment variable `JWT_SECRET` and expires in 7 days
7. Session record is created in database with user_id, token hash, and expiration timestamp
8. Login flow is manually tested: existing user can log in and receive valid token

## Story 1.5: Implement JWT Authentication Middleware and Protected Routes

As a developer,
I want to secure API routes with JWT authentication middleware,
so that only authenticated users can access protected resources.

### Acceptance Criteria

1. NestJS authentication guard is implemented using Passport.js JWT strategy
2. Guard validates JWT token from Authorization header (Bearer token format)
3. Guard decodes JWT and attaches user object (user_id, tenant_id, email) to request context
4. Protected routes return 401 Unauthorized if token is missing, invalid, or expired
5. Test endpoint GET `/api/user/profile` is protected and returns current user data when authenticated
6. Middleware verifies token signature and expiration using `JWT_SECRET`
7. Manual testing confirms: requests without token receive 401, requests with valid token receive 200 and user data
8. Unit tests verify authentication guard behavior with valid/invalid/expired tokens

## Story 1.6: Build Basic Next.js Frontend with Login/Registration Forms

As a user,
I want to access login and registration forms in the web interface,
so that I can authenticate and access the platform.

### Acceptance Criteria

1. Next.js page `/login` renders login form with email and password inputs using shadcn/ui components
2. Next.js page `/register` renders registration form with email, password, name, company_name inputs
3. Login form submission calls POST `/api/auth/login`, stores JWT token in localStorage or httpOnly cookie
4. Registration form submission calls POST `/api/auth/register`, stores JWT token on success
5. Client-side validation displays errors for invalid email format, empty required fields
6. Successful authentication redirects user to `/dashboard` placeholder page
7. Authentication errors (401, 400) display user-friendly error messages in the form
8. Forms are styled with shadcn/ui (Button, Input, Form components) matching professional aesthetic
9. Manual testing: user can successfully register → login → reach authenticated dashboard page

## Story 1.7: Implement User Profile Management and Display

As an authenticated user,
I want to view and update my basic profile information,
so that I can keep my account details current.

### Acceptance Criteria

1. GET `/api/user/profile` endpoint returns current user's profile (id, email, name, tenant_id, company_name from joined Tenant table)
2. PUT `/api/user/profile` endpoint accepts name updates (email and tenant_id are immutable)
3. Profile update validates input and returns 400 for invalid data
4. Next.js `/profile` page displays user profile data fetched from API
5. Profile page includes editable form for name field with Save button
6. Profile displays read-only fields: email, company name, account creation date
7. JWT token from localStorage/cookie is included in API request headers
8. Successful profile update shows success message, failed update shows error
9. Manual testing: authenticated user can view profile, update name, see changes reflected

## Story 1.8: Configure Environment Variables and Secrets Management

As a developer,
I want to properly configure environment variables and secrets across all services,
so that sensitive data is secure and deployment configuration is manageable.

### Acceptance Criteria

1. `.env.example` files exist in each service directory (`/apps/web`, `/apps/api`, `/apps/ai-worker`) with all required variables documented
2. Actual `.env` files are git-ignored and never committed to repository
3. Environment variables include: `DATABASE_URL`, `JWT_SECRET`, `OPENAI_API_KEY`, `AI_WORKER_URL`, `NEXT_PUBLIC_API_URL`
4. JWT_SECRET is generated as cryptographically secure random string (minimum 32 characters)
5. Documentation explains how to set up environment variables for local development
6. NestJS uses `@nestjs/config` package to load and validate environment variables at startup
7. Next.js uses `NEXT_PUBLIC_` prefix for client-side environment variables
8. Python service loads variables from `.env` using `python-dotenv` or similar
9. Missing required environment variables cause application startup to fail with clear error message listing missing vars
10. Production deployment guide documents environment variable setup (without exposing actual values)
11. README includes security warning: "Never commit .env files or API keys to version control"
12. Manual test: run each service without .env file → verify fails with helpful error; add .env → verify starts successfully

## Story 1.9: Implement Tenant Isolation Security Testing

As a security-conscious developer,
I want comprehensive tests to verify tenant data isolation,
so that we ensure no data leaks between different companies.

### Acceptance Criteria

1. Test suite includes dedicated "Tenant Isolation" test file with security-focused tests
2. Test: Create 2 tenants (A, B), upload documents to A, verify B cannot access A's documents via API
3. Test: Create users in tenant A and B, verify user A cannot access tenant B's chat sessions
4. Test: Attempt to access another tenant's data by manipulating JWT tenant_id → verify fails with 403
5. Test: Verify all database queries include tenant_id filter (check ORM query logs)
6. Test: Upload document with tenant A JWT, attempt DELETE with tenant B JWT → verify 403 Forbidden
7. Test: Create chat session with tenant A, attempt to send message with tenant B JWT → verify 403
8. Test: Semantic search queries from tenant A only return chunks from tenant A's documents
9. Test: Admin endpoints cannot be accessed without admin authorization (regular user JWT fails)
10. All isolation tests run as part of CI/CD pipeline (fail build if security breach detected)
11. Integration test: Full multi-tenant flow - 2 tenants register → upload docs → chat → verify complete isolation
12. Security test report generated documenting all isolation scenarios tested and results

---
