"""
Integration tests for POST /ai/generate endpoint

This module tests the complete integration of the generation endpoint including:
- Full RAG pipeline execution
- Database operations
- API request/response handling
- Error scenarios and edge cases
"""

import pytest
import json
import uuid
from unittest.mock import AsyncMock, patch, MagicMock
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.main import app
from app.models import Document, DocumentChunk, ChatSession, ChatMessage


class TestGenerationEndpoint:
    """Integration tests for the generation endpoint"""

    @pytest.fixture
    async def client(self):
        """Create test client"""
        async with AsyncClient(app=app, base_url="http://test") as ac:
            yield ac

    @pytest.fixture
    async def test_tenant(self, db_session: AsyncSession):
        """Create test tenant"""
        tenant_id = str(uuid.uuid4())
        tenant = ChatSession(
            id=str(uuid.uuid4()),
            tenant_id=tenant_id,
            created_at="2025-01-01T00:00:00Z"
        )
        db_session.add(tenant)
        await db_session.commit()
        yield tenant_id

    @pytest.fixture
    async def test_session(self, db_session: AsyncSession):
        """Create test chat session"""
        tenant_id = str(uuid.uuid4())
        session_id = str(uuid.uuid4())

        # Create tenant first
        tenant = ChatSession(
            id=str(uuid.uuid4()),
            tenant_id=tenant_id,
            created_at="2025-01-01T00:00:00Z"
        )
        db_session.add(tenant)
        await db_session.commit()

        # Create session
        session = ChatSession(
            id=session_id,
            tenant_id=tenant_id,
            created_at="2025-01-01T00:00:00Z"
        )
        db_session.add(session)
        await db_session.commit()
        yield session_id, tenant_id

    @pytest.fixture
    async def test_documents_with_chunks(self, db_session: AsyncSession):
        """Create test documents with chunks and embeddings"""
        tenant_id = str(uuid.uuid4())
        doc_id = str(uuid.uuid4())
        doc = Document(
            id=doc_id,
            tenant_id=tenant_id,
            filename="test_financial_report.pdf",
            file_type="pdf",
            file_path="/tmp/test.pdf",
            file_size_bytes=1024,
            processing_status="completed",
            metadata_={"source": "test"},
            upload_date="2025-01-01T00:00:00Z"
        )
        db_session.add(doc)
        await db_session.commit()

        # Create chunks with mock embeddings
        chunks = []
        for i in range(5):
            chunk_id = str(uuid.uuid4())
            chunk = DocumentChunk(
                id=chunk_id,
                document_id=doc_id,
                tenant_id=tenant_id,
                chunk_index=i,
                content=f"This is chunk {i+1} content about financial performance and revenue growth in Q3 2025. The company showed strong results with increased profitability.",
                # Note: embedding field would be set by actual pgvector operations
                metadata_={"page": i+1}
            )
            chunks.append(chunk)
            db_session.add(chunk)

        await db_session.commit()
        yield doc_id, [chunk.id for chunk in chunks], tenant_id

    @pytest.mark.asyncio
    async def test_generate_endpoint_success_spanish(self, client: AsyncClient, test_session, test_documents_with_chunks):
        """Test successful generation endpoint with Spanish language"""
        # Extract session_id and tenant_id from fixture
        session_id, tenant_id = test_session
        doc_id, chunk_ids, doc_tenant_id = test_documents_with_chunks

        # Mock the external dependencies
        with patch('app.services.embedding_service.EmbeddingService') as mock_embedding_class, \
             patch('app.services.llm_service.LLMService') as mock_llm_class:

            # Setup embedding service mock
            mock_embedding = AsyncMock()
            mock_embedding.generate_embedding.return_value = [0.1] * 3072
            mock_embedding_class.return_value = mock_embedding

            # Setup LLM service mock
            mock_llm = AsyncMock()
            mock_llm.generate_completion.return_value = """## Opciones

1. **Expansión a nuevos mercados** - Basado en el crecimiento del 15% en Q3
2. **Lanzamiento de nuevos productos** - Aprovechando la rentabilidad actual

## Recomendación

**Recomiendo la expansión a nuevos mercados** debido al fuerte crecimiento demostrado y la sólida posición financiera.

## Plan de Acción

1. **Mes 1-2:** Investigación de mercados objetivo
2. **Mes 3-4:** Preparación de entrada al mercado
3. **Mes 5-6:** Lanzamiento piloto"""
            mock_llm.health_check.return_value = {"status": "healthy"}
            mock_llm_class.return_value = mock_llm

            # Prepare request
            request_data = {
                "query_text": "¿Cuál es la mejor estrategia para el próximo trimestre basándonos en los resultados financieros?",
                "tenant_id": tenant_id,
                "language": "es",
                "session_id": session_id
            }

            # Execute request
            response = await client.post("/ai/generate", json=request_data)

            # Assert response
            assert response.status_code == 200
            data = response.json()

            assert "response_text" in data
            assert "citations" in data
            assert "session_id" in data
            assert data["session_id"] == session_id

            # Verify response structure contains Spanish sections
            assert "## Opciones" in data["response_text"]
            assert "## Recomendación" in data["response_text"]
            assert "## Plan de Acción" in data["response_text"]

            # Verify citations structure
            citations = data["citations"]
            assert isinstance(citations, list)
            if citations:  # If citations are returned
                for citation in citations:
                    assert "document_id" in citation
                    assert "document_name" in citation
                    assert "chunk_content" in citation
                    assert "relevance_score" in citation
                    assert isinstance(citation["relevance_score"], (int, float))
                    assert 0 <= citation["relevance_score"] <= 1

    @pytest.mark.asyncio
    async def test_generate_endpoint_success_english(self, client: AsyncClient, test_session, test_documents_with_chunks):
        """Test successful generation endpoint with English language"""
        # Extract session_id and tenant_id from fixture
        session_id, tenant_id = test_session

        with patch('app.services.embedding_service.EmbeddingService') as mock_embedding_class, \
             patch('app.services.llm_service.LLMService') as mock_llm_class:

            # Setup mocks
            mock_embedding = AsyncMock()
            mock_embedding.generate_embedding.return_value = [0.1] * 3072
            mock_embedding_class.return_value = mock_embedding

            mock_llm = AsyncMock()
            mock_llm.generate_completion.return_value = """## Options

1. **Market Expansion** - Based on 15% Q3 growth
2. **Product Development** - Leveraging current profitability

## Recommendation

**I recommend market expansion** due to demonstrated strong growth and solid financial position.

## Action Plan

1. **Months 1-2:** Market research and analysis
2. **Months 3-4:** Market entry preparation
3. **Months 5-6:** Pilot launch"""
            mock_llm.health_check.return_value = {"status": "healthy"}
            mock_llm_class.return_value = mock_llm

            # Prepare request
            request_data = {
                "query_text": "What is the best strategy for next quarter based on financial results?",
                "tenant_id": tenant_id,
                "language": "en",
                "session_id": session_id
            }

            # Execute request
            response = await client.post("/ai/generate", json=request_data)

            # Assert response
            assert response.status_code == 200
            data = response.json()

            # Verify English sections
            assert "## Options" in data["response_text"]
            assert "## Recommendation" in data["response_text"]
            assert "## Action Plan" in data["response_text"]

    @pytest.mark.asyncio
    async def test_generate_endpoint_invalid_tenant_id(self, client: AsyncClient, test_session):
        """Test endpoint with invalid tenant_id format"""
        request_data = {
            "query_text": "Test query",
            "tenant_id": "invalid-uuid",
            "language": "es",
            "session_id": test_session
        }

        response = await client.post("/ai/generate", json=request_data)

        assert response.status_code == 400
        error_data = response.json()
        assert "error" in error_data
        assert error_data["error"]["code"] == "VALIDATION_ERROR"

    @pytest.mark.asyncio
    async def test_generate_endpoint_invalid_language(self, client: AsyncClient, test_session, test_tenant):
        """Test endpoint with invalid language"""
        request_data = {
            "query_text": "Test query",
            "tenant_id": test_tenant,
            "language": "invalid",
            "session_id": test_session
        }

        response = await client.post("/ai/generate", json=request_data)

        assert response.status_code == 400
        error_data = response.json()
        assert error_data["error"]["code"] == "VALIDATION_ERROR"

    @pytest.mark.asyncio
    async def test_generate_endpoint_empty_query(self, client: AsyncClient, test_session, test_tenant):
        """Test endpoint with empty query"""
        request_data = {
            "query_text": "",
            "tenant_id": test_tenant,
            "language": "es",
            "session_id": test_session
        }

        response = await client.post("/ai/generate", json=request_data)

        assert response.status_code == 400
        error_data = response.json()
        assert error_data["error"]["code"] == "VALIDATION_ERROR"

    @pytest.mark.asyncio
    async def test_generate_endpoint_no_documents_for_tenant(self, client: AsyncClient):
        """Test endpoint with tenant that has no documents"""
        # Create session for tenant with no documents
        new_tenant_id = str(uuid.uuid4())
        new_session_id = str(uuid.uuid4())

        with patch('app.services.embedding_service.EmbeddingService') as mock_embedding_class, \
             patch('app.services.llm_service.LLMService') as mock_llm_class:

            # Setup mocks
            mock_embedding = AsyncMock()
            mock_embedding.generate_embedding.return_value = [0.1] * 3072
            mock_embedding_class.return_value = mock_embedding

            mock_llm = AsyncMock()
            mock_llm.health_check.return_value = {"status": "healthy"}
            mock_llm_class.return_value = mock_llm

            request_data = {
                "query_text": "Test query",
                "tenant_id": new_tenant_id,
                "language": "es",
                "session_id": new_session_id
            }

            response = await client.post("/ai/generate", json=request_data)

            # Should return 200 with "no documents" message
            assert response.status_code == 200
            data = response.json()
            assert "response_text" in data
            assert "citations" in data
            assert data["citations"] == []  # No citations when no documents
            assert "No hay documentos disponibles" in data["response_text"]  # Spanish no-docs message

    @pytest.mark.asyncio
    async def test_generate_endpoint_llm_service_error(self, client: AsyncClient, test_session, test_tenant, test_documents_with_chunks):
        """Test endpoint handling of LLM service errors"""
        with patch('app.services.embedding_service.EmbeddingService') as mock_embedding_class, \
             patch('app.services.llm_service.LLMService') as mock_llm_class:

            # Setup mocks to simulate LLM failure
            mock_embedding = AsyncMock()
            mock_embedding.generate_embedding.return_value = [0.1] * 3072
            mock_embedding_class.return_value = mock_embedding

            mock_llm = AsyncMock()
            mock_llm.generate_completion.side_effect = Exception("OpenAI API error")
            mock_llm.health_check.return_value = {"status": "healthy"}
            mock_llm_class.return_value = mock_llm

            request_data = {
                "query_text": "Test query",
                "tenant_id": test_tenant,
                "language": "es",
                "session_id": test_session
            }

            response = await client.post("/ai/generate", json=request_data)

            # Should return 503 for LLM errors
            assert response.status_code == 503
            error_data = response.json()
            assert error_data["error"]["code"] == "LLM_GENERATION_ERROR"
            assert "AI service temporarily unavailable" in error_data["error"]["message"]

    @pytest.mark.asyncio
    async def test_generate_endpoint_missing_required_fields(self, client: AsyncClient):
        """Test endpoint with missing required fields"""
        # Missing query_text
        request_data = {
            "tenant_id": str(uuid.uuid4()),
            "language": "es",
            "session_id": str(uuid.uuid4())
        }

        response = await client.post("/ai/generate", json=request_data)

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    async def test_generate_endpoint_request_too_long(self, client: AsyncClient, test_session, test_tenant):
        """Test endpoint with query text exceeding maximum length"""
        long_query = "Test query " * 100  # Very long query

        request_data = {
            "query_text": long_query,
            "tenant_id": test_tenant,
            "language": "es",
            "session_id": test_session
        }

        response = await client.post("/ai/generate", json=request_data)

        assert response.status_code == 422  # Validation error for max length

    @pytest.mark.asyncio
    async def test_health_check_endpoint(self, client: AsyncClient):
        """Test the health check endpoint"""
        with patch('app.services.llm_service.LLMService') as mock_llm_class:
            mock_llm = AsyncMock()
            mock_llm.health_check.return_value = {
                "status": "healthy",
                "latency_seconds": 0.5,
                "model": "gpt-5",
                "response_preview": "OK"
            }
            mock_llm_class.return_value = mock_llm

            response = await client.get("/ai/health")

            assert response.status_code == 200
            data = response.json()
            assert data["status"] == "healthy"
            assert "services" in data
            assert "llm" in data["services"]
            assert data["services"]["llm"]["status"] == "healthy"

    @pytest.mark.asyncio
    async def test_chat_message_persistence(self, client: AsyncClient, test_session, test_tenant, test_documents_with_chunks, db_session: AsyncSession):
        """Test that chat messages are properly saved to database"""
        with patch('app.services.embedding_service.EmbeddingService') as mock_embedding_class, \
             patch('app.services.llm_service.LLMService') as mock_llm_class:

            # Setup mocks
            mock_embedding = AsyncMock()
            mock_embedding.generate_embedding.return_value = [0.1] * 3072
            mock_embedding_class.return_value = mock_embedding

            mock_llm = AsyncMock()
            mock_llm.generate_completion.return_value = "Test response with citations"
            mock_llm.health_check.return_value = {"status": "healthy"}
            mock_llm_class.return_value = mock_llm

            request_data = {
                "query_text": "Test query for persistence",
                "tenant_id": test_tenant,
                "language": "es",
                "session_id": test_session
            }

            # Execute request
            response = await client.post("/ai/generate", json=request_data)
            assert response.status_code == 200

            # Verify chat message was saved to database
            from sqlalchemy import select
            stmt = select(ChatMessage).where(
                ChatMessage.session_id == test_session,
                ChatMessage.role == "assistant"
            )
            result = await db_session.execute(stmt)
            saved_message = result.scalar_one_or_none()

            assert saved_message is not None
            assert saved_message.session_id == test_session
            assert saved_message.role == "assistant"
            assert saved_message.content == "Test response with citations"
            assert saved_message.citations is not None  # Should have citations

            # Verify citations are properly formatted in database
            citations = json.loads(saved_message.citations)
            assert isinstance(citations, list)

    @pytest.mark.asyncio
    async def test_full_integration_with_real_prompt_template(self, client: AsyncClient, test_session, test_tenant, test_documents_with_chunks):
        """Test integration with actual StrategicResponsePrompt template"""
        with patch('app.services.embedding_service.EmbeddingService') as mock_embedding_class, \
             patch('app.services.llm_service.LLMService') as mock_llm_class, \
             patch('app.services.vector_store.VectorStore') as mock_vector_class:

            # Setup embedding service mock
            mock_embedding = AsyncMock()
            mock_embedding.generate_embedding.return_value = [0.1] * 3072
            mock_embedding_class.return_value = mock_embedding

            # Setup vector store mock with realistic search results
            mock_vector = AsyncMock()
            from app.models import DocumentChunk
            mock_chunk = MagicMock(spec=DocumentChunk)
            mock_chunk.id = "chunk-123"
            mock_chunk.document_id = "doc-456"
            mock_chunk.content = "Financial results show 15% revenue growth in Q3 2025, with strong profitability margins."
            mock_chunk.metadata_ = {"page": 1}

            mock_vector.semantic_search.return_value = [
                (mock_chunk, "financial_report.pdf", 0.92)
            ]
            mock_vector_class.return_value = mock_vector

            # Setup LLM service mock
            mock_llm = AsyncMock()
            mock_llm.generate_completion.return_value = """## Opciones

1. **Expandir operaciones** - Aprovechando el crecimiento del 15%
2. **Inversión en tecnología** - Para mantener la ventaja competitiva

## Recomendación

**Recomiendo expandir operaciones** basado en los sólidos resultados financieros.

## Plan de Acción

1. **Mes 1:** Análisis de mercados objetivo
2. **Mes 2-3:** Preparación logística
3. **Mes 4:** Inicio de expansión"""
            mock_llm.health_check.return_value = {"status": "healthy"}
            mock_llm_class.return_value = mock_llm

            request_data = {
                "query_text": "¿Qué estrategia debería seguir basándome en los resultados financieros?",
                "tenant_id": test_tenant,
                "language": "es",
                "session_id": test_session
            }

            # Execute request
            response = await client.post("/ai/generate", json=request_data)

            # Assert response
            assert response.status_code == 200
            data = response.json()

            # Verify prompt template was used correctly
            assert "## Opciones" in data["response_text"]
            assert "## Recomendación" in data["response_text"]
            assert "## Plan de Acción" in data["response_text"]

            # Verify citations include document reference
            citations = data["citations"]
            assert len(citations) > 0
            assert citations[0]["document_name"] == "financial_report.pdf"
            assert "crecimiento del 15%" in citations[0]["chunk_content"]
            assert citations[0]["relevance_score"] == 0.92