# Hybrid RAG Fallback Feature - Brownfield Enhancement PRD

**Version:** 1.0
**Date:** 2025-10-23
**Status:** Approved
**Type:** Brownfield Enhancement

---

## Intro Project Analysis and Context

### Existing Project Overview

#### Analysis Source
✅ IDE-based fresh analysis completed

#### Current Project State

This is a **SaaS AI Executive Assistant** platform with RAG (Retrieval Augmented Generation) capabilities for document-based question answering. The system enables users to:
- Upload documents to a knowledge base
- Ask questions about their documents via chat interface
- Receive AI-generated answers with citations from their documents
- Organize documents into groups for focused queries

**Key Components:**
- **Backend API**: NestJS (TypeScript) handling authentication, subscriptions, and chat orchestration
- **AI Worker**: FastAPI (Python) managing RAG pipeline, vector search, and LLM generation
- **Frontend**: Next.js 14 with SSE streaming for real-time responses
- **Vector Database**: PostgreSQL with pgvector extension for semantic search
- **LLM Provider**: OpenAI GPT models

**Current Limitation:**
The system currently displays an error message ("No relevant documents were found...") when:
1. User has no documents uploaded
2. User asks questions unrelated to their documents

This creates a poor user experience for general knowledge questions (e.g., "What is the capital of Guatemala?").

---

### Available Documentation Analysis

✅ **Available Documentation:**
- ✅ Tech Stack Documentation (analyzed via codebase exploration)
- ✅ Source Tree/Architecture (analyzed via file structure)
- ✅ API Documentation (found in controller files with decorators)
- ✅ Database Schema (found in entity definitions and migrations)
- ✅ RAG Pipeline Flow (analyzed in AI Worker service layer)

📝 **Documentation Created During Analysis:**
- Complete RAG implementation analysis (see Epic document)
- Current chat flow documentation
- Vector search implementation details
- SSE streaming event structure

---

### Enhancement Scope Definition

#### Enhancement Type
✅ **New Feature Addition** - Adding hybrid fallback capability to existing RAG system

#### Enhancement Description

Add intelligent fallback behavior to the chat system: when RAG search yields no relevant results (either due to empty knowledge base or low similarity scores), the system will respond using the LLM's general knowledge instead of displaying an error. Responses will be clearly differentiated with visual indicators (badges and disclaimers) so users understand whether answers come from their documents or general AI knowledge.

#### Impact Assessment
✅ **Moderate Impact** (some existing code changes)

**Scope of Changes:**
- AI Worker: Add similarity threshold configuration and fallback detection logic
- AI Worker: Implement general knowledge response generation
- API Layer: Update TypeScript types for new metadata fields
- Frontend: Add visual indicators (badges, disclaimers) for response differentiation
- No database schema changes required
- Existing RAG pipeline remains unchanged in default behavior

---

### Goals and Background Context

#### Goals

- Enable intelligent responses to general knowledge questions even when documents don't contain relevant information
- Maintain transparency by clearly distinguishing RAG responses from general knowledge responses
- Improve user experience by reducing frustration from "no results" errors
- Preserve trust in document-based responses by visual differentiation
- Configure similarity threshold to filter low-relevance results
- Ensure backward compatibility with existing functionality

#### Background Context

Users currently experience frustration when asking legitimate questions that fall outside their document corpus. For example, an executive might ask their AI assistant "What is the capital of Guatemala?" while primarily using the system for business document analysis. Currently, the system responds with an unhelpful error message despite the LLM being capable of answering.

This enhancement addresses this UX gap by implementing a **hybrid fallback strategy**: attempt RAG first, fall back to general knowledge if needed, and clearly communicate the source of information to users. This approach maintains the integrity of the document-based system while providing a more versatile assistant experience.

The feature is designed to be **transparent and configurable**, allowing operators to tune the similarity threshold and providing clear visual indicators to users about response sources.

---

### Change Log

| Change | Date | Version | Description | Author |
|--------|------|---------|-------------|--------|
| Initial PRD | 2025-10-23 | 1.0 | Created brownfield enhancement PRD for hybrid RAG fallback feature | John (PM Agent) |

---

## Requirements

### Functional Requirements

**FR1: Similarity Threshold Configuration**
The system shall support a configurable minimum similarity threshold (default 0.7) via environment variable, filtering RAG results below this threshold.

**FR2: Fallback Detection - No Documents**
The system shall detect when a tenant has zero documents in their knowledge base and trigger general knowledge fallback mode.

**FR3: Fallback Detection - Low Relevance**
The system shall detect when all vector search results have similarity scores below the configured threshold and trigger general knowledge fallback mode.

**FR4: General Knowledge Response Generation**
The system shall generate responses using LLM general knowledge when fallback is triggered, maintaining the same streaming response format as RAG mode.

**FR5: Response Type Metadata**
The system shall include metadata in all responses indicating the response type ('RAG_ANSWER' or 'GENERAL_KNOWLEDGE') and fallback reason when applicable.

**FR6: Visual Differentiation - RAG Badge**
The frontend shall display a "From your documents" badge (with document icon) for RAG responses, styled distinctly (blue color scheme).

**FR7: Visual Differentiation - General Knowledge Badge**
The frontend shall display a "General knowledge" badge (with AI/sparkles icon) for fallback responses, styled distinctly (amber color scheme).

**FR8: Fallback Disclaimer**
The frontend shall display a prominent disclaimer for general knowledge responses explaining that the answer is not from the user's documents.

**FR9: Bilingual Support**
The system shall support both English and Spanish for fallback prompts, disclaimers, and UI text.

**FR10: Citation Exclusion for Fallback**
The system shall not display citations for general knowledge responses (citations only appear for RAG responses).

**FR11: Database Persistence**
The system shall persist all responses (RAG and fallback) to the database with appropriate metadata, using empty citations array for fallback responses.

**FR12: Backward Compatibility**
The system shall continue to render existing messages correctly, defaulting to RAG mode for messages without response_type metadata.

---

### Non-Functional Requirements

**NFR1: Performance - Response Time**
Fallback responses must be generated and delivered to users within 3 seconds end-to-end (95th percentile).

**NFR2: Performance - Overhead**
Similarity threshold filtering must add less than 10ms overhead to the existing RAG pipeline.

**NFR3: Reliability - Error Handling**
The system must gracefully handle LLM service failures in fallback mode, displaying appropriate error messages without crashing.

**NFR4: Cost Management**
Fallback mode responses must use reasonable token limits (max 1000 output tokens) to manage LLM costs.

**NFR5: Monitoring**
The system must log all fallback triggers with structured logging including tenant ID, fallback reason, similarity scores, and response metrics.

**NFR6: Accessibility**
All visual indicators (badges, disclaimers) must meet WCAG AA accessibility standards with proper ARIA labels and color contrast.

**NFR7: Scalability**
The fallback feature must not degrade system performance under high load (support same throughput as existing RAG system).

**NFR8: Maintainability**
Fallback logic must be isolated in dedicated methods/components for easy testing and future modification.

**NFR9: Security**
Fallback responses must respect existing tenant isolation and authentication boundaries (no cross-tenant data leakage).

**NFR10: Configurability**
Similarity threshold must be configurable via environment variable without code changes, with validation to ensure valid range (0.0-1.0).

---

### Compatibility Requirements

**CR1: Existing API Compatibility**
All existing API endpoints must continue to function identically for clients not consuming new metadata fields. New fields must be optional and additive.

**CR2: Database Schema Compatibility**
No database migrations required. The `citations` field on `ChatMessage` must accept empty arrays for fallback responses without schema changes.

**CR3: UI/UX Consistency**
New UI components (badges, disclaimers) must follow existing design patterns, Tailwind utility classes, and component architecture. Dark mode support must be maintained.

**CR4: Integration Compatibility**
Existing RAG pipeline logic must remain unchanged when operating in normal mode (high similarity results). Fallback is purely additive behavior.

**CR5: SSE Streaming Compatibility**
New metadata events must maintain the existing SSE event structure (`type`, `delta`, etc.) with new optional fields that existing consumers can safely ignore.

---

## User Interface Enhancement Goals

### Integration with Existing UI

**Design System Integration:**
The new UI components will integrate seamlessly with the existing chat interface by:
- Following existing Tailwind CSS utility class patterns
- Using existing icon library (Heroicons or similar)
- Matching existing color palette (blue for RAG, amber for fallback)
- Maintaining existing component structure (props-based React components)
- Supporting existing dark mode implementation

**Component Library:**
- Reuse existing badge/chip component patterns
- Reuse existing alert/notification styling for disclaimers
- Follow existing responsive design breakpoints
- Maintain existing spacing and typography scale

---

### Modified/New Screens and Views

**Modified:**
1. **Chat Message Component** - Add conditional rendering for badges and disclaimers
2. **Message List View** - Update to handle response_type metadata during streaming

**New Components:**
1. **ResponseTypeBadge** - Reusable badge component for "From your documents" and "General knowledge"
2. **FallbackDisclaimer** - Reusable disclaimer component for fallback responses

**No New Screens:** All changes are within existing chat interface.

---

### UI Consistency Requirements

**UC1: Visual Hierarchy**
Message content must remain the primary visual focus; badges and disclaimers must be secondary (smaller, muted colors).

**UC2: Color Consistency**
- RAG responses: Blue color scheme (consistent with "trusted information" semantic)
- Fallback responses: Amber color scheme (consistent with "informational warning" semantic)
- Colors must pass WCAG AA contrast requirements in both light and dark modes

**UC3: Iconography Consistency**
- Use icons from existing icon library (no new dependencies)
- Icon sizing must match existing UI scale (3.5h/w for badges)
- Icons must have proper alt text for accessibility

**UC4: Responsive Behavior**
- Badges must scale appropriately on mobile (consider collapsing text to icon-only on small screens)
- Disclaimers must wrap text gracefully on narrow viewports
- Layout must not break on any supported screen size

**UC5: Animation Consistency**
- Badge appearance during streaming should use existing transition patterns
- No jarring visual changes; smooth, subtle transitions only

---

## Technical Constraints and Integration Requirements

### Existing Technology Stack

**Languages:**
- TypeScript (NestJS API, Next.js frontend)
- Python 3.11+ (FastAPI AI Worker)

**Frameworks:**
- **Backend**: NestJS (API orchestration)
- **AI Worker**: FastAPI (RAG pipeline, vector search)
- **Frontend**: Next.js 14 with App Router, React 18
- **Database**: PostgreSQL 15+ with pgvector extension
- **ORM**: TypeORM (NestJS), SQLAlchemy (FastAPI)

**Database:**
- PostgreSQL 15+ (production)
- pgvector extension for vector similarity search
- Schema: Multi-tenant with tenant_id isolation

**Infrastructure:**
- Deployment: (TBD - likely Docker/Kubernetes)
- Streaming: Server-Sent Events (SSE) for real-time responses
- LLM: OpenAI API (GPT-4 or GPT-3.5-turbo)

**External Dependencies:**
- OpenAI API (embeddings + chat completions)
- pgvector for cosine similarity search
- Existing authentication/subscription system

---

### Integration Approach

**Database Integration Strategy:**
- **No migrations required** - reuse existing `ChatMessage` table
- `citations` field accepts empty array `[]` for fallback responses
- Add optional metadata fields to application layer only (not database columns)
- Maintain existing multi-tenant isolation with `tenant_id` filtering

**API Integration Strategy:**
- Extend existing SSE streaming events with optional metadata fields
- Maintain backward compatibility by making all new fields optional
- Reuse existing `POST /api/chat/stream` endpoint (no new endpoints)
- Update TypeScript interfaces in AI Worker client for type safety

**Frontend Integration Strategy:**
- Extend existing message rendering components with conditional logic
- Create new reusable components (badge, disclaimer) following existing patterns
- Update SSE streaming handler to extract and store `response_type` metadata
- Maintain existing streaming UX (content arrives first, metadata enhances display)

**Testing Integration Strategy:**
- Add unit tests to existing test suites (Jest for TS, pytest for Python)
- Add integration tests using existing test infrastructure (test database, mock LLM)
- Add component tests using existing testing library (React Testing Library)
- Maintain existing test coverage standards (90%+ for new code)

---

### Code Organization and Standards

**File Structure Approach:**
- AI Worker: Add new prompt template in `apps/ai-worker/app/prompts/general_knowledge.py`
- AI Worker: Extend existing `ChatService` class with fallback methods
- API: Update types in `apps/api/src/modules/chat/ai-worker.client.ts`
- Frontend: Create new components in `apps/web/components/chat/`
- Tests: Mirror source structure in `tests/` and `__tests__/` directories

**Naming Conventions:**
- Python: snake_case for functions/variables, PascalCase for classes
- TypeScript: camelCase for functions/variables, PascalCase for types/components
- Enums: SCREAMING_SNAKE_CASE for values (e.g., `ResponseType.RAG_ANSWER`)
- Follow existing naming patterns in respective codebases

**Coding Standards:**
- Python: Type hints required, async/await for I/O operations, PEP 8 formatting
- TypeScript: Strict mode enabled, explicit return types, ESLint rules
- React: Functional components with hooks, props interface required
- Error handling: Structured logging with context, graceful degradation

**Documentation Standards:**
- Inline comments for complex logic
- JSDoc/docstrings for public methods
- Update architecture docs with flow diagrams
- Update README with feature description
- Add examples to developer documentation

---

### Deployment and Operations

**Build Process Integration:**
- No build process changes required
- Existing Next.js build process handles new components
- Existing Python build/packaging unchanged
- Environment variable validation on startup

**Deployment Strategy:**
- Rolling deployment (backend first, then frontend) for zero downtime
- Feature flag capability via `ENABLE_HYBRID_FALLBACK` environment variable
- Backward compatibility ensures safe rollout
- Rollback plan: revert environment variable or deploy previous version

**Monitoring and Logging:**
- Structured logging for all fallback triggers (tenant_id, reason, scores)
- Track fallback usage rate via logs (target: < 15% of queries)
- Monitor LLM cost impact (target: < 10% increase)
- Alert on high error rates in fallback generation

**Configuration Management:**
- `SIMILARITY_THRESHOLD` environment variable with default 0.7
- Validation on startup (must be 0.0-1.0)
- Document in `.env.example` with detailed comments
- Consider admin UI for threshold tuning (future enhancement)

---

### Risk Assessment and Mitigation

**Technical Risks:**

**Risk 1: Hallucinations in General Knowledge Responses**
- **Severity**: Medium
- **Mitigation**:
  - Prompt engineering emphasizes accuracy and uncertainty acknowledgment
  - Prominent disclaimer in UI manages user expectations
  - Temperature set to 0.7 (balanced creativity/accuracy)
  - Consider feedback mechanism for incorrect answers (future)

**Risk 2: Similarity Threshold Tuning**
- **Severity**: Low-Medium
- **Mitigation**:
  - Default 0.7 based on industry best practices
  - Configurable via environment variable for experimentation
  - Monitoring/logging tracks fallback trigger frequency
  - Iterative tuning based on production metrics

**Risk 3: Increased LLM Costs**
- **Severity**: Medium
- **Mitigation**:
  - Max tokens limited to 1000 for fallback (vs 2000 for RAG)
  - Monitor cost impact in first week (target < 10% increase)
  - Fallback rate expected < 15% of queries
  - Consider rate limiting per user if needed

**Integration Risks:**

**Risk 4: Breaking Changes to Streaming Format**
- **Severity**: High
- **Mitigation**:
  - All new fields are optional (backward compatible)
  - Extensive integration testing with real SSE streams
  - Frontend gracefully handles missing fields (defaults to RAG)
  - TypeScript ensures compile-time type safety

**Risk 5: UI Confusion**
- **Severity**: Medium
- **Mitigation**:
  - Clear, distinct badges with icons
  - Prominent disclaimers for fallback responses
  - User testing with small group before full rollout
  - Iterate on visual design based on feedback

**Deployment Risks:**

**Risk 6: Database Performance Impact**
- **Severity**: Low
- **Mitigation**:
  - No schema changes (no migrations to run)
  - Threshold filtering in Python (post-query) has negligible overhead
  - Fallback mode may be faster (no vector search)
  - Load testing confirms no degradation

**Risk 7: Tenant Isolation Breach**
- **Severity**: High (if occurs)
- **Mitigation**:
  - Existing tenant isolation patterns maintained
  - No new database queries (reuse existing filtered queries)
  - Security review of fallback logic
  - Integration tests validate isolation

**Mitigation Strategies:**

1. **Phased Rollout**: Enable for internal users first, then gradually expand
2. **Feature Flag**: `ENABLE_HYBRID_FALLBACK` environment variable for quick disable
3. **Monitoring Dashboard**: Track fallback usage, costs, errors in real-time
4. **Rollback Plan**: Environment variable disable OR deploy previous version
5. **User Communication**: Update help docs explaining response types
6. **Feedback Loop**: Collect user feedback on fallback response quality

---

## Epic and Story Structure

### Epic Approach

**Epic Structure Decision:** Single comprehensive epic with 3 sequential stories

**Rationale:**
This enhancement is a cohesive feature addition with clear dependencies:
1. Backend detection logic (foundation)
2. Backend response generation (builds on detection)
3. Frontend UI (consumes backend metadata)

Stories are tightly coupled and must be implemented sequentially. A single epic ensures:
- Clear narrative arc from detection → generation → visualization
- Coordinated testing across all layers
- Single feature flag for rollout/rollback
- Unified documentation and monitoring

Alternative approaches considered:
- **Multiple epics** (backend + frontend): Rejected due to tight coupling and atomic feature delivery
- **More granular stories** (e.g., separate stories for Spanish/English): Rejected due to overhead; bilingual support is integral to each story

---

## Epic 1: Hybrid RAG Fallback System

**Epic Goal:**
Enable the chat system to respond with general AI knowledge when RAG search yields no relevant results, while maintaining clear transparency about response sources through visual indicators.

**Integration Requirements:**
- Extend existing RAG pipeline without breaking current functionality
- Reuse existing LLM service, streaming infrastructure, and database persistence
- Maintain tenant isolation and authentication boundaries
- Ensure backward compatibility with existing API consumers

---

### Story 1.1: Implement Similarity Threshold and Fallback Detection Logic (Backend)

As a **system administrator**,
I want **the RAG system to filter out low-relevance document results and detect when fallback to general knowledge is needed**,
So that **users receive intelligent responses even when their documents don't contain relevant information**.

#### Acceptance Criteria

1. **Threshold Configuration**: Environment variable `SIMILARITY_THRESHOLD` (default 0.7) is loaded and validated (must be 0.0-1.0)
2. **Similarity Filtering**: Vector search results with `similarity_score < threshold` are filtered out
3. **NO_DOCUMENTS Detection**: System detects when tenant has zero documents and sets `fallback_reason = 'NO_DOCUMENTS'`
4. **LOW_RELEVANCE Detection**: System detects when all results are below threshold and sets `fallback_reason = 'LOW_RELEVANCE'`
5. **Response Metadata**: Responses include `response_type`, `fallback_reason`, `similarity_scores`, and `threshold_used` fields
6. **Logging**: Structured logs capture fallback triggers with tenant_id, reason, and scores

#### Integration Verification

- **IV1: Existing RAG Unchanged**: High-similarity queries (> 0.7) continue to use RAG pipeline with identical behavior
- **IV2: Tenant Isolation Maintained**: Threshold filtering respects tenant boundaries; no cross-tenant data leakage
- **IV3: Performance Impact Minimal**: Threshold filtering adds < 10ms overhead (benchmark before/after)

#### Technical Notes

**Files Modified:**
- `apps/ai-worker/.env.example` (add SIMILARITY_THRESHOLD)
- `apps/ai-worker/app/core/config.py` (load and validate threshold)
- `apps/ai-worker/app/services/vector_store.py` (apply threshold filtering)
- `apps/ai-worker/app/services/chat_service.py` (add detection logic, enums)

**Key Implementation Details:**
- Add `ResponseType` enum: `RAG_ANSWER | GENERAL_KNOWLEDGE`
- Add `FallbackReason` enum: `NO_DOCUMENTS | LOW_RELEVANCE`
- Update `search_similar_chunks()` to accept optional `threshold` parameter
- Add `_count_tenant_documents()` helper method for NO_DOCUMENTS detection
- Implement `_generate_fallback_response()` stub (raises NotImplementedError for Story 1)

**Testing:**
- Unit tests: threshold filtering, detection logic, configuration validation
- Integration tests: high similarity (RAG), low similarity (fallback), empty knowledge base

**Dependencies:** None (foundational story)

---

### Story 1.2: Implement General Knowledge Fallback Response Generation (Backend)

As a **chat system user**,
I want **intelligent responses using general AI knowledge when my documents don't contain relevant information**,
So that **I can get helpful answers to general questions without switching to another tool**.

#### Acceptance Criteria

1. **Prompt Template**: `GeneralKnowledgePrompt` class created with bilingual support (English/Spanish)
2. **Fallback Generation**: `_generate_fallback_response()` method generates streaming responses using LLM general knowledge
3. **SSE Format Consistency**: Fallback responses use same event structure as RAG (content → metadata → done)
4. **Metadata Event**: Includes `response_type: 'GENERAL_KNOWLEDGE'`, `fallback_reason`, `similarity_scores: []`, `threshold_used`
5. **No Citations**: Done event includes `citations_count: 0` (no citation events emitted)
6. **Database Persistence**: Fallback responses saved to `ChatMessage` table with `citations: []`
7. **TypeScript Types**: API client types updated with `ResponseType` and `FallbackReason` enums

#### Integration Verification

- **IV1: Reuses LLM Service**: Fallback uses existing `llm_service.stream_completion()` without modifications
- **IV2: SSE Pipeline Compatible**: API streaming service handles new metadata fields without changes (backward compatible)
- **IV3: Database Schema Unchanged**: No migrations required; `citations` field accepts empty array

#### Technical Notes

**Files Created:**
- `apps/ai-worker/app/prompts/general_knowledge.py` (new prompt template)

**Files Modified:**
- `apps/ai-worker/app/services/chat_service.py` (implement `_generate_fallback_response()`)
- `apps/api/src/modules/chat/ai-worker.client.ts` (TypeScript type updates)

**Key Implementation Details:**
- Prompt emphasizes accuracy, conciseness, and acknowledgment of uncertainty
- Temperature 0.7 (balanced creativity/accuracy)
- Max tokens 1000 (cost management)
- Bilingual prompt templates (English and Spanish system messages)
- Fallback disclaimer helper method for UI consumption

**Testing:**
- Unit tests: prompt rendering, fallback generation event structure, error handling
- Integration tests: NO_DOCUMENTS fallback, LOW_RELEVANCE fallback, Spanish responses, database persistence

**Dependencies:** Blocked by Story 1.1 (requires detection logic and metadata structure)

---

### Story 1.3: Add Visual Indicators and UI Differentiation (Frontend)

As a **chat system user**,
I want **clear visual indicators showing whether responses come from my documents or general AI knowledge**,
So that **I can trust document-based answers and understand when I'm getting general information**.

#### Acceptance Criteria

1. **Type Interfaces**: Message types updated with `response_type`, `fallback_reason`, `similarity_scores`, `threshold_used` (all optional)
2. **RAG Badge**: "From your documents" badge with document icon, blue color scheme
3. **General Knowledge Badge**: "General knowledge" badge with AI/sparkles icon, amber color scheme
4. **Fallback Disclaimer**: Bilingual disclaimer component for fallback responses (English/Spanish)
5. **Conditional Rendering**: Badges and disclaimers render based on `response_type` metadata
6. **Citation Display Logic**: Citations only display for `response_type === 'RAG_ANSWER'` (hidden for fallback)
7. **SSE Integration**: Streaming handler extracts `response_type` from metadata event and updates message state
8. **Backward Compatibility**: Messages without `response_type` default to RAG mode (graceful degradation)

#### Integration Verification

- **IV1: Existing Components Unchanged**: Citation component logic unchanged (only conditional rendering wrapper added)
- **IV2: Design System Consistency**: New components use existing Tailwind utilities, icon library, and color palette
- **IV3: Responsive Design**: Badges and disclaimers render correctly on mobile, tablet, desktop
- **IV4: Accessibility**: WCAG AA compliance verified (color contrast, ARIA labels, screen reader support)
- **IV5: Dark Mode**: Components styled correctly in both light and dark modes

#### Technical Notes

**Files Created:**
- `apps/web/components/chat/ResponseTypeBadge.tsx` (new badge component)
- `apps/web/components/chat/FallbackDisclaimer.tsx` (new disclaimer component)

**Files Modified:**
- `apps/web/types/chat.ts` (type definitions)
- `apps/web/components/chat/MessageItem.tsx` (conditional rendering)
- `apps/web/hooks/useChatStream.ts` (SSE metadata extraction)

**Key Implementation Details:**
- Badge: inline-flex with icon + text, small size (text-xs), border and background
- Disclaimer: info icon + text, light background (amber-50), rounded corners
- Conditional disclaimer text based on `fallback_reason` (NO_DOCUMENTS vs LOW_RELEVANCE)
- Smooth integration: content streams first, badge appears when metadata arrives

**Testing:**
- Component tests: badge rendering, disclaimer text, conditional logic, backward compatibility
- Visual regression tests: screenshots for light/dark modes, responsive layouts
- Accessibility tests: axe-core validation, keyboard navigation, screen reader support

**Dependencies:** Blocked by Story 1.1 and Story 1.2 (requires backend metadata)

---

## Success Metrics (Post-Launch)

**Week 1 Monitoring:**
- Fallback usage rate: Target < 15% of total queries
- User satisfaction: Monitor "report incorrect answer" feedback (if implemented)
- Average response time: Fallback < 3 seconds (P95)
- LLM cost impact: < 10% increase from baseline
- Zero critical bugs reported
- Zero regressions in existing RAG functionality

**Ongoing Metrics:**
- Fallback breakdown: % NO_DOCUMENTS vs % LOW_RELEVANCE
- Similarity score distribution (for threshold tuning)
- User engagement: Do users continue using chat after fallback responses?
- Cost per query: RAG vs fallback mode

---

## Rollback Plan

**Environment Variable Rollback:**
```bash
# Disable fallback feature immediately
ENABLE_HYBRID_FALLBACK=false
```

**Application Rollback:**
1. Backend: Deploy previous AI Worker version (no database rollback needed)
2. API: Deploy previous API version (no breaking changes)
3. Frontend: Deploy previous frontend version (removes badges/disclaimers)

**Database Rollback:**
- Not applicable (no schema changes)
- Fallback messages remain in database with empty citations (harmless)

**Monitoring During Rollback:**
- Verify fallback queries revert to "no results" error messages
- Confirm existing RAG functionality unaffected
- Monitor for any unexpected errors

---

## Appendix

### Related Documentation

- Epic: `docs/stories/epic-hybrid-fallback.md`
- Story 1: `docs/stories/story-1-similarity-threshold-backend.md`
- Story 2: `docs/stories/story-2-general-knowledge-fallback.md`
- Story 3: `docs/stories/story-3-ui-visual-indicators.md`
- RAG Implementation Analysis: (see Epic document)

### Glossary

- **RAG**: Retrieval Augmented Generation - technique combining vector search with LLM generation
- **pgvector**: PostgreSQL extension for vector similarity search
- **Cosine Similarity**: Metric for measuring vector similarity (0.0 = unrelated, 1.0 = identical)
- **SSE**: Server-Sent Events - HTTP streaming protocol for real-time updates
- **Fallback**: Alternative behavior when primary system (RAG) cannot fulfill request

### References

- Cosine Similarity Best Practices: > 0.7 indicates good relevance
- OpenAI GPT Models: GPT-4 or GPT-3.5-turbo for generation
- pgvector Documentation: https://github.com/pgvector/pgvector
- WCAG AA Standards: https://www.w3.org/WAI/WCAG2AA-Conformance
