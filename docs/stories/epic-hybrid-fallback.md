# Epic: Hybrid Fallback for Chat RAG System

**Epic ID:** EPIC-HYBRID-FALLBACK
**Created:** 2025-10-23
**Status:** Planned
**Priority:** High
**Type:** Brownfield Enhancement

---

## Epic Goal

Enable the chat system to respond with general AI knowledge when RAG search yields no relevant results, while maintaining clear transparency about the source of information through visual indicators and disclaimers.

---

## Epic Description

### Existing System Context

**Current Functionality:**
- Chat system uses RAG (Retrieval Augmented Generation) with PostgreSQL pgvector for semantic search
- Returns top 5 document chunks based on cosine similarity
- Currently **no minimum similarity threshold** - returns any top 5 results regardless of relevance
- When no documents exist or search fails, displays: "No relevant documents were found to answer your question"
- Frustrating UX for general knowledge questions (e.g., "What is the capital of Guatemala?")

**Technology Stack:**
- Backend: NestJS API + FastAPI AI Worker
- Vector Store: PostgreSQL with pgvector extension
- LLM: OpenAI GPT models
- Frontend: Next.js with streaming SSE responses

**Integration Points:**
- `apps/ai-worker/app/services/chat_service.py` - RAG pipeline orchestration
- `apps/ai-worker/app/services/vector_store.py` - Semantic search with pgvector
- `apps/api/src/modules/chat/chat.service.ts` - Response streaming to frontend
- Frontend chat components - Message rendering and citation display

---

### Enhancement Details

**What's Being Added:**

1. **Similarity Threshold Configuration**
   - Add configurable minimum similarity threshold (default: 0.7)
   - Filter RAG results below threshold
   - Distinguish between "no documents" vs "low relevance"

2. **Hybrid Fallback Logic**
   - When RAG similarity < threshold OR no documents found
   - Generate response using LLM general knowledge
   - Tag response with `response_type: 'GENERAL_KNOWLEDGE'`

3. **Visual Differentiation in UI**
   - Badge/indicator for RAG responses: "📚 From your documents"
   - Badge/indicator for general knowledge: "🤖 General knowledge"
   - Disclaimer text for fallback responses
   - Different visual styling (color/background)

4. **Response Metadata**
   - Add `response_type` field to streaming events
   - Add `similarity_scores` array for transparency
   - Add `fallback_reason` enum ('NO_DOCUMENTS' | 'LOW_RELEVANCE')

**How It Integrates:**
- Extends existing RAG pipeline without breaking current functionality
- Reuses existing LLM service for fallback responses
- Augments existing SSE streaming event structure
- Frontend updates message rendering based on `response_type`

**Success Criteria:**
- ✅ General knowledge questions receive intelligent responses
- ✅ Users can clearly distinguish RAG vs general knowledge answers
- ✅ Similarity threshold is configurable (environment variable)
- ✅ No regression in existing RAG functionality
- ✅ Response time remains under 3 seconds for fallback mode
- ✅ Fallback responses include clear disclaimers

---

## Stories

### Story 1: Implement Similarity Threshold and Fallback Detection Logic (Backend)
**Description:** Add similarity threshold filtering to vector search and detection logic to determine when to trigger fallback mode.

**Scope:**
- Add `SIMILARITY_THRESHOLD` environment variable to AI Worker
- Modify `vector_store.py` to return similarity scores with results
- Update `chat_service.py` to filter results below threshold
- Add fallback detection logic (no results OR all results below threshold)
- Add `response_type` and `fallback_reason` to response metadata

**Files Modified:**
- `apps/ai-worker/app/services/vector_store.py`
- `apps/ai-worker/app/services/chat_service.py`
- `apps/ai-worker/.env.example`

---

### Story 2: Implement General Knowledge Fallback Response Generation (Backend)
**Description:** Create fallback response generation using LLM general knowledge when RAG yields insufficient results.

**Scope:**
- Create new prompt template for general knowledge mode
- Implement fallback response generation in `chat_service.py`
- Ensure streaming format consistency with RAG responses
- Add metadata fields for response type differentiation
- Update SSE event structure to include `response_type` field

**Files Modified:**
- `apps/ai-worker/app/services/chat_service.py`
- `apps/ai-worker/app/prompts/general_knowledge.py` (new file)
- `apps/api/src/modules/chat/ai-worker.client.ts` (type updates)

---

### Story 3: Add Visual Indicators and UI Differentiation (Frontend)
**Description:** Update frontend to display visual badges, disclaimers, and styling to distinguish RAG responses from general knowledge responses.

**Scope:**
- Add `response_type` field to message types/interfaces
- Create badge components for "From your documents" and "General knowledge"
- Add disclaimer text component for fallback responses
- Update message rendering to conditionally show indicators
- Style differentiation (colors, backgrounds, borders)
- Update citation display logic (only show for RAG responses)

**Files Modified:**
- Frontend chat message components
- Message type definitions
- Styling/theme files

---

## Compatibility Requirements

- [x] Existing RAG pipeline remains default behavior
- [x] API response format is backward compatible (adds optional fields)
- [x] Database schema unchanged (no migrations required)
- [x] Environment variable has sensible default (0.7 threshold)
- [x] Frontend gracefully handles missing `response_type` field (defaults to RAG)
- [x] Performance impact minimal (< 100ms additional latency for fallback)

---

## Risk Mitigation

### Primary Risks

**Risk 1: Hallucinations in General Knowledge Mode**
- **Impact:** Users may receive incorrect information from LLM
- **Mitigation:**
  - Prominent disclaimer on every fallback response
  - Visual differentiation prevents confusion with "trusted" RAG responses
  - Consider adding "report incorrect answer" feedback mechanism
- **Rollback:** Feature flag to disable fallback (revert to strict RAG mode)

**Risk 2: Confusion Between Response Types**
- **Impact:** Users may not understand difference between RAG vs general knowledge
- **Mitigation:**
  - Clear, persistent visual indicators (badges, colors)
  - Explicit disclaimer text in UI
  - Help documentation explaining the difference
- **Rollback:** Revert frontend changes to hide indicators

**Risk 3: Increased LLM Costs**
- **Impact:** More LLM calls = higher OpenAI costs
- **Mitigation:**
  - Monitor usage patterns in first week
  - Set reasonable similarity threshold (0.7) to minimize fallbacks
  - Consider rate limiting fallback mode per user
- **Rollback:** Feature flag to disable, monitor cost impact

### Rollback Plan

**Backend Rollback:**
```bash
# Set environment variable to disable fallback
ENABLE_HYBRID_FALLBACK=false
```

**Frontend Rollback:**
- Deploy previous frontend version
- Badges/disclaimers disappear
- System reverts to showing only RAG responses

**Database Rollback:**
- Not applicable (no schema changes)

---

## Definition of Done

- [x] All 3 stories completed with acceptance criteria met
- [x] Similarity threshold configurable via environment variable
- [x] Fallback mode correctly detects low relevance scenarios
- [x] General knowledge responses stream correctly to frontend
- [x] Visual indicators (badges, disclaimers) display correctly
- [x] No regression: existing RAG responses still work identically
- [x] Integration tests cover fallback scenarios
- [x] Documentation updated:
  - Environment variables documented
  - User-facing help docs explain response types
  - Architecture docs updated with fallback flow
- [x] Performance testing: fallback responses < 3 seconds
- [x] Manual QA completed:
  - Test general knowledge question (e.g., "What is the capital of Guatemala?")
  - Test low-relevance RAG question (unrelated to documents)
  - Test high-relevance RAG question (should NOT trigger fallback)
  - Test empty knowledge base scenario
- [x] Cost monitoring dashboard updated to track fallback usage

---

## Validation Checklist

### Scope Validation
- [x] Epic can be completed in 3 stories
- [x] No architectural changes required (extends existing RAG pipeline)
- [x] Enhancement follows existing patterns (SSE streaming, OpenAI LLM)
- [x] Integration complexity is manageable

### Risk Assessment
- [x] Risk to existing system is low (additive changes only)
- [x] Rollback plan is feasible (feature flag + environment variable)
- [x] Testing approach covers existing RAG functionality
- [x] Team has sufficient knowledge of integration points

### Completeness Check
- [x] Epic goal is clear: enable hybrid fallback with transparency
- [x] Stories are properly scoped (backend logic → backend response → frontend UI)
- [x] Success criteria are measurable (response time, visual indicators, no regressions)
- [x] Dependencies identified (backend stories must complete before frontend)

---

## Technical Notes

### Similarity Threshold Recommendation
- **Default:** 0.7 (cosine similarity)
- **Rationale:**
  - < 0.6: Very low relevance, likely unrelated
  - 0.6-0.7: Borderline relevance, prefer fallback
  - > 0.7: Good relevance, use RAG
- **Configurable:** Allow operators to tune based on their corpus

### Response Type Enum
```typescript
enum ResponseType {
  RAG_ANSWER = 'RAG_ANSWER',              // From documents
  GENERAL_KNOWLEDGE = 'GENERAL_KNOWLEDGE' // LLM fallback
}

enum FallbackReason {
  NO_DOCUMENTS = 'NO_DOCUMENTS',         // Knowledge base is empty
  LOW_RELEVANCE = 'LOW_RELEVANCE'        // All results below threshold
}
```

### Stream Event Updates
```typescript
interface StreamEvent {
  type: 'content' | 'citation' | 'done' | 'error';
  response_type?: ResponseType;           // NEW: Source of response
  fallback_reason?: FallbackReason;       // NEW: Why fallback triggered
  similarity_scores?: number[];           // NEW: Top 5 similarity scores
  // ... existing fields ...
}
```

---

## Story Manager Handoff

**Story Manager Handoff:**

"Please develop detailed user stories for this brownfield epic. Key considerations:

- This is an enhancement to an existing RAG-powered chat system running NestJS + FastAPI + PostgreSQL pgvector
- Integration points:
  - `apps/ai-worker/app/services/chat_service.py` (RAG orchestration)
  - `apps/ai-worker/app/services/vector_store.py` (semantic search)
  - `apps/api/src/modules/chat/chat.service.ts` (SSE streaming)
  - Frontend chat message rendering components
- Existing patterns to follow:
  - SSE streaming for responses
  - OpenAI LLM service for generation
  - Cosine similarity for vector search
  - Tenant isolation for multi-tenancy
- Critical compatibility requirements:
  - Existing RAG pipeline must remain unchanged in default behavior
  - API response format must be backward compatible
  - No database schema changes
  - Feature must be toggleable via environment variable
- Each story must include:
  - Verification that existing RAG functionality remains intact
  - Integration tests for new fallback logic
  - Manual QA scenarios

The epic should maintain system integrity while delivering intelligent fallback responses with transparent visual differentiation."

---

## Implementation Sequence

**Phase 1: Backend Foundation (Stories 1-2)**
1. Implement similarity threshold filtering
2. Add fallback detection logic
3. Create general knowledge prompt template
4. Implement fallback response generation
5. Update streaming event structure

**Phase 2: Frontend Integration (Story 3)**
1. Update TypeScript interfaces for new fields
2. Create badge components
3. Update message rendering logic
4. Add disclaimer components
5. Style differentiation

**Phase 3: Testing & Validation**
1. Integration tests for threshold logic
2. End-to-end tests for fallback scenarios
3. Manual QA with real queries
4. Performance testing
5. Cost monitoring validation

---

## Success Metrics (Post-Launch)

**Week 1 Monitoring:**
- Fallback usage rate (% of queries triggering fallback)
- User satisfaction (track "report incorrect answer" if implemented)
- Average response time (RAG vs fallback)
- LLM cost impact ($ increase)

**Targets:**
- Fallback rate: < 15% of queries (most should still use RAG)
- Response time: < 3 seconds for fallback mode
- Cost increase: < 10% of current LLM spend
- Zero critical bugs reported
- Zero regressions in existing RAG functionality

---

## Related Documentation

- Current RAG Implementation Analysis: (see exploration summary above)
- Architecture: `docs/architecture.md`
- API Endpoints: `apps/api/src/modules/chat/chat.controller.ts`
- Vector Store: `apps/ai-worker/app/services/vector_store.py`
- Chat Service: `apps/ai-worker/app/services/chat_service.py`
