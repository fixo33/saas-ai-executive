# Risk Profile: Story 8.7

Date: 2025-11-20
Reviewer: Quinn (Test Architect)

## Executive Summary

- Total Risks Identified: 5
- Critical Risks: 0
- High Risks: 1
- Medium Risks: 2
- Low Risks: 2
- Risk Score: 85/100

## Risk Matrix

| Risk ID  | Description                                 | Probability | Impact     | Score | Priority |
|----------|---------------------------------------------|-------------|------------|-------|----------|
| TEST-001 | Untested group filtering breaks in prod    | Medium (2)  | High (3)   | 6     | High     |
| PERF-001 | JOIN query degrades search latency         | Medium (2)  | Medium (2) | 4     | Medium   |
| DATA-001 | Duplicate chunks from multi-group docs     | Low (1)     | Medium (2) | 2     | Low      |
| OPS-001  | No production monitoring for new queries   | Medium (2)  | Medium (2) | 4     | Medium   |
| TECH-001 | langchain-postgres dependency not utilized | Low (1)     | Low (1)    | 1     | Low      |

## Detailed Risk Register

### TEST-001: Untested Group Filtering Logic (HIGH RISK) Ì¥¥

**Score: 6** (Probability: Medium, Impact: High)

**Category:** Technical Risk

**Description:**  
La l√≥gica de JOIN para filtrado por grupos no tiene pruebas unitarias. Si falla en producci√≥n, los usuarios podr√≠an ver documentos de grupos incorrectos o ning√∫n resultado.

**Affected Components:**
- `apps/ai-worker/app/services/vector_store.py` (semantic_search)
- `apps/ai-worker/app/services/chat_service.py` (generate_response_stream)

**Probability: Medium (2/3)** - 40% likelihood
- ‚úÖ E2E tests existen y pasan
- ‚ùå Sin pruebas unitarias para aislar la l√≥gica
- ‚ùå Query SQL complejo con 3 JOINs
- ‚ö†Ô∏è Edge cases (empty list, None) manejados pero no testeados

**Impact: High (3/3)** - Severe consequences
- Ì¥¥ **Funcionalidad cr√≠tica:** Filtrado afecta calidad de respuestas
- Ì¥¥ **Experiencia de usuario:** Respuestas incorrectas da√±an confianza
- Ì¥¥ **Seguridad indirecta:** Posible leakage entre grupos (aunque tenant_id protege)

**Mitigation:**
1. **Immediate (P0):** Crear `test_vector_store_group_filtering.py` con 5 tests
2. **Verification:** Ejecutar Task 4 verification (test filtrado cruzado)
3. **Monitoring:** Log resultados por grupo en producci√≥n (primeras 2 semanas)

**Testing Requirements:**
- Unit test: Single group filtering
- Unit test: Multiple group filtering (UNION behavior)
- Unit test: No groups (default all-tenant behavior)
- Unit test: Empty list edge case
- Integration test: Cross-group leakage prevention

**Residual Risk:** LOW - Con tests, riesgo se reduce a score 2 (Low probability, Medium impact)

**Owner:** dev  
**Timeline:** Before merge to main

---

### PERF-001: JOIN Query Performance Degradation (MEDIUM RISK) Ìø°

**Score: 4** (Probability: Medium, Impact: Medium)

**Category:** Performance Risk

**Description:**  
El JOIN con `document_group_memberships` agrega complejidad a queries de b√∫squeda vectorial. En bases de datos grandes (>10k documentos), podr√≠a degradar latencia > 20%.

**Affected Components:**
- `apps/ai-worker/app/services/vector_store.py` (semantic_search query)
- PostgreSQL query planner

**Probability: Medium (2/3)** - 40% likelihood
- ‚ö†Ô∏è Depende del volumen de datos (actual: probablemente bajo)
- ‚ö†Ô∏è Postgres query planner puede no usar √≠ndices √≥ptimos
- ‚úÖ √çndices apropiados existen

**Impact: Medium (2/3)** - Moderate consequences
- Ìø° **User experience:** Respuestas 100-300ms m√°s lentas (perceptible)
- Ìø° **Escalabilidad:** Problema crece con volumen de datos
- ‚úÖ **Workaround disponible:** Desnormalizar group_ids si necesario

**Mitigation:**
1. **Production monitoring:** Agregar logging de query execution time
2. **Benchmark test (P1):** Comparar latencia con/sin group_ids
3. **Query optimization (P1):** Ejecutar `EXPLAIN ANALYZE` en staging
4. **Fallback strategy:** Si > 20% degradaci√≥n, denormalizar a `metadata_`

**Testing Requirements:**
- Performance test: Benchmark con 1k, 10k, 100k chunks
- Load test: Concurrent searches con group filtering
- Query plan analysis: Verify index usage

**Residual Risk:** LOW - Con monitoring, detectamos problemas temprano

**Owner:** dev (immediate), ops (long-term)  
**Timeline:** Monitoring before production deploy, benchmark within 2 sprints

---

### DATA-001: Duplicate Chunks from Multi-Group Documents (LOW RISK) Ìø¢

**Score: 2** (Probability: Low, Impact: Medium)

**Category:** Data Risk

**Description:**  
Si un documento pertenece a m√∫ltiples grupos seleccionados, el JOIN podr√≠a retornar chunks duplicados (mismo chunk ID m√∫ltiples veces).

**Affected Components:**
- `apps/ai-worker/app/services/vector_store.py` (semantic_search)

**Probability: Low (1/3)** - <20% likelihood
- ‚úÖ SQLAlchemy probablemente deduplicates por defecto
- ‚ö†Ô∏è No confirmado expl√≠citamente
- ‚ö†Ô∏è Uso t√≠pico: usuarios seleccionan 1-2 grupos, no overlap com√∫n

**Impact: Medium (2/3)** - Moderate consequences
- ÔøΩÔøΩ **Citation quality:** Duplicate citations en UI
- Ìø° **Token usage:** Contexto duplicado consume tokens innecesariamente
- ‚úÖ **No data corruption:** Solo presentaci√≥n afectada

**Mitigation:**
1. **Verification test:** Crear test con documento en 2 grupos, verificar no-duplicaci√≥n
2. **If confirmed issue:** Add `.distinct()` to SQLAlchemy query
3. **UI fallback:** Frontend deduplicates por `document_id` si necesario

**Code Fix (if needed):**
```python
stmt = (
    select(...)
    .distinct()  # Add if duplication confirmed
    .join(...)
)
```

**Residual Risk:** MINIMAL - F√°cil de verificar y fix si ocurre

**Owner:** dev  
**Timeline:** Verification test in P1, fix only if confirmed

---

### OPS-001: No Production Monitoring for New Query Pattern (MEDIUM RISK) Ìø°

**Score: 4** (Probability: Medium, Impact: Medium)

**Category:** Operational Risk

**Description:**  
No hay m√©tricas espec√≠ficas para monitorear el performance o errores del nuevo patr√≥n de query con JOINs de grupos.

**Affected Components:**
- Production monitoring stack
- `apps/ai-worker/app/services/vector_store.py`

**Probability: Medium (2/3)** - 40% likelihood
- ‚ùå No metrics espec√≠ficos existen
- ‚ö†Ô∏è General error logging existe pero no granular
- ‚ö†Ô∏è Performance issues podr√≠an pasar desapercibidos inicialmente

**Impact: Medium (2/3)** - Moderate consequences
- Ìø° **Detection time:** Problemas detectados tarde (via user reports)
- Ìø° **Debug difficulty:** Falta contexto para troubleshooting
- ‚úÖ **No data loss:** Solo observability gap

**Mitigation:**
1. **Add query timing logs:** Log execution time para semantic_search con/sin grupos
2. **Add error context:** Include `group_ids` en error logs
3. **Dashboard metric (P2):** Grafana panel con latency by filter type

**Logging Enhancement:**
```python
start = time.time()
result = await self.db_session.execute(stmt)
duration_ms = (time.time() - start) * 1000

logger.info(
    f"Semantic search completed in {duration_ms:.2f}ms",
    extra={
        "tenant_id": tenant_id,
        "group_ids_count": len(group_ids) if group_ids else 0,
        "results_count": len(search_results),
        "duration_ms": duration_ms
    }
)
```

**Residual Risk:** LOW - Con logging, problemas son visibles

**Owner:** dev (logs), ops (dashboard)  
**Timeline:** Logs before production, dashboard P2

---

### TECH-001: langchain-postgres Dependency Not Utilized (LOW RISK) Ìø¢

**Score: 1** (Probability: Low, Impact: Low)

**Category:** Technical Debt

**Description:**  
AC2 menciona "refactor to use langchain-postgres" pero implementaci√≥n mantiene SQLAlchemy directo. Dependencia agregada a `requirements.txt` pero no usada.

**Affected Components:**
- `apps/ai-worker/requirements.txt` (unused dependency)
- `apps/ai-worker/app/services/vector_store.py` (manual SQL)

**Probability: Low (1/3)** - <20% likelihood
- ‚úÖ No impacta funcionalidad actual
- ‚ö†Ô∏è Dependency rot si nunca se usa
- ‚ö†Ô∏è Confusi√≥n para futuros desarrolladores

**Impact: Low (1/3)** - Minor consequences
- Ìø¢ **Maintenance:** Dependencia extra en requirements
- Ìø¢ **Confusion:** Dev future podr√≠a asumir que se usa
- ‚úÖ **No runtime impact**

**Mitigation:**
1. **Decision:** ¬øUsar langchain-postgres o remover dependencia?
2. **If remove:** Clean up `requirements.txt`
3. **If keep:** Plan refactor en backlog, document decision

**Recommendation:**  
**Mantener dependencia** por ahora para futuro refactor, pero document en AC que se decidi√≥ implementaci√≥n manual por compatibilidad con schema existente.

**Residual Risk:** NEGLIGIBLE

**Owner:** pm (decision), dev (execution)  
**Timeline:** Document decision now, refactor optional future

---

## Risk-Based Testing Strategy

### Priority 1: Critical Risk Tests (Must Have)

**TEST-001 Mitigation:**
1. Unit test suite para `VectorStore.semantic_search` con `group_ids`
2. Integration test verificando no-leakage entre grupos
3. Edge case tests (None, [], single, multiple)

**Estimated effort:** 2-3 hours

### Priority 2: High Risk Tests (Should Have)

**PERF-001 & OPS-001 Mitigation:**
1. Performance benchmark test
2. Query timing logs en c√≥digo
3. Load test con realistic data volume

**Estimated effort:** 3-4 hours

### Priority 3: Medium/Low Risk Tests (Nice to Have)

**DATA-001 Verification:**
1. Test document en m√∫ltiples grupos
2. Verify no duplication en results

**Estimated effort:** 1 hour

---

## Risk Acceptance Criteria

### Must Fix Before Production

‚úÖ All **Critical** risks (score 9): None  
‚ö†Ô∏è All **High** risks (score 6): **TEST-001** - Requires unit tests

### Can Deploy with Mitigation

‚úÖ **Medium** risks (score 4) con compensating controls:
- PERF-001: Deploy con monitoring logs
- OPS-001: Deploy con enhanced logging

### Accepted Risks

‚úÖ **Low** risks (score 2-3): Accept as-is
- DATA-001: Verify post-deploy, fix if confirmed
- TECH-001: Technical debt accepted

---

## Monitoring Requirements

Post-deployment monitoring for:

### Performance Metrics
- Query execution time (avg, p95, p99)
- Query execution time by filter type (no groups vs with groups)
- Result count distribution

### Operational Metrics
- Error rate for group filtering queries
- Group filter usage (how often users filter vs not)
- Multi-group selection frequency

### Business KPIs
- User satisfaction with filtered responses
- Response relevance scores by filter mode

---

## Risk Review Triggers

Review and update risk profile when:

1. **Performance issues reported** - Re-evaluate PERF-001
2. **Data volume grows 10x** - Re-assess all performance risks
3. **New group features added** - Re-evaluate integration complexity
4. **langchain-postgres refactor planned** - Update TECH-001
5. **Unit tests completed** - Close TEST-001

---

## Overall Risk Assessment

**Risk Score: 85/100** (Low-Medium Risk)

**Calculation:**
```
Base Score = 100
- High Risk (6): -10 points (TEST-001)
- Medium Risks (4): -5 points (PERF-001, OPS-001)
- Low Risks (2): -0 points
= 85/100
```

**Interpretation:**
- **85-100:** Low risk - Safe to deploy with standard precautions ‚úÖ
- **70-84:** Medium risk - Deploy with enhanced monitoring
- **50-69:** High risk - Requires mitigation before deploy
- **<50:** Critical risk - Do not deploy

**Recommendation:** **SAFE TO DEPLOY** after TEST-001 mitigation (unit tests added)

With unit tests (TEST-001 mitigated), score improves to **95/100** (Very Low Risk).
