# EPIC 8: Company Context for Chats - Complete Story Set

## Overview
**Epic Goal**: Enable enterprises to configure and maintain company context that automatically personalizes all chat interactions with the AI assistant.

**Business Value**: Responses become relevant to each company's specific situation (industry, size, business model), increasing user engagement and retention.

**Scope**: 6 interconnected stories spanning database, backend API, AI integration, frontend UI, performance, and security.

**Total Effort**: ~42 story points (3-4 sprints)

---

## Story Breakdown

### 8.1: Company Context Database Schema & Core API Endpoints
**Points: 8 | Duration: 5 days**

**What**: Backend infrastructure for storing and managing company context.

**Key Tasks**:
- Add `companyContext`, `contextUpdatedAt`, `contextVersion` columns to Tenant table
- Create TenantContextService with get/update/validate operations
- Build REST endpoints: GET/POST/PATCH/DELETE /api/tenant/context
- Implement multi-tenant isolation and validation
- Full unit + E2E test coverage

**Deliverables**:
- ✅ Database migration
- ✅ API endpoints (4x CRUD)
- ✅ Service layer with caching support
- ✅ Comprehensive tests

**Dependencies**: Story 1.3 (Users), Story 1.5 (JWT Auth)

---

### 8.2: AI Worker Context Integration & Prompt Enhancement
**Points: 8 | Duration: 5 days**

**What**: Extend FastAPI AI Worker to receive and embed context in LLM prompts.

**Key Tasks**:
- Create CompanyContext Pydantic model matching backend DTO
- Extend GenerateRequest to include optional company_context field
- Enhance strategic response prompt to include context section
- Build prompt builder with escaping and safety validation
- Track token usage (context adds ~50-100 tokens)
- Implement fallback mode if context unavailable

**Deliverables**:
- ✅ Context models + request/response structures
- ✅ Enhanced prompts with context section
- ✅ Prompt injection prevention
- ✅ Token usage tracking
- ✅ Full integration testing

**Dependencies**: Story 8.1, OpenAI SDK (existing)

---

### 8.3: UI - Company Context Management Form
**Points: 13 | Duration: 8 days**

**What**: Settings page for admins to configure company context with rich UX.

**Key Tasks**:
- Create Zustand store for context state management
- Build responsive form with field validation (text, select, tags)
- Implement auto-save drafts to localStorage
- Add character counters and real-time validation
- Create loading skeleton during fetch
- Add reset confirmation modal
- Localization (ES/EN) + accessibility features

**Deliverables**:
- ✅ Context management form (5+ field types)
- ✅ Zustand store + validation hook
- ✅ Responsive design (mobile/tablet/desktop)
- ✅ Localized UI
- ✅ Component + integration tests

**Dependencies**: Story 8.1, next-intl (existing)

---

### 8.4: Company Context Preview & Chat UX Enhancements
**Points: 8 | Duration: 5 days**

**What**: Show users how context affects responses, with change history and revert capability.

**Key Tasks**:
- Add context indicator to chat ("Contexto aplicado: {industry}")
- Create preview modal showing context structure + token estimate
- Build demo chat showing CON/SIN CONTEXTO comparisons
- Implement change history with revert functionality
- Add backend endpoints for /history and /revert/:version
- Store context version info with messages (audit trail)

**Deliverables**:
- ✅ Chat UI indicator component
- ✅ Context preview modal
- ✅ Demo chat with examples
- ✅ Change history + revert endpoints
- ✅ Responsive design + tests

**Dependencies**: Story 8.1, Story 8.3, Chat module (existing)

---

### 8.5: Company Context Caching & Performance Optimization
**Points: 8 | Duration: 5 days**

**What**: Optimize context retrieval with Redis caching and request coalescing.

**Key Tasks**:
- Create CacheService abstraction (get/set/del operations)
- Implement Redis cache with 1-hour TTL
- Add request coalescing (deduplicate concurrent requests)
- Integrate cache into TenantContextService
- Add metrics: cache hits/misses, latency percentiles
- Ensure graceful degradation if Redis unavailable

**Performance Target**: <50ms latency with cache hit (vs ~100-150ms DB query)

**Deliverables**:
- ✅ CacheService + configuration
- ✅ Request coalescing logic
- ✅ Prometheus metrics
- ✅ Performance + load tests
- ✅ Redis health checks

**Dependencies**: Story 8.1, Redis (or Docker)

---

### 8.6: Security Hardening & Comprehensive Testing
**Points: 13 | Duration: 8 days**

**What**: Prevent exploits, ensure data integrity, maintain compliance.

**Key Tasks**:
- Implement prompt injection detection (20+ patterns)
- Add input validation (2000 char max, enum constraints)
- Create audit logging service (all mutations tracked)
- Implement rate limiting (10 updates/hour per tenant)
- Add context version snapshots for rollback
- Implement GDPR export/delete endpoints
- Security tests: penetration, multi-tenant isolation, load under attack
- Document security model + incident procedures

**Security Guarantees**:
- ✅ Prompt injection detection + prevention
- ✅ Multi-tenant isolation verified
- ✅ SQL injection protected (Prisma)
- ✅ XSS prevention (frontend sanitization)
- ✅ Rate limiting + CSRF protection
- ✅ Audit trail (90-day retention)

**Deliverables**:
- ✅ Injection detection service
- ✅ Audit logging + data retention
- ✅ Rate limiting guard
- ✅ Security tests (pen tests, MT isolation)
- ✅ GDPR compliance endpoints
- ✅ Security documentation

**Dependencies**: Story 8.1, Story 8.2 (AI Worker)

---

## Implementation Timeline

```
Week 1-2:  Stories 8.1 & 8.2 (Database + API + AI Worker)
           - Database migration
           - Backend service + endpoints
           - AI Worker prompt enhancement
           - Basic testing

Week 3-4:  Stories 8.3 & 8.4 (Frontend UI + UX)
           - Context management form
           - Settings page integration
           - Chat indicator + preview
           - Change history

Week 5-6:  Stories 8.5 & 8.6 (Performance + Security)
           - Redis caching
           - Prompt injection detection
           - Audit logging
           - Comprehensive testing
           - Security review

Post-release: Monitoring + refinement
```

---

## Technical Architecture

### Data Flow

```
┌─────────────────────────────────┐
│ Admin: Settings > Organization  │
│        Configure Context         │
└──────────────┬──────────────────┘
               │
        Story 8.3 (UI Form)
               │
               ▼
    ┌──────────────────────┐
    │ POST /api/tenant/    │
    │ context (validated)  │
    │                      │
    │ Story 8.1 (Backend)  │
    └──────────┬───────────┘
               │
         ┌─────▼──────┐
         │  PostgreSQL │
         │  JSONB      │
         └─────┬──────┘
               │
         Redis Cache
      Story 8.5
               │
               ▼
┌────────────────────────────────┐
│ User: Chat interface            │
│ Sends message                   │
└──────────────┬─────────────────┘
               │
               ▼
    ┌──────────────────────┐
    │ GET /api/tenant/     │
    │ context (cached)     │
    │                      │
    │ Story 8.5 (Cache)    │
    │ Story 8.6 (Validate) │
    └──────────┬───────────┘
               │
               ▼
    ┌──────────────────────┐
    │ POST /chat/stream    │
    │ with company_context │
    │                      │
    │ Story 8.2 (Backend)  │
    └──────────┬───────────┘
               │
               ▼
    ┌──────────────────────┐
    │ FastAPI AI Worker    │
    │ - Get context        │
    │ - Detect injection   │
    │ - Build enhanced     │
    │   prompt             │
    │ - Call OpenAI        │
    │ - Stream response    │
    │                      │
    │ Story 8.2 (AI)       │
    │ Story 8.6 (Security) │
    └──────────┬───────────┘
               │
               ▼
    ┌──────────────────────┐
    │ Frontend: Chat UI    │
    │ - Display indicator  │
    │ - Render response    │
    │ - Show preview       │
    │                      │
    │ Story 8.3 & 8.4 (UI) │
    └──────────────────────┘
```

### Database Schema Changes (Story 8.1)

```sql
-- Tenant table additions
ALTER TABLE "Tenant" ADD COLUMN "companyContext" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "Tenant" ADD COLUMN "contextUpdatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE "Tenant" ADD COLUMN "contextVersion" INT DEFAULT 1;
CREATE INDEX idx_tenant_context ON "Tenant" USING GIN("companyContext");

-- New table: ContextVersion (Story 8.4 + 8.6)
CREATE TABLE "ContextVersion" (
  id UUID PRIMARY KEY,
  tenantId UUID NOT NULL REFERENCES "Tenant"(id) ON DELETE CASCADE,
  version INT NOT NULL,
  snapshot JSONB NOT NULL,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenantId, version)
);

-- New table: AuditLog (Story 8.6)
CREATE TABLE "AuditLog" (
  id UUID PRIMARY KEY,
  tenantId UUID NOT NULL REFERENCES "Tenant"(id) ON DELETE CASCADE,
  userId UUID NOT NULL REFERENCES "User"(id),
  operation VARCHAR(20) NOT NULL, -- CREATE, UPDATE, DELETE, REVERT
  oldValue JSONB,
  newValue JSONB,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  ipAddress INET,
  userAgent TEXT
);
CREATE INDEX idx_audit_tenant_timestamp ON "AuditLog"(tenantId, timestamp);
```

### API Endpoints Summary (Story 8.1)

```
GET    /api/tenant/context               → Retrieve context
POST   /api/tenant/context               → Create/update context
PATCH  /api/tenant/context/{field}       → Update single field
DELETE /api/tenant/context               → Reset context
GET    /api/tenant/context/history       → Context change history
POST   /api/tenant/context/revert/{v}    → Revert to version
GET    /api/tenant/context/export        → GDPR export
POST   /api/tenant/context/purge         → GDPR delete
```

### Frontend Components (Stories 8.3 + 8.4)

```
Settings/Organization/Context/
├── ContextForm (8.3)
│   ├── TextField (description, etc)
│   ├── SelectField (industry, etc)
│   └── TagsField (products, goals, etc)
├── ContextPreviewModal (8.4)
│   ├── Field display
│   └── Token estimate
├── DemoChatPreview (8.4)
│   ├── Example 1: Strategy
│   ├── Example 2: Product
│   └── Example 3: Technical
├── ContextChangeHistory (8.4)
│   ├── Version list
│   └── Revert buttons
└── ResetModal (8.3)

Chat/
├── ContextAppliedIndicator (8.4)
└── ChatMessage [MODIFIED] (8.4)
    └── Store contextVersionUsed
```

---

## Key Features by Story

| Feature | Story | Status |
|---------|-------|--------|
| Database schema | 8.1 | ✅ Defined |
| REST API | 8.1 | ✅ Defined |
| Multi-tenant validation | 8.1 | ✅ Defined |
| Prompt injection detection | 8.2 | ✅ Defined |
| AI prompt enhancement | 8.2 | ✅ Defined |
| Token usage tracking | 8.2 | ✅ Defined |
| Settings form UI | 8.3 | ✅ Defined |
| Form validation | 8.3 | ✅ Defined |
| Auto-save drafts | 8.3 | ✅ Defined |
| Localization | 8.3 | ✅ Defined |
| Chat indicator | 8.4 | ✅ Defined |
| Preview modal | 8.4 | ✅ Defined |
| Demo chat | 8.4 | ✅ Defined |
| Change history | 8.4 | ✅ Defined |
| Version rollback | 8.4 | ✅ Defined |
| Redis caching | 8.5 | ✅ Defined |
| Request coalescing | 8.5 | ✅ Defined |
| Performance metrics | 8.5 | ✅ Defined |
| Audit logging | 8.6 | ✅ Defined |
| Rate limiting | 8.6 | ✅ Defined |
| GDPR export/delete | 8.6 | ✅ Defined |
| Security tests | 8.6 | ✅ Defined |

---

## Risk & Mitigation

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Prompt injection | High | Story 8.6: Detection + escaping + tests |
| Multi-tenant data leakage | Critical | Story 8.1: Row-level security + tests |
| Performance degradation | Medium | Story 8.5: Redis caching + benchmarks |
| Context inconsistency | Medium | Story 8.1: Version tracking + snapshots |
| Rate limit bypass | Low | Story 8.6: Redis-backed + distributed |
| Data loss on delete | Low | Story 8.6: Audit logs + backup retention |

---

## Success Metrics

**Adoption**: 60%+ of companies configure context within 30 days

**Response Quality**: +40% better user satisfaction scores (A/B test feedback)

**Performance**: <50ms latency with cached context (vs 100-150ms before)

**Security**: 0 prompt injection exploits, 100% multi-tenant isolation maintained

**Reliability**: >99.9% uptime, <1% error rate under load

---

## Post-Implementation Checklist

- [ ] All 6 stories completed and merged
- [ ] Database migrations applied to production
- [ ] Performance benchmarks met (<50ms latency)
- [ ] Security penetration tests passed
- [ ] Load tests show <1% error rate
- [ ] Audit logging functional
- [ ] GDPR export/delete tested
- [ ] Localization complete (ES/EN)
- [ ] Documentation updated (API, security, troubleshooting)
- [ ] Monitoring/alerts configured
- [ ] Team trained on new features
- [ ] Launch communication prepared

---

## Files Created

```
docs/stories/
├── 8.1.company-context-database-api.md
├── 8.2.ai-worker-context-integration.md
├── 8.3.ui-context-management-form.md
├── 8.4.context-preview-and-ux.md
├── 8.5.caching-and-performance.md
├── 8.6.security-and-comprehensive-testing.md
└── EPIC-8-COMPANY-CONTEXT-SUMMARY.md [THIS FILE]
```

---

## Next Steps

1. **Review**: Product team reviews and approves story set
2. **Planning**: Prioritize stories for sprint assignment
3. **Capacity**: Confirm team capacity (estimate ~42 story points)
4. **Schedule**: Assign to 3-4 sprints
5. **Kickoff**: Distribute stories to engineers
6. **Monitor**: Weekly progress tracking and roadblock resolution

---

## Questions & Clarifications

**Q: Can we implement this in fewer stories?**
A: Theoretically yes, but it would violate single-responsibility principle and make stories too large (20+ points) to manage effectively.

**Q: What if we skip security testing (8.6)?**
A: Not recommended. Prompt injection is a critical risk. At minimum, implement detection + input validation.

**Q: Can stories be parallelized?**
A: Partially. 8.1 must come first (database + API). Then 8.2 and 8.3 can run in parallel. 8.4, 8.5, 8.6 depend on 8.1-8.3.

**Q: What's the MVP?**
A: Stories 8.1 + 8.2 + 8.3 = minimum viable product (context works but no caching/history/security hardening).

---

**Epic Owner**: [Product Manager]
**Technical Lead**: [Backend Engineer]
**Created**: Nov 5, 2024
**Last Updated**: Nov 5, 2024
