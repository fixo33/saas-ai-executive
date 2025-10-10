"""
Simplified integration tests for POST /ai/generate endpoint
"""

import pytest
import json
import uuid
from unittest.mock import AsyncMock, patch, MagicMock
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.models import Base, Document, DocumentChunk, ChatSession, ChatMessage


@pytest.fixture(scope="session")
async def async_engine():
    """Create async test database engine"""
    from app.config import settings
    engine = create_async_engine(settings.database_url)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    await engine.dispose()


@pytest.fixture(scope="function")
async def async_db_session(async_engine):
    """Create async database session"""
    async_session = async_sessionmaker(
        async_engine, class_=AsyncSession, expire_on_commit=False
    )
    async with async_session() as session:
        yield session


class TestGenerationEndpointFixed:
    """Fixed integration tests for the generation endpoint"""

    @pytest.mark.asyncio
    async def test_generate_endpoint_success_spanish(self, test_client: AsyncClient, test_session_data):
        """Test successful generation endpoint with Spanish language"""
        with patch('app.services.embedding_service.EmbeddingService') as mock_embedding_class, \
             patch('app.services.llm_service.LLMService') as mock_llm_class:

            # Setup mocks
            mock_embedding = AsyncMock()
            mock_embedding.generate_embedding.return_value = [0.1] * 3072
            mock_embedding_class.return_value = mock_embedding

            mock_llm = AsyncMock()
            mock_llm.generate_completion.return_value = """## Opciones

1. **Expansión a nuevos mercados** - Basado en el crecimiento del 15% en Q3
2. **Lanzamiento de nuevos productos** - Aprovechando la rentabilidad actual

## Recomendación

**Recomiendo la expansión a nuevos mercados** debido al fuerte crecimiento demostrado.

## Plan de Acción

1. **Mes 1-2:** Investigación de mercados
2. **Mes 3-4:** Preparación de entrada
3. **Mes 5-6:** Lanzamiento piloto"""
            mock_llm.health_check.return_value = {"status": "healthy"}
            mock_llm_class.return_value = mock_llm

            request_data = {
                "query_text": "¿Cuál es la mejor estrategia para el próximo trimestre?",
                "tenant_id": test_session_data["tenant_id"],
                "language": "es",
                "session_id": test_session_data["session_id"]
            }

            response = await test_client.post("/ai/generate", json=request_data)

            assert response.status_code == 200
            data = response.json()

            assert "response_text" in data
            assert "citations" in data
            assert "session_id" in data
            assert data["session_id"] == test_session_data["session_id"]

            # Verify Spanish sections
            assert "## Opciones" in data["response_text"]
            assert "## Recomendación" in data["response_text"]
            assert "## Plan de Acción" in data["response_text"]

    @pytest.mark.asyncio
    async def test_generate_endpoint_invalid_tenant_id(self, test_client: AsyncClient):
        """Test endpoint with invalid tenant_id format"""
        request_data = {
            "query_text": "Test query",
            "tenant_id": "invalid-uuid",
            "language": "es",
            "session_id": str(uuid.uuid4())
        }

        response = await test_client.post("/ai/generate", json=request_data)

        assert response.status_code == 400
        error_data = response.json()
        assert "error" in error_data
        assert error_data["error"]["code"] == "VALIDATION_ERROR"

    @pytest.mark.asyncio
    async def test_generate_endpoint_invalid_language(self, test_client: AsyncClient, test_session_data):
        """Test endpoint with invalid language"""
        request_data = {
            "query_text": "Test query",
            "tenant_id": test_session_data["tenant_id"],
            "language": "invalid",
            "session_id": test_session_data["session_id"]
        }

        response = await test_client.post("/ai/generate", json=request_data)

        assert response.status_code == 400
        error_data = response.json()
        assert error_data["error"]["code"] == "VALIDATION_ERROR"

    @pytest.mark.asyncio
    async def test_generate_endpoint_empty_query(self, test_client: AsyncClient, test_session_data):
        """Test endpoint with empty query"""
        request_data = {
            "query_text": "",
            "tenant_id": test_session_data["tenant_id"],
            "language": "es",
            "session_id": test_session_data["session_id"]
        }

        response = await test_client.post("/ai/generate", json=request_data)

        assert response.status_code == 400
        error_data = response.json()
        assert error_data["error"]["code"] == "VALIDATION_ERROR"

    @pytest.mark.asyncio
    async def test_generate_endpoint_missing_fields(self, test_client: AsyncClient):
        """Test endpoint with missing required fields"""
        # Missing query_text
        request_data = {
            "tenant_id": str(uuid.uuid4()),
            "language": "es",
            "session_id": str(uuid.uuid4())
        }

        response = await test_client.post("/ai/generate", json=request_data)
        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_generate_endpoint_llm_error(self, test_client: AsyncClient, test_session_data):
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
                "tenant_id": test_session_data["tenant_id"],
                "language": "es",
                "session_id": test_session_data["session_id"]
            }

            response = await test_client.post("/ai/generate", json=request_data)

            assert response.status_code == 503
            error_data = response.json()
            assert error_data["error"]["code"] == "LLM_GENERATION_ERROR"

    @pytest.mark.asyncio
    async def test_health_check_endpoint(self):
        """Test the health check endpoint"""
        async with AsyncClient(app=app, base_url="http://test") as client:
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
    async def test_generate_endpoint_invalid_session_id(self, test_client: AsyncClient, test_session_data):
        """Test endpoint with invalid session_id format"""
        request_data = {
            "query_text": "Test query",
            "tenant_id": test_session_data["tenant_id"],
            "language": "es",
            "session_id": "invalid-session-id"
        }

        response = await test_client.post("/ai/generate", json=request_data)

        assert response.status_code == 400
        error_data = response.json()
        assert "error" in error_data
        assert error_data["error"]["code"] == "VALIDATION_ERROR"

    @pytest.mark.asyncio
    async def test_generate_endpoint_database_error(self, test_client: AsyncClient, test_session_data):
        """Test endpoint handling of database errors"""
        with patch('app.services.chat_service.ChatService') as mock_chat_class:
            # Setup mocks to simulate database error
            mock_chat_service = AsyncMock()
            mock_chat_service.generate_response.side_effect = Exception("Database connection failed")
            mock_chat_class.return_value = mock_chat_service

            request_data = {
                "query_text": "Test query",
                "tenant_id": test_session_data["tenant_id"],
                "language": "es",
                "session_id": test_session_data["session_id"]
            }

            response = await test_client.post("/ai/generate", json=request_data)

            assert response.status_code == 500
            error_data = response.json()
            assert error_data["error"]["code"] == "INTERNAL_ERROR"