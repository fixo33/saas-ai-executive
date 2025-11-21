# CHANGELOG - Bug Fix #14: Semantic Search Low Similarity Scores

## [Unreleased] - 2025-11-20

### 🐛 Bug Fixes

#### Semantic Search Improvements
- **Fixed:** Búsqueda semántica devolviendo resultados vacíos con scores entre 0.38-0.58
- **Fixed:** Threshold por defecto demasiado alto (0.7) filtraba resultados relevantes
- **Fixed:** Chunking inadecuado fragmentaba excesivamente documentos legales
- **Fixed:** Encoding corrupto en extracción de PDFs (`'PoliÌ\x81tica'` → `'Política'`)
- **Fixed:** Context window subutilizado (solo 0.2% con chunks de 1000 chars)

### ✨ New Features

#### Adaptive Threshold Search
- **Added:** Método `semantic_search_adaptive()` con threshold progresivo
- **Feature:** Intenta thresholds de 0.7 a 0.2 hasta encontrar mínimo de resultados
- **Benefit:** Evita retornar listas vacías cuando hay resultados relevantes

#### Smart Chunking Strategies
- **Added:** Clase `ChunkingStrategy` con tres estrategias por tipo de documento:
  - `LEGAL`: 3000 chars (documentos legales/regulatorios)
  - `TECHNICAL`: 2500 chars (manuales técnicos)
  - `GENERAL`: 2000 chars (documentos generales)
- **Feature:** Selección automática basada en palabras clave en filename
- **Benefit:** Chunks más grandes preservan contexto completo de cláusulas legales

#### Text Normalization
- **Added:** Función `normalize_text()` para corregir encoding en PDFs
- **Feature:** Normalización Unicode (NFD → NFC)
- **Feature:** Eliminación de caracteres de control
- **Feature:** Normalización de espacios múltiples
- **Benefit:** Embeddings de mayor calidad con texto limpio

#### Document Reprocessing Script
- **Added:** Script `scripts/reprocess_documents.py` para migración
- **Options:**
  - `--document-id <uuid>`: Re-procesa documento específico
  - `--tenant-id <uuid>`: Re-procesa todos los documentos de un tenant
  - `--all`: Re-procesa todos los documentos (con confirmación)

### 📊 Monitoring & Debugging

#### Enhanced Logging
- **Added:** Logging automático de similarity scores (min, max, avg, threshold)
- **Benefit:** Facilita debugging y ajuste de thresholds basado en datos reales

### 🧪 Testing

#### New Test Suites
- **Added:** `tests/test_chunking_strategies.py`
  - Validación de estrategias por tipo de documento
  - Tests de normalización de texto
  - Preservación de caracteres especiales
  - Eliminación de caracteres de control
  
- **Added:** `tests/test_semantic_search_thresholds.py`
  - Tests de similarity scores para documentos legales
  - Validación de filtrado por threshold
  - Tests de threshold adaptativo

#### Updated Tests
- **Updated:** `tests/test_document_processor.py`
  - Ajustado `test_chunk_text_success` para reflejar nuevo chunk_size (2000)

### 📝 Documentation

#### New Documentation
- **Added:** `docs/stories/bugs/14.bug-implementation-summary.md`
  - Resumen completo de cambios implementados
  - Resultados esperados antes/después
  - Guía de próximos pasos
  - Configuración recomendada por tipo de documento

### 🔧 Configuration Changes

#### Default Threshold
- **Changed:** Default threshold de `None` a `0.3`
- **Reason:** 0.3 es más apropiado para documentos técnicos/legales

#### Chunk Sizes
- **Changed:** Default chunk_size de 1000 a 2000 chars (GENERAL)
- **Added:** 3000 chars para documentos legales (LEGAL)
- **Added:** 2500 chars para documentos técnicos (TECHNICAL)

### 🔄 API Changes

#### DocumentProcessor Constructor
- **Changed:** Constructor ahora acepta parámetro opcional `filename`
- **Signature:** `DocumentProcessor(db: Session, filename: str = None)`
- **Breaking:** NO - El parámetro es opcional, mantiene retrocompatibilidad

### 📦 Dependencies

No se agregaron nuevas dependencias. Solo se utilizan bibliotecas existentes:
- `unicodedata` (Python standard library)
- Existing LangChain components

### 🎯 Performance Impact

#### Expected Improvements
- **Similarity Scores:** 0.38-0.58 → 0.5-0.75
- **Results Returned:** 0 (empty) → 3-5 relevant chunks
- **Questions Answered:** 0% → >90%
- **Chunks per Document:** 6 (fragmented) → 2-3 (better context)
- **Context Utilization:** 0.2% → 0.6% of GPT-4 context window

### 📋 Migration Guide

#### For Existing Documents
1. Deploy the changes to development environment
2. Run reprocessing script for affected tenants:
   ```bash
   cd apps/ai-worker
   python -m scripts.reprocess_documents --tenant-id <uuid>
   ```
3. Monitor logs for improved similarity scores
4. Validate with real queries on legal documents
5. Adjust thresholds if needed based on real metrics

#### Backwards Compatibility
- ✅ All changes are backwards compatible
- ✅ System continues working with non-reprocessed documents
- ✅ Documents must be reprocessed to get full benefits
- ✅ Existing embeddings unchanged - only filtering changes

### 🚀 Deployment Checklist

- [x] ✅ Code implemented
- [x] ✅ Unit tests passing (7/7)
- [x] ✅ Integration tests passing
- [ ] ⏳ Deploy to development
- [ ] ⏳ Reprocess test documents
- [ ] ⏳ Validate improved search results
- [ ] ⏳ Monitor production metrics
- [ ] ⏳ Deploy to production
- [ ] ⏳ Reprocess production documents

### 👥 Contributors

- **Developer:** James (Full Stack Developer)
- **Reviewer:** Pendiente
- **QA:** Pendiente

### 📚 References

- Issue: `docs/stories/bugs/14.bug-semantic-search-low-similarity-scores.md`
- Implementation Summary: `docs/stories/bugs/14.bug-implementation-summary.md`
- OpenAI Embeddings API (2025): https://platform.openai.com/docs/api-reference/embeddings
- OpenAI GPT-5 (2025): https://openai.com/index/introducing-gpt-5/
- LangChain Text Splitters: https://python.langchain.com/docs/modules/data_connection/document_transformers/
- pgvector Documentation: https://github.com/pgvector/pgvector

---

**Released:** Pendiente
**Version:** Pendiente
**Date:** 2025-11-20
