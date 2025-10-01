# Project Brief: Asistente Ejecutivo de IA para PYMEs

---

## Executive Summary

**Asistente Ejecutivo de IA para PYMEs** is a SaaS platform that provides strategic reasoning and decision-making support to small and medium enterprises (SMEs) through an AI-powered conversational interface. The platform analyzes company-specific documents to deliver contextualized strategic insights, recommendations, and action plans.

**Problem:** Spanish SMEs lack access to affordable executive-level strategic advisory that understands their specific business context and documents.

**Target Market:** Spanish-speaking SMEs (PYMEs) seeking strategic decision support without hiring expensive consultants.

**Value Proposition:** RAG-powered AI assistant that provides strategic reasoning grounded in the company's own internal documents, delivering structured responses with options, recommendations, and actionable mini-plans.

---

## Problem Statement

### Current State and Pain Points

Spanish SMEs face significant challenges in strategic decision-making:

- **Lack of affordable strategic advisory:** Hiring management consultants or executive advisors is cost-prohibitive for most SMEs
- **Limited context awareness:** Generic AI tools cannot provide recommendations tailored to specific company circumstances, culture, or historical decisions
- **Information fragmentation:** Critical business information is scattered across PDFs, spreadsheets, and documents without centralized intelligence
- **Decision paralysis:** Business owners struggle to synthesize multiple data points and perspectives when making strategic choices

### Impact of the Problem

Without proper strategic support, SMEs experience:
- Missed growth opportunities due to reactive vs. proactive decision-making
- Inconsistent strategy execution across the organization
- Difficulty validating business hypotheses before resource commitment
- Lost time searching through historical documents for relevant precedents

### Why Existing Solutions Fall Short

Current solutions are inadequate:
- **Generic AI chatbots** lack company-specific context and cannot reference internal documents
- **Business intelligence tools** focus on data visualization but don't provide strategic reasoning
- **Document management systems** store files but don't extract actionable insights
- **Consulting services** are expensive, slow, and don't scale for ongoing decision support

### Urgency and Importance

Post-pandemic digital transformation has created urgency:
- SMEs must make faster strategic decisions in volatile markets
- AI adoption is accelerating among competitors
- Early movers in AI-assisted strategy gain competitive advantages
- The technology foundation (LLMs, RAG) is mature enough for production use

---

## Proposed Solution

### Core Concept

An **AI Executive Assistant** that acts as an always-available strategic advisor, deeply familiar with the company's internal context through RAG (Retrieval-Augmented Generation) technology.

### How It Works

1. **Document Intelligence:** Companies upload their internal documents (business plans, financial reports, strategy documents, meeting notes)
2. **Contextual RAG:** Python-based AI engine processes documents into embeddings, enabling semantic search across company knowledge
3. **Strategic Reasoning:** LLM analyzes retrieved context and applies strategic frameworks to generate insights
4. **Structured Responses:** Every answer includes:
   - Multiple strategic options with trade-offs
   - Clear recommendation with rationale
   - Actionable mini-plan with next steps
   - **Citations to source documents** that support the reasoning

### Key Differentiators

- **Document-grounded reasoning:** Unlike generic AI, answers are backed by company's actual documents with verifiable citations
- **SME-optimized prompting:** Specialized prompt engineering designed for small business strategic challenges
- **Tenant isolation architecture:** Secure multi-tenant design ensuring complete data separation between companies
- **Hybrid microservices:** Python for AI speed + NestJS for web robustness, architected for future multi-agent expansion

### Why This Will Succeed

1. **Technology timing:** LLMs + RAG have reached production maturity
2. **Market gap:** No existing solution combines strategic reasoning + document grounding + SME affordability
3. **Rapid validation:** 4-week MVP timeline enables fast market feedback
4. **Scalable architecture:** Built for future expansion (multi-agent systems, advanced workflows)
5. **Developer acceleration:** Leveraging Claude Code, LangChain, and shadcn/ui for maximum velocity

### High-Level Vision

Transform how SMEs make strategic decisions by democratizing access to AI-powered executive reasoning that "knows" the company as well as a veteran advisor would.

---

## Target Users

### Primary User Segment: SME Business Owners & Executives (Spanish Market)

**Demographic/Firmographic Profile:**
- **Company size:** 10-250 employees
- **Geography:** Spain (initial market)
- **Industries:** Professional services, tech, retail, manufacturing
- **Decision-makers:** CEOs, Founders, General Managers, Strategy Directors
- **Language:** Spanish primary, English secondary
- **Tech savviness:** Comfortable with SaaS tools, curious about AI

**Current Behaviors and Workflows:**
- Make strategic decisions based on experience, intuition, and limited data analysis
- Maintain business information across Google Drive, Dropbox, local files
- Occasionally hire consultants for major decisions (expensive, infrequent)
- Use ChatGPT or similar for general questions but can't feed company context
- Struggle to get team alignment on strategic direction

**Specific Needs and Pain Points:**
- "I need a second opinion on this strategy, but consultants are too expensive"
- "I know we discussed this 6 months ago, but where is that document?"
- "I want AI to help, but it doesn't know anything about MY company"
- "I need to see the evidence behind recommendations, not just blind trust"

**Goals They're Trying to Achieve:**
- Make better strategic decisions faster
- Validate business hypotheses before committing resources
- Surface insights from historical documents and decisions
- Get structured analysis of complex business situations
- Build institutional memory that survives employee turnover

---

## Goals & Success Metrics

### Business Objectives

- **MVP Validation (4 weeks):** Launch functional RAG + Chat interface demonstrating core value proposition
- **Early Adopter Acquisition (Week 5-8):** Onboard 3-5 Spanish SMEs for pilot testing
- **Value Proposition Proof (Week 9-12):** Achieve 60%+ user satisfaction that AI recommendations are "useful" or "very useful"
- **Revenue Validation (Month 4):** Convert 2+ pilot users to paying customers with manual subscription activation

### User Success Metrics

- **Engagement:** Users ask average 10+ strategic questions per week
- **Document coverage:** Average company uploads 15+ documents within first month
- **Citation trust:** Users click through to source documents 40%+ of the time
- **Return usage:** 70%+ weekly active usage among onboarded companies
- **Recommendation quality:** 3.5+ star rating (out of 5) on response usefulness

### Key Performance Indicators (KPIs)

- **RAG Quality Score:** Retrieval precision >70% (relevant chunks in top 5 results)
- **Response Time:** Chat responses generated in <8 seconds (p95)
- **System Uptime:** 99%+ availability during business hours
- **Document Processing:** PDF/DOCX ingestion completes in <2 minutes per document
- **Data Isolation:** Zero cross-tenant data leakage incidents (security critical)

---

## MVP Scope

### Core Features (Must Have)

- **Document Upload & Processing:**
  - Accept PDF, XLSX, DOCX file formats via web interface
  - Python worker processes documents (chunking, embeddings)
  - Store in PostgreSQL + pgvector with strict tenant isolation (`tenant_id`)
  - Display upload progress and processing status

- **RAG-Powered Strategic Chat:**
  - Conversational interface using shadcn/ui components
  - Context retrieval from company-specific document embeddings
  - LLM generates structured responses (Options + Recommendation + Action Plan)
  - **Document citations** displayed with each response (clickable references)
  - Chat history persistence per user session

- **Multi-Language Support:**
  - Spanish and English UI using Next.js i18n
  - Language toggle in interface
  - LLM responds in user's selected language

- **Authentication & User Management:**
  - Email/password registration and login
  - Basic user profile management
  - Session management and JWT tokens
  - Company/tenant assignment during registration

- **Manual Subscription Management:**
  - Database field `subscription_status` (active/inactive)
  - Admin API endpoints to activate/deactivate accounts
  - Access control: block chat for inactive subscriptions
  - *No payment gateway integration in MVP*

- **Landing Page:**
  - Professional design using shadcn/ui (Lovable-tier quality)
  - Multi-language (ES/EN)
  - Clear value proposition and CTA
  - Demo video or screenshots

### Out of Scope for MVP

- Competitor benchmarking module (data complexity risk)
- Admin dashboard/panel (use API endpoints manually)
- Payment gateway integration (Stripe webhooks)
- Advanced multi-agent orchestration (LangGraph)
- Mobile native apps
- API for third-party integrations
- Advanced analytics dashboard
- Real-time collaborative features
- Document versioning and change tracking

### MVP Success Criteria

**The MVP is successful if:**
1. A Spanish SME can register, upload 10 documents, and receive strategic recommendations grounded in those documents within 30 minutes
2. Responses include verifiable citations to source material
3. The system maintains complete data isolation (no cross-tenant leakage)
4. 3+ pilot users confirm "this is more useful than generic ChatGPT for my business"
5. Technical foundation supports expansion to multi-agent architecture in Phase 2

---

## Post-MVP Vision

### Phase 2 Features (Weeks 5-12)

- **Automated Payment Integration:** Stripe integration with webhook handling for subscription lifecycle
- **Admin Panel:** Web-based dashboard to manage users, view usage analytics, and moderate content
- **Competitor Benchmarking:** Integration with Spanish Registro Mercantil data for competitive context
- **Enhanced Document Types:** Support for emails, Slack exports, CRM exports
- **Advanced Retrieval:** Hybrid search (semantic + keyword), re-ranking, query expansion
- **Conversation Memory:** Multi-session context retention and follow-up question handling

### Long-Term Vision (6-12 months)

- **Multi-Agent Orchestration:** LangGraph-based agent system for complex workflows:
  - Market research agent
  - Financial analysis agent
  - Strategic planning agent
  - Execution tracking agent
- **Proactive Insights:** AI surfaces recommendations without explicit queries
- **Integration Ecosystem:** Connect to Google Drive, Notion, Slack, accounting software
- **White-Label Capability:** Consultancies can deploy branded versions for clients
- **Industry Specialization:** Vertical-specific prompting and frameworks (tech startups, retail, professional services)

### Expansion Opportunities

- **Geographic:** Expand to LATAM Spanish-speaking markets (Mexico, Argentina, Colombia)
- **Enterprise Tier:** Larger companies (250-1000 employees) with advanced security/compliance
- **Partner Channel:** Reseller partnerships with business consultants and accelerators
- **API Product:** Embed strategic reasoning in other business software
- **Training/Workshops:** "AI-Assisted Strategy" courses for SME executives

---

## Technical Considerations

### Platform Requirements

- **Target Platforms:** Web (responsive desktop and tablet, mobile-friendly)
- **Browser/OS Support:** Modern browsers (Chrome, Firefox, Safari, Edge) - last 2 versions
- **Performance Requirements:**
  - Page load: <2s (First Contentful Paint)
  - Chat response: <8s (p95)
  - Document processing: <2min per PDF/DOCX
  - Concurrent users: Support 50+ simultaneous chat sessions

### Technology Preferences

**Frontend:**
- **Framework:** Next.js 14+ (App Router)
- **UI Components:** shadcn/ui (Radix UI primitives)
- **Utilities:** AI Elements library for AI-specific UI patterns
- **Styling:** Tailwind CSS
- **State Management:** React Context + Server Components
- **i18n:** next-intl or next-i18next

**Backend:**
- **API Gateway:** NestJS + TypeScript
- **Architecture:** Modular microservices (API layer + Python AI worker)
- **Authentication:** JWT tokens, Passport.js
- **Real-time:** WebSockets or Server-Sent Events for chat streaming
- **API Design:** RESTful + GraphQL consideration for future

**AI Engine (Python Microservice):**
- **RAG Framework:** LangChain (loaders, splitters, retrievers)
- **LLM Provider:** OpenAI GPT-4 (initial), Gemini (future consideration)
- **Embeddings:** OpenAI text-embedding-3 or Gemini embeddings
- **Agent Framework:** LangChain agents (basic), LangGraph (Phase 2)

**Database:**
- **Primary:** PostgreSQL 15+
- **Vector Store:** pgvector extension (same PostgreSQL instance)
- **ORM:** Prisma (NestJS) + SQLAlchemy (Python)
- **Caching:** Redis (future consideration for session/query cache)

**Hosting/Infrastructure:**
- **Deployment:** Docker containers, orchestrated via Docker Compose (MVP) or Kubernetes (future)
- **Cloud Provider:** DigitalOcean, AWS, or Vercel (Next.js) + Railway (backend) for rapid deployment
- **CI/CD:** GitHub Actions
- **Monitoring:** Basic logging initially, Sentry for error tracking

### Architecture Considerations

**Repository Structure:**
- **Monorepo** with separate packages:
  - `/apps/web` - Next.js frontend
  - `/apps/api` - NestJS backend
  - `/apps/ai-worker` - Python RAG engine
  - `/packages/shared` - Shared types, utilities

**Service Architecture:**
- **Hybrid Microservices:**
  - NestJS handles HTTP requests, auth, session management
  - Python worker handles document processing and RAG queries
  - Communication via REST API or message queue (RabbitMQ/BullMQ future)
- **Tenant Isolation:** Every database query filtered by `tenant_id` at ORM level
- **Scalability Path:** Current architecture supports future transition to full microservices + event-driven

**Integration Requirements:**
- Document storage: Local filesystem (MVP) or S3-compatible storage (future)
- LLM API: OpenAI REST API
- Email: SendGrid or AWS SES for transactional emails (registration, password reset)

**Security/Compliance:**
- **Data Isolation:** CRITICAL - pgvector + row-level security by `tenant_id`
- **Authentication:** Secure password hashing (bcrypt), JWT with expiration
- **HTTPS:** Required for all production traffic
- **Input Validation:** Strict file upload validation (type, size limits)
- **GDPR Readiness:** User data deletion capability, privacy policy
- **API Rate Limiting:** Prevent abuse of chat and upload endpoints

---

## Constraints & Assumptions

### Constraints

**Budget:**
- Limited to free/low-cost development tools
- OpenAI API credits available for initial testing
- Hosting budget: <$100/month for MVP phase
- No budget for paid design resources (use shadcn/ui templates)

**Timeline:**
- **Hard deadline:** 4 weeks to functional MVP
- **Development time:** 4-6 hours/day = 20-30 hours/week
- **Total available hours:** 80-120 hours
- **Risk buffer:** Minimal - timeline is extremely tight

**Resources:**
- **Team:** Solo developer (you) + Claude Code for acceleration
- **Existing assets:** Initial brief, strategic clarity, technical knowledge
- **Dependencies:** Reliance on Claude Code, LangChain, and pre-built UI components for velocity

**Technical:**
- Must use PostgreSQL + pgvector (no separate vector database)
- Must support Spanish language from day one
- Must maintain architecture that supports future multi-agent expansion
- Cannot compromise on tenant isolation security

### Key Assumptions

- Claude Code will successfully generate 60-70% of boilerplate and integration code
- LangChain's RAG components are production-ready and stable
- OpenAI API will remain accessible and pricing won't change dramatically
- shadcn/ui components will cover 90%+ of UI needs without custom design
- Spanish SMEs are willing to upload sensitive documents to a new platform (trust building required)
- Basic prompt engineering will deliver "good enough" strategic reasoning for MVP validation
- Manual subscription management is acceptable for first 5-10 pilot customers
- PostgreSQL + pgvector will handle MVP scale (<1000 documents per tenant)
- Next.js + NestJS knowledge transfer is minimal (both TypeScript-based)

---

## Risks & Open Questions

### Key Risks

- **Timeline Risk:** 4 weeks is extremely aggressive; any blocker (API issues, architecture refactor) could derail launch. **Mitigation:** Use Claude Code maximally, ruthlessly cut scope if needed, focus on core RAG functionality only.

- **Data Security Risk:** Cross-tenant data leakage would be catastrophic for SME trust. **Mitigation:** Implement tenant_id filtering at ORM level, comprehensive security testing, code review focused on isolation.

- **LLM Quality Risk:** Strategic reasoning quality may not meet user expectations without extensive prompt tuning. **Mitigation:** Start with simple prompts, iterate based on pilot feedback, prepare fallback to simpler "document Q&A" positioning if needed.

- **User Adoption Risk:** SMEs may not trust uploading sensitive documents to MVP platform. **Mitigation:** Clear privacy policy, local deployment option for early adopters, transparent data handling explanations.

- **Technical Complexity Risk:** RAG + multi-language + tenant isolation is complex for solo dev in 4 weeks. **Mitigation:** Lean heavily on proven libraries (LangChain), avoid custom implementations, defer optimizations to Phase 2.

### Open Questions

- Which LLM provider (OpenAI vs. Gemini) offers better cost/performance for strategic reasoning with Spanish language?
- What is the optimal chunking strategy for business documents (page-based, semantic, fixed-size)?
- How do we quantify "strategic reasoning quality" for MVP validation?
- Should we support document updates/versioning in MVP, or only allow upload-once?
- What is the minimum number of documents needed for valuable RAG responses?
- How do we handle multilingual documents (Spanish + English mixed)?
- What authentication flow: email/password only, or add social login (Google)?

### Areas Needing Further Research

- **Spanish SME document types:** What formats do they actually use most? (PDF, DOCX, Google Docs exports?)
- **Prompt engineering benchmarks:** Test 3-5 prompt structures for strategic reasoning quality before finalizing
- **pgvector performance:** Load test with realistic document volumes (100, 500, 1000 docs per tenant)
- **Competitor validation:** Confirm no direct competitor has launched similar solution in Spanish market
- **Embedding model selection:** Compare OpenAI vs. Gemini embeddings for Spanish business text
- **UI/UX research:** Review 2-3 AI chat interfaces (Perplexity, Claude, ChatGPT) for citation display patterns

---

## Appendices

### A. Research Summary

**Initial Brief Analysis (brief-inicial.md):**
- Comprehensive technical stack decision documented
- Hybrid architecture (Python AI + NestJS web) validated for velocity + scalability
- Clear module prioritization: RAG core + Chat UI + Auth only for MVP
- Explicit exclusions defined: benchmarking, admin panel, payments, advanced agents

**Technology Validation:**
- **LangChain:** Mature RAG capabilities, proven in production
- **pgvector:** Production-ready, simpler DevOps than separate vector DB
- **shadcn/ui:** High-quality components, rapid UI development
- **Next.js + NestJS:** TypeScript consistency, team knowledge leverage

**Market Context:**
- Spanish SME market underserved by AI strategic tools
- Generic AI (ChatGPT) lacks document grounding capability
- Timing advantage: LLM technology mature but market still early

### B. Stakeholder Input

**Developer (You) - Key Constraints:**
- 4-6 hours/day available for development
- Strong preference for TypeScript (NestJS, Next.js)
- Python expertise for AI/ML workflows
- Requirement: Architecture must support future multi-agent expansion

**Target Users (Assumed):**
- Spanish business owners want strategic help but distrust "black box" AI
- Need to see evidence (citations) behind recommendations
- Value speed and accessibility over consultant-level depth

### C. References

**Technical Documentation:**
- LangChain RAG Guide: https://python.langchain.com/docs/use_cases/question_answering/
- pgvector GitHub: https://github.com/pgvector/pgvector
- shadcn/ui: https://ui.shadcn.com/
- Next.js i18n: https://nextjs.org/docs/app/building-your-application/routing/internationalization

**Strategic Context:**
- Initial project brief: `docs/brief-inicial.md`

---

## Next Steps

### Immediate Actions

1. **Review and approve this brief** - Confirm all sections accurately reflect the project vision
2. **Set up development environment** - Initialize monorepo structure, install dependencies (Next.js, NestJS, Python)
3. **Create architecture diagram** - Visual representation of hybrid microservices architecture
4. **Spike RAG implementation** - 4-hour prototype to validate LangChain + pgvector + OpenAI pipeline
5. **Define tenant isolation strategy** - Document exact implementation of `tenant_id` filtering across all database queries
6. **Initialize project repositories** - GitHub repo with folder structure (`/apps/web`, `/apps/api`, `/apps/ai-worker`)
7. **Select and configure UI foundation** - Set up Next.js + shadcn/ui + i18n boilerplate

### PM Handoff

This Project Brief provides the full context for **Asistente Ejecutivo de IA para PYMEs**.

**For the Product Manager (Next Agent):**
Please review this brief thoroughly and begin PRD (Product Requirements Document) creation. The PRD should translate this strategic brief into detailed functional specifications, user stories, and acceptance criteria for the development team.

**Key areas for PRD focus:**
- Detailed user flows (registration → document upload → chat interaction)
- RAG quality requirements and testing criteria
- UI/UX specifications for chat interface and citation display
- Security requirements for tenant isolation (critical)
- API contracts between NestJS and Python services
- Multi-language behavior specifications

Work through the PRD template section by section, asking for clarification or suggesting improvements as needed.

---

**Document Version:** 1.0
**Last Updated:** 2025-09-30
**Author:** Mary (Business Analyst Agent) + Developer
**Status:** Draft for Review
