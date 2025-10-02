# Asistente Ejecutivo de IA para PYMEs - Product Requirements Document (PRD)

---

## Goals and Background Context

### Goals

- Deliver a functional RAG-powered AI strategic assistant that Spanish SMEs can use to get contextualized business recommendations based on their internal documents
- Enable SMEs to upload and process business documents (PDF, XLSX, DOCX) for AI-powered analysis within 30 minutes of registration
- Provide structured strategic responses with verifiable citations to source documents, building user trust in AI recommendations
- Validate product-market fit with 3-5 Spanish SME pilot users achieving 60%+ satisfaction that recommendations are "useful" or "very useful"
- Establish a scalable technical foundation supporting future multi-agent architecture expansion
- Launch MVP within 4 weeks to rapidly validate market assumptions and gather user feedback

### Background Context

Spanish SMEs lack access to affordable, context-aware strategic advisory services. While generic AI tools like ChatGPT exist, they cannot reference company-specific internal documents, making their recommendations too generic for real business decision-making. Traditional management consultants are prohibitively expensive for most SMEs (10-250 employees).

This PRD defines an AI Executive Assistant SaaS platform that bridges this gap using RAG (Retrieval Augmented Generation) technology. The platform ingests company documents, processes them into embeddings, and generates strategic recommendations grounded in the company's actual context—complete with verifiable citations. The hybrid microservices architecture (Python AI engine + NestJS API + Next.js frontend) is designed for rapid MVP delivery while maintaining a clear path to future multi-agent orchestration capabilities.

### Change Log

| Date | Version | Description | Author |
|------|---------|-------------|--------|
| 2025-10-02 | 1.0 | Initial PRD creation from project brief | John (PM Agent) |

---

## Requirements

### Functional

- FR1: The system shall accept document uploads in PDF, XLSX, and DOCX formats through the web interface
- FR2: The system shall process uploaded documents into text embeddings using OpenAI's text-embedding-3-large model within 2 minutes per document
- FR3: The system shall store document embeddings in PostgreSQL with pgvector extension, isolated by tenant_id
- FR4: The system shall display upload progress and processing status to users in real-time
- FR5: The system shall provide a conversational chat interface using AI SDK Elements for RAG-powered strategic queries
- FR6: The system shall retrieve relevant document context using semantic search before generating AI responses
- FR7: The system shall generate structured responses containing: Options (multiple strategic choices), Recommendation (with rationale), and Action Plan (next steps)
- FR8: The system shall display verifiable citations with clickable references to source documents for each AI response
- FR9: The system shall stream AI responses in real-time using AI SDK's streaming capabilities
- FR10: The system shall persist chat history per user session with tenant isolation
- FR11: The system shall support Spanish and English UI languages with user-selectable language switcher
- FR12: The system shall generate LLM responses in the user's selected language
- FR13: The system shall allow users to register with email/password authentication
- FR14: The system shall provide basic user profile management (name, email, company info)
- FR15: The system shall implement JWT-based session management with secure token handling
- FR16: The system shall assign tenant/company ID during registration for multi-tenant isolation
- FR17: The system shall enforce subscription_status field (active/inactive) to control chat access
- FR18: The system shall provide admin API endpoints to manually activate/deactivate user subscriptions
- FR19: The system shall block chat access for users with inactive subscription status
- FR20: The system shall display a professional landing page with clear value proposition in Spanish and English
- FR21: The system shall include demo video or screenshots on landing page
- FR22: The system shall provide clear call-to-action for user registration on landing page

### Non Functional

- NFR1: The system shall render First Contentful Paint in under 2 seconds on modern browsers
- NFR2: The system shall generate chat responses in under 8 seconds at p95 latency
- NFR3: The system shall complete document processing in under 2 minutes per PDF/DOCX file
- NFR4: The system shall support 50+ concurrent chat sessions without performance degradation
- NFR5: The system shall maintain 99%+ uptime during business hours (9 AM - 6 PM CET)
- NFR6: The system shall enforce strict tenant isolation - all database queries must filter by tenant_id at ORM level
- NFR7: The system shall implement bcrypt password hashing with secure JWT token expiration
- NFR8: The system shall serve all production traffic over HTTPS only
- NFR9: The system shall validate file uploads with strict type checking and size limits (max 10MB per file)
- NFR10: The system shall implement rate limiting on chat and upload endpoints to prevent abuse
- NFR11: The system shall support GDPR compliance with user data deletion capability
- NFR12: The system shall be compatible with latest 2 versions of Chrome, Firefox, Safari, and Edge browsers
- NFR13: The system shall be responsive on desktop and tablet devices, mobile-friendly
- NFR14: The system shall achieve RAG retrieval precision >70% (relevant chunks in top 5 results)
- NFR15: The system shall maintain hosting costs under $100/month during MVP phase
- NFR16: The system shall use only free-tier AWS services where feasible

---

## User Interface Design Goals

### Overall UX Vision

The interface should feel like conversing with a trusted strategic advisor who has deeply studied the company's internal context. The experience emphasizes transparency and trust—every AI recommendation is backed by visible citations to actual documents. The design balances professional sophistication (suitable for executives) with simplicity (accessible for non-technical SME owners). The chat interface leverages AI SDK Elements for optimized AI interaction patterns, with streaming responses creating a sense of real-time thinking and document references displayed prominently to build confidence in recommendations.

### Key Interaction Paradigms

- **Document-first workflow:** Users begin by uploading company documents before engaging in strategic conversations, establishing context upfront
- **Citation-driven trust:** Every AI response prominently displays source document citations with click-to-view functionality, making the reasoning process transparent
- **Structured response format:** Responses follow a consistent pattern (Options → Recommendation → Action Plan) rather than free-form text, making strategic insights scannable
- **Streaming intelligence:** AI responses stream token-by-token using AI SDK's streaming, creating engagement and showing the AI is "thinking"
- **Language flexibility:** Seamless language switching between Spanish/English without page reload, respecting user preference throughout the session

### Core Screens and Views

- **Landing Page:** Value proposition, demo video, bilingual content, clear CTA for registration
- **Registration/Login:** Email/password authentication with company/tenant assignment
- **Document Upload Dashboard:** Drag-and-drop file upload with real-time processing status, list of uploaded documents with metadata
- **Strategic Chat Interface:** Main conversation view with AI SDK Elements-powered chat, streaming responses, citation display, message history
- **Document Viewer/Citation Panel:** Pop-up or sidebar showing referenced document sections when citations are clicked
- **User Profile/Settings:** Basic profile management, language selector, subscription status display

### Accessibility: WCAG AA

The MVP targets WCAG 2.1 Level AA compliance to ensure accessibility for SME executives with diverse needs. Focus areas include keyboard navigation for chat interface, sufficient color contrast for citations/links, screen reader support for streaming responses, and clear focus indicators throughout the UI.

### Branding

The design should convey trust, professionalism, and intelligence suited for business executives. Use shadcn/ui components as the foundation to achieve a polished, modern aesthetic without custom design work. Color palette should be professional (blues/grays suggesting reliability and intelligence) with accent colors for citations and CTAs. Typography should be clean and readable (system fonts or professional web fonts). The overall feel: "executive dashboard" meets "conversational AI" — sophisticated but approachable.

### Target Device and Platforms: Web Responsive

The MVP prioritizes desktop and tablet web browsers (responsive design) with mobile-friendly layout. Primary use case is executives working from office desktops or tablets. Mobile optimization is secondary but interface must remain functional on mobile devices for quick access. No native mobile apps in MVP scope.

---

## Technical Assumptions

### Repository Structure: Monorepo

The project uses a monorepo structure with separate packages for web frontend (`/apps/web`), API backend (`/apps/api`), Python AI worker (`/apps/ai-worker`), and shared types/utilities (`/packages/shared`). This enables code sharing, unified versioning, and coordinated deployment while maintaining clear service boundaries.

**Rationale:** Monorepo fits the 4-week MVP timeline by reducing overhead of managing multiple repos, enables shared TypeScript types between Next.js and NestJS, and simplifies Claude Code's context when working across services. The structure supports future extraction of services if needed while keeping initial setup simple.

### Service Architecture

**Hybrid Microservices Architecture:**

- **NestJS API Gateway:** Handles HTTP requests, authentication, session management, user/subscription CRUD operations
- **Python AI Worker:** Dedicated microservice for document processing (chunking, embeddings) and RAG query execution (retrieval + LLM generation)
- **Communication:** REST APIs between NestJS and Python (MVP), with future path to message queue (RabbitMQ/BullMQ) for async processing

**Rationale:** Hybrid architecture leverages the strengths of each stack—Python's AI/ML ecosystem (LangChain, embeddings) and TypeScript's web robustness (NestJS). Separating AI workload into a dedicated service enables independent scaling and doesn't block the API gateway during heavy document processing. The architecture is designed with future multi-agent orchestration in mind (LangGraph in Phase 2).

### Testing Requirements

**MVP Testing Strategy:**

- **Unit Testing:** Required for critical business logic—tenant isolation filters, authentication flows, document processing pipeline
- **Integration Testing:** Required for cross-service interactions—NestJS ↔ Python API contracts, RAG pipeline end-to-end (upload → embedding → retrieval → response)
- **Manual Testing:** Essential for UX validation—chat interface, citation display, multilingual behavior, subscription enforcement
- **Test Tooling:** Jest for TypeScript (NestJS, Next.js), pytest for Python, manual test scripts for RAG quality

**Rationale:** 4-week timeline demands pragmatic testing focus. Automated tests cover critical paths (security, data isolation, core RAG flow) while manual testing validates UX and AI quality where automation is expensive. E2E browser testing (Playwright/Cypress) is deferred to Phase 2—manual QA is faster for MVP iteration.

### Additional Technical Assumptions and Requests

- **Database:** Single PostgreSQL 15+ instance with pgvector extension for both relational data and vector storage (avoids separate vector DB complexity)
- **ORM:** Prisma for NestJS (TypeScript), SQLAlchemy for Python AI worker (both configured for tenant_id filtering)
- **LLM Provider:** OpenAI with GPT-5 model (released September 2025) for strategic reasoning, text-embedding-3-large (3072 dimensions) for embeddings
- **AI Framework:** LangChain (Python) for RAG implementation—document loaders, text splitters, retrievers, vector store integration
- **Frontend Framework:** Next.js 15+ with App Router, shadcn/ui for components, AI SDK Elements for chat UI patterns, Tailwind CSS for styling
- **Internationalization:** next-intl or next-i18next for Spanish/English support
- **Authentication:** Passport.js with JWT strategy, bcrypt for password hashing
- **Real-time Streaming:** Server-Sent Events (SSE) or WebSockets for streaming chat responses from AI SDK
- **Deployment:** Docker containers, orchestrated via Docker Compose (MVP) with path to Kubernetes, CI/CD via GitHub Actions
- **Hosting:** DigitalOcean/Railway for backend services, Vercel for Next.js frontend (leveraging platform optimizations)
- **Monitoring:** Basic logging (Winston/Pino), Sentry for error tracking
- **File Storage:** Local filesystem for MVP (document uploads), path to S3-compatible storage in Phase 2
- **Email:** SendGrid or AWS SES for transactional emails (registration, password reset)
- **Security:** Row-level security via tenant_id filtering at ORM level, HTTPS enforcement, input validation on file uploads, rate limiting on API endpoints

---

## Epic List

### Epic 1: Foundation & Authentication Infrastructure

**Goal:** Establish the foundational project setup, repository structure, authentication system, and basic user management to enable secure multi-tenant access for all subsequent features.

### Epic 2: Document Upload & Processing Pipeline

**Goal:** Enable users to upload business documents (PDF, XLSX, DOCX), process them into embeddings using the Python AI worker, and store them securely in PostgreSQL with pgvector, maintaining strict tenant isolation.

### Epic 3: RAG-Powered Strategic Chat Interface

**Goal:** Deliver the core strategic chat experience where users ask business questions and receive structured AI responses (Options + Recommendation + Action Plan) grounded in their uploaded documents with verifiable citations.

### Epic 4: Multi-language Support & Landing Page

**Goal:** Implement Spanish/English language support across the application and create a professional landing page that communicates value proposition and drives user registration.

### Epic 5: Subscription Management & Access Control

**Goal:** Implement manual subscription management system with admin controls to activate/deactivate user accounts and enforce chat access based on subscription status.

---

## Epic 1: Foundation & Authentication Infrastructure

**Goal:** Establish the foundational monorepo structure with Next.js frontend, NestJS API backend, and Python AI worker. Implement secure authentication (email/password with JWT), user registration/login flows, and basic user profile management with multi-tenant isolation (`tenant_id` assignment). This epic delivers a deployable skeleton app with a working health-check endpoint and authentication system, setting the stage for all subsequent features.

### Story 1.1: Initialize Monorepo Structure with Next.js, NestJS, and Python Services

As a developer,
I want to set up the monorepo project structure with all required services and configurations,
so that the team has a solid foundation to build features upon.

#### Acceptance Criteria

1. Monorepo is initialized with `/apps/web` (Next.js 15+), `/apps/api` (NestJS), `/apps/ai-worker` (Python), and `/packages/shared` structure
2. Next.js app is created using `npx create-next-app@latest` with App Router, TypeScript, Tailwind CSS
3. NestJS app is created using `nest new api` with TypeScript configuration
4. Python environment is set up with virtual env, LangChain, SQLAlchemy, and required dependencies
5. Git repository is initialized with `.gitignore` configured for Node.js, Python, and environment files
6. README.md documents the repo structure, setup instructions, and how to run each service locally
7. Docker Compose configuration exists for local development (PostgreSQL + pgvector container)
8. Each service has a basic health-check endpoint (`/health` or `/api/health`) that returns 200 OK

### Story 1.2: Configure PostgreSQL with pgvector and Database Schemas

As a developer,
I want to set up PostgreSQL with pgvector extension and define core database schemas,
so that we can store user data, documents, and embeddings with tenant isolation.

#### Acceptance Criteria

1. PostgreSQL 15+ is running locally via Docker Compose with pgvector extension installed
2. Prisma schema is defined for NestJS with models: User (id, email, password_hash, name, tenant_id, created_at), Tenant (id, company_name, created_at), Session (id, user_id, token, expires_at)
3. SQLAlchemy models are defined for Python with: Document (id, tenant_id, filename, file_type, upload_date, processing_status), DocumentChunk (id, document_id, tenant_id, content, embedding vector(3072), metadata)
4. Database migration is successfully applied using `prisma migrate dev`
5. All tables include `tenant_id` foreign key constraint for multi-tenant isolation
6. Vector index is created on DocumentChunk.embedding column for efficient similarity search
7. Database connection is verified from both NestJS (via Prisma) and Python (via SQLAlchemy)

### Story 1.3: Implement User Registration with Email/Password and Tenant Assignment

As a SME executive,
I want to register for an account with my email and password,
so that I can create a secure account to access the platform.

#### Acceptance Criteria

1. POST `/api/auth/register` endpoint accepts email, password, name, company_name in request body
2. Email validation ensures proper format and uniqueness (returns 400 if email already exists)
3. Password is hashed using bcrypt (salt rounds: 10) before storage
4. New Tenant record is created with company_name, new User record is created with tenant_id reference
5. Response returns sanitized user object (excludes password_hash) and JWT token with 7-day expiration
6. JWT payload includes user_id, tenant_id, email for downstream authorization
7. Error handling returns appropriate status codes: 400 for validation errors, 500 for server errors
8. Registration flow is manually tested: user can register and receive valid JWT token

### Story 1.4: Implement User Login with JWT Token Generation

As a registered user,
I want to log in with my email and password,
so that I can access my account and the platform features.

#### Acceptance Criteria

1. POST `/api/auth/login` endpoint accepts email and password in request body
2. User is retrieved from database by email, password is verified using bcrypt comparison
3. Login fails with 401 Unauthorized if email not found or password incorrect
4. On successful login, JWT token is generated with same payload structure as registration (user_id, tenant_id, email)
5. Response returns user object (without password_hash) and JWT token
6. JWT token is signed with environment variable `JWT_SECRET` and expires in 7 days
7. Session record is created in database with user_id, token hash, and expiration timestamp
8. Login flow is manually tested: existing user can log in and receive valid token

### Story 1.5: Implement JWT Authentication Middleware and Protected Routes

As a developer,
I want to secure API routes with JWT authentication middleware,
so that only authenticated users can access protected resources.

#### Acceptance Criteria

1. NestJS authentication guard is implemented using Passport.js JWT strategy
2. Guard validates JWT token from Authorization header (Bearer token format)
3. Guard decodes JWT and attaches user object (user_id, tenant_id, email) to request context
4. Protected routes return 401 Unauthorized if token is missing, invalid, or expired
5. Test endpoint GET `/api/user/profile` is protected and returns current user data when authenticated
6. Middleware verifies token signature and expiration using `JWT_SECRET`
7. Manual testing confirms: requests without token receive 401, requests with valid token receive 200 and user data
8. Unit tests verify authentication guard behavior with valid/invalid/expired tokens

### Story 1.6: Build Basic Next.js Frontend with Login/Registration Forms

As a user,
I want to access login and registration forms in the web interface,
so that I can authenticate and access the platform.

#### Acceptance Criteria

1. Next.js page `/login` renders login form with email and password inputs using shadcn/ui components
2. Next.js page `/register` renders registration form with email, password, name, company_name inputs
3. Login form submission calls POST `/api/auth/login`, stores JWT token in localStorage or httpOnly cookie
4. Registration form submission calls POST `/api/auth/register`, stores JWT token on success
5. Client-side validation displays errors for invalid email format, empty required fields
6. Successful authentication redirects user to `/dashboard` placeholder page
7. Authentication errors (401, 400) display user-friendly error messages in the form
8. Forms are styled with shadcn/ui (Button, Input, Form components) matching professional aesthetic
9. Manual testing: user can successfully register → login → reach authenticated dashboard page

### Story 1.7: Implement User Profile Management and Display

As an authenticated user,
I want to view and update my basic profile information,
so that I can keep my account details current.

#### Acceptance Criteria

1. GET `/api/user/profile` endpoint returns current user's profile (id, email, name, tenant_id, company_name from joined Tenant table)
2. PUT `/api/user/profile` endpoint accepts name updates (email and tenant_id are immutable)
3. Profile update validates input and returns 400 for invalid data
4. Next.js `/profile` page displays user profile data fetched from API
5. Profile page includes editable form for name field with Save button
6. Profile displays read-only fields: email, company name, account creation date
7. JWT token from localStorage/cookie is included in API request headers
8. Successful profile update shows success message, failed update shows error
9. Manual testing: authenticated user can view profile, update name, see changes reflected

---

## Epic 2: Document Upload & Processing Pipeline

**Goal:** Enable users to upload business documents (PDF, XLSX, DOCX) through a web interface, process them using the Python AI worker (text extraction, chunking, embedding generation with OpenAI text-embedding-3-large), and store embeddings in PostgreSQL with pgvector. Display upload progress and processing status in real-time. All documents are strictly isolated by tenant_id to ensure multi-tenant security.

### Story 2.1: Build Document Upload UI with File Selection and Validation

As a user,
I want to select and upload business documents from my computer,
so that the AI can analyze them for strategic recommendations.

#### Acceptance Criteria

1. Next.js `/documents` page displays document upload interface with drag-and-drop zone (using shadcn/ui components)
2. File input accepts PDF, XLSX, DOCX file types only (enforced in file picker and validation)
3. Client-side validation rejects files larger than 10MB, displays error message
4. Client-side validation rejects unsupported file types, displays error message
5. Selected files display in a list with filename, size, and type before upload
6. Upload button is disabled until at least one valid file is selected
7. Multiple files can be selected and uploaded in a single batch
8. UI displays professional styling consistent with shadcn/ui design system

### Story 2.2: Implement File Upload API Endpoint with Tenant Isolation

As a backend system,
I want to receive uploaded documents via API and store them with tenant isolation,
so that each company's documents are securely separated.

#### Acceptance Criteria

1. POST `/api/documents/upload` endpoint accepts multipart/form-data file uploads
2. Endpoint is protected by JWT authentication middleware (requires valid token)
3. File type validation confirms uploaded file is PDF, XLSX, or DOCX (checks MIME type and file extension)
4. File size validation rejects files over 10MB with 400 Bad Request
5. Files are stored in local filesystem at `/uploads/{tenant_id}/{filename}` with unique naming (UUID prefix)
6. Document metadata record is created in database with tenant_id from JWT, filename, file_type, upload_date, processing_status='pending'
7. API response returns document ID, filename, upload status, and timestamp
8. Error responses return appropriate codes: 400 for validation, 401 for auth, 500 for storage errors
9. Manual testing: authenticated user can upload valid PDF, XLSX, DOCX files successfully

### Story 2.3: Display Document Upload Progress and Status

As a user,
I want to see real-time upload progress and processing status,
so that I know when my documents are ready for use.

#### Acceptance Criteria

1. Upload progress bar displays percentage completion during file upload using browser upload progress events
2. After upload completes, UI displays processing status: 'pending', 'processing', 'completed', 'failed'
3. Document list on `/documents` page polls GET `/api/documents` endpoint every 3 seconds to refresh status
4. Each document in list displays: filename, upload date, processing status badge (colored by status)
5. Status badge uses shadcn/ui Badge component with distinct colors: gray (pending), blue (processing), green (completed), red (failed)
6. If processing fails, error message is displayed with document in list
7. Upload button is re-enabled after upload completes (success or failure)
8. Manual testing: user uploads document, sees progress bar, sees status update from pending → processing → completed

### Story 2.4: Build Python Service for PDF Text Extraction and Chunking

As a Python AI worker,
I want to extract text from uploaded PDFs and split them into chunks,
so that documents can be processed for semantic search.

#### Acceptance Criteria

1. Python service has endpoint POST `/ai/process-document` that accepts document_id, tenant_id, file_path
2. Service uses LangChain's PyPDFLoader to extract text from PDF files
3. Extracted text is split into chunks using RecursiveCharacterTextSplitter with chunk_size=1000, chunk_overlap=200
4. Each chunk is stored in DocumentChunk table with: document_id, tenant_id, content (text), chunk_index, metadata (page number if available)
5. Processing updates Document.processing_status to 'processing' at start, 'completed' on success, 'failed' on error
6. Errors during extraction or chunking are logged and return 500 with error details
7. Service verifies tenant_id matches Document.tenant_id before processing (security check)
8. Unit test: PDF file is successfully chunked into expected number of chunks with correct content

### Story 2.5: Implement DOCX and XLSX Text Extraction

As a Python AI worker,
I want to extract text from DOCX and XLSX files,
so that all supported document types can be processed.

#### Acceptance Criteria

1. Python service uses LangChain's Docx2txtLoader for DOCX text extraction
2. Python service uses LangChain's UnstructuredExcelLoader or pandas for XLSX text extraction (extracting cell values as text)
3. DOCX and XLSX documents are chunked using the same RecursiveCharacterTextSplitter parameters as PDFs (1000/200)
4. Extracted chunks from DOCX/XLSX are stored in DocumentChunk table with proper tenant_id isolation
5. Processing handles errors gracefully for corrupted or password-protected files (status='failed', error logged)
6. Metadata includes file type (DOCX/XLSX) and sheet name for XLSX files
7. Unit test: DOCX file extracts text correctly, XLSX file extracts cell content correctly
8. Manual test: user uploads DOCX and XLSX, both process to 'completed' status

### Story 2.6: Generate Embeddings for Document Chunks Using OpenAI

As a Python AI worker,
I want to generate vector embeddings for each document chunk,
so that semantic search can retrieve relevant content.

#### Acceptance Criteria

1. Python service calls OpenAI Embeddings API with model `text-embedding-3-large` for each chunk
2. Embedding vectors (3072 dimensions) are stored in DocumentChunk.embedding column (pgvector type)
3. Embeddings are generated in batches to optimize API usage (batch size: 10-20 chunks)
4. OpenAI API key is loaded from environment variable `OPENAI_API_KEY`
5. API errors (rate limits, authentication failures) are caught and logged, processing status set to 'failed'
6. Successful embedding generation updates Document.processing_status to 'completed'
7. Database query verifies embeddings are correctly stored as vector(3072) type
8. Integration test: end-to-end document upload → text extraction → chunking → embedding generation completes successfully

### Story 2.7: Integrate NestJS API with Python AI Worker for Document Processing

As the NestJS API,
I want to trigger Python AI worker to process uploaded documents,
so that embeddings are generated automatically after upload.

#### Acceptance Criteria

1. After file upload, NestJS sends HTTP POST request to Python service `/ai/process-document` with document_id, tenant_id, file_path
2. NestJS handles async processing—does not wait for Python service to complete (returns 202 Accepted to client immediately)
3. Python service URL is configured via environment variable `AI_WORKER_URL`
4. NestJS logs success/failure of Python service request initiation
5. If Python service is unreachable, document status remains 'pending' and error is logged (does not block upload response)
6. GET `/api/documents` endpoint returns updated processing status from database (populated by Python worker)
7. Integration test: upload document via NestJS → Python worker receives request → embeddings generated → status updates to 'completed'
8. Manual test: upload document, verify status progresses through pending → processing → completed within 2 minutes

### Story 2.8: Display Uploaded Documents List with Processing Status

As a user,
I want to see all my uploaded documents with their processing status,
so that I know which documents are ready for AI queries.

#### Acceptance Criteria

1. `/documents` page displays table/list of all documents for authenticated user's tenant
2. GET `/api/documents` endpoint returns documents filtered by tenant_id from JWT (strict isolation)
3. Each document row shows: filename, file type icon (PDF/DOCX/XLSX), upload date, processing status badge
4. Documents are sorted by upload date (most recent first)
5. Processing status updates automatically via polling (every 3 seconds) without page reload
6. Completed documents display checkmark icon, failed documents display error icon with tooltip
7. Empty state shows helpful message: "No documents uploaded yet. Upload your first document to get started."
8. Manual test: user sees their uploaded documents, cannot see documents from other tenants, status updates in real-time

---

## Epic 3: RAG-Powered Strategic Chat Interface

**Goal:** Deliver the core strategic chat experience using AI SDK Elements for optimized UI patterns. Users ask business questions in a conversational interface, the system retrieves relevant document chunks via semantic search, and GPT-5 generates structured responses (Options + Recommendation + Action Plan) with verifiable citations. Responses stream in real-time, and chat history is persisted with tenant isolation.

### Story 3.1: Build Chat Interface UI with AI SDK Elements

As a user,
I want to access a chat interface to ask strategic business questions,
so that I can get AI-powered recommendations based on my documents.

#### Acceptance Criteria

1. Next.js `/chat` page implements chat UI using AI SDK's `useChat` hook from `ai/react`
2. Chat interface uses shadcn/ui components for layout (Card, ScrollArea for messages, Input for text entry)
3. AI SDK Elements `Message` component is used for rendering chat messages with proper formatting
4. Message list displays user messages and AI responses in conversation format (user right-aligned, AI left-aligned)
5. Text input field at bottom with Send button (disabled when no text entered)
6. Chat container auto-scrolls to latest message when new message arrives
7. Loading indicator displays while waiting for AI response
8. Empty state shows: "Ask a strategic question about your business" when no messages exist
9. UI is responsive and matches professional shadcn/ui design aesthetic

### Story 3.2: Implement Chat Message Persistence with Tenant Isolation

As the backend system,
I want to persist chat messages in the database with tenant isolation,
so that conversation history is saved and secure.

#### Acceptance Criteria

1. Database schema includes ChatSession (id, tenant_id, user_id, created_at) and ChatMessage (id, session_id, role, content, created_at, citations jsonb)
2. POST `/api/chat/sessions` endpoint creates new chat session for authenticated user with tenant_id
3. POST `/api/chat/messages` endpoint accepts session_id, role ('user' or 'assistant'), content, optional citations array
4. Message creation validates session belongs to authenticated user's tenant (tenant_id match)
5. GET `/api/chat/sessions/:id/messages` returns all messages for session, filtered by tenant_id for security
6. Messages are ordered by created_at ascending (chronological conversation order)
7. Citations are stored as JSONB array: [{document_id, document_name, chunk_content, relevance_score}]
8. API returns 403 Forbidden if user attempts to access another tenant's chat session
9. Integration test: create session → add user message → add assistant message → retrieve messages successfully

### Story 3.3: Implement Semantic Search for Document Retrieval

As the Python AI worker,
I want to perform semantic search on document embeddings,
so that relevant chunks are retrieved for user queries.

#### Acceptance Criteria

1. Python service endpoint POST `/ai/retrieve` accepts query_text, tenant_id, top_k (default 5)
2. Service generates query embedding using OpenAI text-embedding-3-large model
3. pgvector cosine similarity search finds top_k most similar chunks filtered by tenant_id
4. SQL query uses `<=>` operator for cosine distance with ORDER BY distance ASC LIMIT top_k
5. Response returns array of chunks: [{chunk_id, document_id, document_name, content, similarity_score}]
6. Retrieval precision is tested: for known query, relevant chunks appear in top 5 results >70% of test cases
7. Empty results return empty array (not error) if no documents exist for tenant
8. Integration test: upload document with known content → query for that content → verify chunk is retrieved in top results

### Story 3.4: Build Prompt Template for Structured Strategic Responses

As the Python AI worker,
I want to use a prompt template that generates structured strategic responses,
so that AI outputs follow consistent format with options, recommendation, and action plan.

#### Acceptance Criteria

1. Prompt template instructs LLM to respond in structured format with three sections: "Options", "Recommendation", "Action Plan"
2. Template includes retrieved document context (top 5 chunks) as part of system message
3. Template emphasizes grounding responses in provided document context with citations
4. Template specifies response language matches user's selected language (Spanish or English)
5. Template includes example output format to guide LLM structure
6. Prompt is stored in Python codebase as reusable template with variable placeholders: {context}, {query}, {language}
7. Unit test: template renders correctly with sample context, query, and language inputs
8. Manual validation: test prompt with GPT-5 generates responses in expected three-section structure

### Story 3.5: Implement LLM Response Generation with Citations

As the Python AI worker,
I want to generate strategic AI responses using GPT-5 with citations to source documents,
so that recommendations are grounded and verifiable.

#### Acceptance Criteria

1. Python service endpoint POST `/ai/generate` accepts query_text, tenant_id, language, session_id
2. Service retrieves top 5 relevant chunks using semantic search (calls internal retrieve function)
3. Service constructs prompt using template with retrieved context and user query
4. Service calls OpenAI Chat Completions API with model `gpt-5`, temperature 0.7
5. LLM response is parsed to extract structured sections: Options, Recommendation, Action Plan
6. Citations array is constructed from retrieved chunks: [{document_id, document_name, chunk_content}]
7. Response returns: {response_text, citations, session_id}
8. Response and citations are saved to database via ChatMessage record
9. Integration test: send query → retrieve chunks → generate response → verify response structure and citations present

### Story 3.6: Implement Streaming Responses with AI SDK

As a user,
I want to see AI responses stream in real-time as they're generated,
so that I get immediate feedback and engagement during chat.

#### Acceptance Criteria

1. NestJS endpoint POST `/api/chat/stream` uses AI SDK's `streamText` function for streaming LLM responses
2. Endpoint calls Python service to retrieve relevant chunks and construct prompt
3. Endpoint streams OpenAI GPT-5 response chunks to client using Server-Sent Events (SSE) or AI SDK's streaming protocol
4. Frontend `useChat` hook automatically handles streaming chunks and updates UI incrementally
5. AI SDK's `Message` component renders streaming text with proper markdown formatting
6. Citations are included in final streamed message metadata
7. Streaming completes with full message saved to database (content + citations)
8. Error during streaming displays error message in chat UI and stops stream
9. Manual test: send chat message → see response appear word-by-word in real-time → verify complete message saved with citations

### Story 3.7: Display Citations with Clickable Document References

As a user,
I want to see citations displayed with each AI response and click them to view source documents,
so that I can verify the reasoning behind recommendations.

#### Acceptance Criteria

1. AI SDK Elements or custom citation component displays citations below each assistant message
2. Each citation shows: document name, snippet of referenced chunk content (truncated to 100 chars)
3. Citations are clickable and open document viewer modal/panel showing full chunk context
4. Citation component uses shadcn/ui Card or Badge styling with distinct visual indicator (icon, color)
5. Citations are numbered [1], [2], [3] corresponding to references in response text (if LLM includes numbers)
6. Document viewer modal displays full chunk content with highlighting of relevant section
7. Multiple citations are displayed as a list below the message, not inline (for clarity)
8. Manual test: AI response includes citations → citations display correctly → clicking citation opens document viewer with correct content

### Story 3.8: Integrate Frontend Chat with Backend Streaming API

As the system,
I want the frontend chat to communicate with backend streaming API seamlessly,
so that users have a smooth conversational experience.

#### Acceptance Criteria

1. Frontend `useChat` hook is configured with API endpoint `/api/chat/stream`
2. User message submission triggers POST request with message text, session_id, language preference
3. JWT token is included in request headers for authentication
4. Backend validates tenant_id and session_id match before processing
5. Streaming response is received and displayed incrementally in chat UI
6. After response completes, both user message and assistant response are persisted in database
7. Chat history is loaded from GET `/api/chat/sessions/:id/messages` on page load
8. Error handling displays user-friendly message if API fails or streaming is interrupted
9. Integration test: full flow from user input → API call → streaming response → message persistence → UI update
10. Manual test: user sends message, sees streaming response, refreshes page, sees conversation history intact

---

## Epic 4: Multi-language Support & Landing Page

**Goal:** Implement Spanish and English language support across the entire application using Next.js i18n, allowing users to switch languages seamlessly. Create a professional, bilingual landing page that communicates the value proposition, includes demo content, and drives user registration.

### Story 4.1: Configure Next.js Internationalization (i18n) for Spanish and English

As a developer,
I want to set up i18n infrastructure in Next.js,
so that the application supports Spanish and English languages.

#### Acceptance Criteria

1. next-intl or next-i18next package is installed and configured in Next.js app
2. Locale configuration defines 'es' (Spanish) and 'en' (English) as supported languages
3. Default locale is set to 'es' (Spanish as primary market)
4. Translation files are organized: `/locales/es.json` and `/locales/en.json`
5. App Router middleware is configured to detect and set locale from URL path or user preference
6. Locale switching updates URL path (e.g., `/es/chat` and `/en/chat`) or uses cookie/localStorage
7. Configuration is documented in README with instructions for adding new translations
8. Test pages confirm i18n is working: text changes when switching between `/es/` and `/en/` routes

### Story 4.2: Translate Core UI Components and Pages

As a user,
I want to see the interface in my preferred language (Spanish or English),
so that I can use the application comfortably.

#### Acceptance Criteria

1. All UI text in authentication pages (login, register) is translatable via i18n keys
2. Document upload page (`/documents`) labels, buttons, and messages are translated
3. Chat interface (`/chat`) input placeholders, buttons, and UI text are translated
4. Profile page (`/profile`) labels and form fields are translated
5. Navigation menu items are translated
6. Error messages and validation text are translated for both languages
7. Date formats are localized (Spanish: DD/MM/YYYY, English: MM/DD/YYYY or locale-specific)
8. Translation keys follow consistent naming convention: `page.section.element` (e.g., `chat.input.placeholder`)
9. Manual test: switch language using language selector → all UI text updates correctly

### Story 4.3: Implement Language Selector Component

As a user,
I want to switch between Spanish and English using a language selector,
so that I can use the app in my preferred language.

#### Acceptance Criteria

1. Language selector component is built using shadcn/ui Select or DropdownMenu
2. Selector displays current language with flag icon or language code (ES/EN)
3. Selector is placed in application header/navbar for easy access on all pages
4. Clicking selector shows dropdown with Spanish and English options
5. Selecting language updates locale in URL path, cookie, or localStorage
6. Page content updates to new language without full page reload (client-side transition)
7. Language preference persists across sessions (stored in cookie or localStorage)
8. Language selector is accessible via keyboard navigation
9. Manual test: select language → UI updates → refresh page → language preference persists

### Story 4.4: Configure LLM to Respond in User's Selected Language

As a user,
I want the AI to respond in my selected language (Spanish or English),
so that recommendations are in a language I understand.

#### Acceptance Criteria

1. Language preference is stored in user session or passed with each chat API request
2. POST `/api/chat/stream` endpoint accepts `language` parameter ('es' or 'en')
3. Python AI worker receives language parameter and includes it in LLM prompt template
4. Prompt template instructs GPT-5 to respond in specified language: "Respond in Spanish" or "Respond in English"
5. LLM responses are validated to be in requested language (manual testing)
6. If language not specified, defaults to Spanish (primary market)
7. Citations remain in original document language (not translated), but AI commentary is in user's language
8. Integration test: send query with language='es' → response is in Spanish; send with language='en' → response is in English

### Story 4.5: Build Professional Landing Page with Value Proposition

As a potential user,
I want to visit a landing page that clearly explains the product value,
so that I understand what the platform offers and can decide to sign up.

#### Acceptance Criteria

1. Landing page route `/` (or `/es` and `/en`) displays professional hero section with headline and subheadline
2. Hero section includes clear value proposition: "AI Executive Assistant for SMEs - Strategic recommendations grounded in your business documents"
3. Call-to-action (CTA) button prominently displayed: "Start Free Trial" or "Get Started" linking to `/register`
4. Page uses shadcn/ui components for consistent, polished design (Button, Card, Typography)
5. Hero section includes visual element: demo screenshot, product illustration, or placeholder for demo video
6. Page is responsive: looks professional on desktop, tablet, and mobile
7. Landing page uses Tailwind CSS with professional color scheme (blues/grays suggesting trust and intelligence)
8. Manual test: landing page loads quickly, CTA button links to registration, design matches shadcn/ui quality

### Story 4.6: Add Features Section and Social Proof to Landing Page

As a potential user,
I want to see key features and benefits explained on the landing page,
so that I understand how the platform will help my business.

#### Acceptance Criteria

1. Features section displays 3-4 key product benefits with icons and descriptions
2. Features include: "Document Intelligence" (upload and analyze docs), "Strategic Recommendations" (structured AI responses), "Verifiable Citations" (grounded in your data), "Multi-language" (Spanish/English)
3. Each feature uses shadcn/ui Card component with icon, title, and 2-3 sentence description
4. Social proof section includes placeholder testimonials or "Trusted by Spanish SMEs" messaging (real testimonials post-pilot)
5. Features section is responsive with grid layout (2 columns desktop, 1 column mobile)
6. Content is translated for both Spanish and English landing pages
7. Visual hierarchy guides user eye flow: Hero → Features → Social Proof → CTA
8. Manual test: features are clearly presented, content is persuasive and easy to scan

### Story 4.7: Add Demo Video or Screenshots to Landing Page

As a potential user,
I want to see a demo video or screenshots of the platform,
so that I can visualize how it works before signing up.

#### Acceptance Criteria

1. Demo section includes embedded video player (YouTube/Vimeo embed) or carousel of product screenshots
2. If screenshots: minimum 3 screens showing document upload, chat interface, and citations display
3. Screenshots use actual product UI (or high-fidelity mocks) to accurately represent features
4. Video (if used) is 60-90 seconds explaining core workflow: upload docs → ask question → get recommendations with citations
5. Demo section is placed between hero and features sections for optimal engagement
6. Video/screenshots are optimized for web (lazy loading, compressed images)
7. Demo section includes caption: "See how [Product Name] helps SMEs make strategic decisions"
8. Manual test: demo content loads correctly, video plays (if used), screenshots are clear and representative

### Story 4.8: Implement Bilingual Landing Page Content

As a potential user,
I want the landing page content to be available in Spanish and English,
so that I can read it in my preferred language.

#### Acceptance Criteria

1. Landing page content (hero, features, CTA) is fully translated using i18n
2. `/es` route displays Spanish landing page, `/en` route displays English landing page
3. Default route `/` redirects to `/es` (Spanish default for target market)
4. Language selector in header allows switching between Spanish and English landing pages
5. Meta tags (title, description) are translated for SEO in both languages
6. Translation quality is reviewed: Spanish is natural and culturally appropriate for Spanish SME audience
7. All CTAs, buttons, and links are translated consistently
8. Manual test: visit `/es` → content is in Spanish; visit `/en` → content is in English; language selector works correctly

---

## Epic 5: Subscription Management & Access Control

**Goal:** Implement a manual subscription management system where administrators can activate or deactivate user accounts via API endpoints. Enforce subscription-based access control: users with inactive subscriptions cannot access the chat interface. This MVP approach avoids payment gateway integration complexity while enabling controlled pilot user onboarding and revenue validation.

### Story 5.1: Add Subscription Status Field to User Model

As a developer,
I want to add subscription_status to the User model,
so that we can track and enforce subscription state per user.

#### Acceptance Criteria

1. Prisma schema User model includes `subscription_status` enum field with values: 'active', 'inactive', 'trial'
2. Database migration adds `subscription_status` column with default value 'inactive'
3. User registration sets `subscription_status` to 'trial' by default (7-day trial period assumption)
4. User model includes `subscription_expires_at` timestamp field for trial/subscription expiration tracking
5. GET `/api/user/profile` endpoint returns subscription_status and subscription_expires_at in response
6. Database query confirms new users have subscription_status='trial' after registration
7. Migration is reversible (down migration removes column cleanly)
8. Manual test: register new user → verify subscription_status='trial' in database and API response

### Story 5.2: Create Admin API Endpoints for Subscription Management

As an administrator,
I want API endpoints to manually activate or deactivate user subscriptions,
so that I can control access for pilot users and paying customers.

#### Acceptance Criteria

1. POST `/api/admin/users/:userId/activate` endpoint sets subscription_status='active' and subscription_expires_at=null (unlimited)
2. POST `/api/admin/users/:userId/deactivate` endpoint sets subscription_status='inactive'
3. POST `/api/admin/users/:userId/set-trial` endpoint sets subscription_status='trial' and subscription_expires_at to 7 days from now
4. Admin endpoints are protected by admin authorization middleware (checks user role or admin API key)
5. Endpoints return updated user object with new subscription_status
6. Endpoints return 404 if userId not found, 403 if requester is not admin
7. Admin actions are logged (user_id, action, timestamp, admin_id) for audit trail
8. Integration test: call activate endpoint → user subscription_status updates to 'active' in database
9. Manual test: use curl or Postman to activate/deactivate test user accounts successfully

### Story 5.3: Implement Subscription-Based Access Control for Chat

As the system,
I want to block chat access for users with inactive subscriptions,
so that only active/trial users can use the strategic chat feature.

#### Acceptance Criteria

1. POST `/api/chat/sessions` endpoint checks user's subscription_status before creating session
2. Endpoint returns 403 Forbidden with message "Subscription required" if status is 'inactive'
3. Endpoint allows access if status is 'active' or 'trial'
4. For 'trial' users, endpoint checks if subscription_expires_at is in the past → returns 403 if expired
5. POST `/api/chat/stream` endpoint performs same subscription check before processing messages
6. Subscription check is implemented as reusable middleware or guard (DRY principle)
7. Frontend chat page displays subscription error message if API returns 403 subscription error
8. Integration test: inactive user attempts to create chat session → receives 403 error
9. Manual test: deactivate user → attempt to use chat → access denied; activate user → chat works

### Story 5.4: Display Subscription Status and Upgrade Prompt in UI

As a user,
I want to see my subscription status in the app,
so that I understand my access level and when I need to upgrade.

#### Acceptance Criteria

1. User profile page (`/profile`) displays subscription status badge: 'Active', 'Trial', or 'Inactive'
2. Badge uses shadcn/ui Badge component with color coding: green (active), blue (trial), red (inactive)
3. For trial users, display countdown: "Trial expires in X days" calculated from subscription_expires_at
4. If subscription is inactive, profile shows message: "Your subscription is inactive. Contact us to activate."
5. Chat page (`/chat`) displays banner if user is on trial: "You're on a trial. X days remaining."
6. If user attempts to access chat with inactive subscription, redirect to profile with error message
7. Subscription status updates are fetched from `/api/user/profile` on page load
8. Manual test: trial user sees trial countdown; inactive user sees inactive message and cannot access chat; active user has full access

### Story 5.5: Implement Trial Expiration Check and Auto-Deactivation

As the system,
I want to automatically check trial expiration and deactivate expired trials,
so that access control is enforced without manual intervention.

#### Acceptance Criteria

1. Scheduled job or middleware checks if trial users have passed subscription_expires_at timestamp
2. Expired trial users have subscription_status automatically updated to 'inactive'
3. Check runs on each authenticated request (middleware) or via scheduled cron job (every hour)
4. Expired users receive 403 error on next chat request with message "Trial expired"
5. Trial expiration is logged: user_id, expiration_date, timestamp of deactivation
6. GET `/api/user/profile` reflects updated subscription_status='inactive' for expired trials
7. Manual override: admin can extend trial by calling set-trial endpoint with new expiration date
8. Integration test: create user with trial_expires_at in past → next API request sets status to 'inactive'
9. Manual test: create trial user with 1-minute expiration → wait 1 minute → verify auto-deactivation and chat access denied

### Story 5.6: Create Admin Documentation for Manual Subscription Management

As an administrator,
I want documentation on how to manage user subscriptions manually,
so that I can onboard pilot users and manage accounts during MVP phase.

#### Acceptance Criteria

1. Documentation file (README or `/docs/admin-guide.md`) explains manual subscription management process
2. Document includes API endpoint descriptions: activate, deactivate, set-trial with example curl commands
3. Document explains how to obtain admin API key or authenticate as admin user
4. Document provides workflow for pilot user onboarding: register → admin activates → user has full access
5. Document includes troubleshooting: how to check subscription status, extend trials, handle errors
6. Example curl commands are tested and work correctly (copy-paste ready)
7. Document notes security: admin endpoints must be protected, API keys should not be committed to Git
8. Manual test: follow documentation to activate a test user → verify process works as documented

---

## Checklist Results Report

_This section will be populated after running the pm-checklist to validate PRD completeness, consistency, and quality._

---

## Next Steps

### UX Expert Prompt

Review this PRD and create detailed UI/UX specifications for the AI Executive Assistant platform. Focus on:
- Detailed wireframes for document upload, chat interface, and citation display patterns
- AI SDK Elements integration patterns for optimal chat streaming experience
- Accessibility compliance (WCAG AA) implementation guidance
- Spanish/English bilingual design considerations
- Professional shadcn/ui component usage and theming

Use this PRD as the requirements foundation and refer to the original project brief (`docs/brief.md`) for additional context.

### Architect Prompt

Review this PRD and create the technical architecture document for the AI Executive Assistant platform. Focus on:
- Detailed system architecture for hybrid microservices (NestJS + Python AI worker)
- Database schema design with tenant isolation strategy (PostgreSQL + pgvector)
- RAG pipeline architecture (LangChain integration, embedding strategy, retrieval optimization)
- API contract specifications between NestJS and Python services
- Security architecture for multi-tenant data isolation
- Deployment architecture (Docker Compose for MVP, Kubernetes path for scale)

Use this PRD as the requirements source and refer to the project brief (`docs/brief.md`) for technology stack preferences and Context7 documentation IDs.

---

**Document Version:** 1.0
**Created:** 2025-10-02
**Author:** John (PM Agent)
**Status:** Draft for Review