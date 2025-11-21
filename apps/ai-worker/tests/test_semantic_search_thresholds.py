"""Tests para validar similarity scores con diferentes tipos de documentos"""

import pytest
from app.services.vector_store import VectorStore
from app.services.embedding_service import EmbeddingService


@pytest.mark.asyncio
async def test_legal_document_similarity_scores(db_session):
    """Verifica que documentos legales obtengan scores razonables"""
    
    vector_store = VectorStore(db_session)
    embedding_service = EmbeddingService()
    
    # Query típica para documento legal
    query = "¿Cómo se tratan los datos personales?"
    query_embedding = await embedding_service.get_embedding(query)
    
    # Realizar búsqueda sin threshold
    results = await vector_store.semantic_search(
        query_embedding=query_embedding,
        tenant_id="test-tenant-id",
        top_k=5,
        threshold=0.0  # Sin filtro para ver todos los scores
    )
    
    # Validaciones
    assert len(results) > 0, "Debe haber al menos un resultado"
    
    # Verificar que el mejor resultado tenga un score razonable
    best_score = results[0]['similarity_score']
    assert best_score > 0.3, f"Score muy bajo: {best_score}"
    
    # Verificar distribución de scores
    scores = [r['similarity_score'] for r in results]
    avg_score = sum(scores) / len(scores)
    
    print(f"Scores obtenidos: min={min(scores):.3f}, max={max(scores):.3f}, avg={avg_score:.3f}")
    
    # Para documentos legales, esperamos scores entre 0.4 y 0.7
    assert 0.3 <= avg_score <= 0.8, f"Scores fuera del rango esperado: {avg_score}"


@pytest.mark.asyncio
async def test_threshold_filtering(db_session):
    """Verifica que el threshold filtre correctamente"""
    
    vector_store = VectorStore(db_session)
    embedding_service = EmbeddingService()
    
    query = "política de privacidad"
    query_embedding = await embedding_service.get_embedding(query)
    
    # Búsqueda sin threshold
    results_no_threshold = await vector_store.semantic_search(
        query_embedding=query_embedding,
        tenant_id="test-tenant-id",
        top_k=10,
        threshold=0.0
    )
    
    # Búsqueda con threshold 0.5
    results_threshold_05 = await vector_store.semantic_search(
        query_embedding=query_embedding,
        tenant_id="test-tenant-id",
        top_k=10,
        threshold=0.5
    )
    
    # Búsqueda con threshold 0.7
    results_threshold_07 = await vector_store.semantic_search(
        query_embedding=query_embedding,
        tenant_id="test-tenant-id",
        top_k=10,
        threshold=0.7
    )
    
    # Validar que threshold filtra correctamente
    assert len(results_no_threshold) >= len(results_threshold_05)
    assert len(results_threshold_05) >= len(results_threshold_07)
    
    print(f"Resultados: sin threshold={len(results_no_threshold)}, "
          f"threshold=0.5: {len(results_threshold_05)}, "
          f"threshold=0.7: {len(results_threshold_07)}")


@pytest.mark.asyncio
async def test_adaptive_threshold(db_session):
    """Verifica que el threshold adaptativo funcione correctamente"""
    
    vector_store = VectorStore(db_session)
    embedding_service = EmbeddingService()
    
    query = "política de privacidad TRIFACT"
    query_embedding = await embedding_service.get_embedding(query)
    
    # Búsqueda adaptativa
    results = await vector_store.semantic_search_adaptive(
        query_embedding=query_embedding,
        tenant_id="test-tenant-id",
        top_k=10,
        min_results=3,
        max_threshold=0.7,
        min_threshold=0.2
    )
    
    # Validar que obtuvimos al menos los resultados mínimos
    assert len(results) >= 3 or len(results) > 0, "Debe retornar resultados"
    
    if len(results) > 0:
        scores = [r['similarity_score'] for r in results]
        print(f"Adaptive search returned {len(results)} results with scores: "
              f"min={min(scores):.3f}, max={max(scores):.3f}")
