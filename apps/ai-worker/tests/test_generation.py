"""
Simple working integration tests for POST /ai/generate endpoint
"""

import pytest
import json
import uuid
from unittest.mock import AsyncMock, patch
from fastapi.testclient import TestClient

from app.main import app


class TestGenerationEndpointSimple:
    """Simple integration tests for the generation endpoint"""

    def test_health_check_endpoint(self):
        """Test the health check endpoint"""
        client = TestClient(app)
        with patch('app.services.llm_service.LLMService') as mock_llm_class:
            mock_llm = AsyncMock()
            mock_llm.health_check.return_value = {
                "status": "healthy",
                "latency_seconds": 0.5,
                "model": "gpt-5",
                "response_preview": "OK"
            }
            mock_llm_class.return_value = mock_llm

            response = client.get("/ai/health")

            assert response.status_code == 200
            data = response.json()
            assert data["status"] == "healthy"
            assert "services" in data
            assert "llm" in data["services"]
            assert data["services"]["llm"]["status"] == "healthy"

    def test_generate_endpoint_invalid_tenant_id(self):
        """Test endpoint with invalid tenant_id format"""
        client = TestClient(app)
        request_data = {
            "query_text": "Test query",
            "tenant_id": "invalid-uuid",
            "language": "es",
            "session_id": str(uuid.uuid4())
        }

        response = client.post("/ai/generate", json=request_data)

        assert response.status_code == 400
        error_data = response.json()
        assert "error" in error_data
        assert error_data["error"]["code"] == "VALIDATION_ERROR"

    def test_generate_endpoint_invalid_language(self):
        """Test endpoint with invalid language"""
        client = TestClient(app)
        request_data = {
            "query_text": "Test query",
            "tenant_id": str(uuid.uuid4()),
            "language": "invalid",
            "session_id": str(uuid.uuid4())
        }

        response = client.post("/ai/generate", json=request_data)

        assert response.status_code == 400
        error_data = response.json()
        assert error_data["error"]["code"] == "VALIDATION_ERROR"

    def test_generate_endpoint_empty_query(self):
        """Test endpoint with empty query"""
        client = TestClient(app)
        request_data = {
            "query_text": "",
            "tenant_id": str(uuid.uuid4()),
            "language": "es",
            "session_id": str(uuid.uuid4())
        }

        response = client.post("/ai/generate", json=request_data)

        assert response.status_code == 400
        error_data = response.json()
        assert error_data["error"]["code"] == "VALIDATION_ERROR"

    def test_generate_endpoint_missing_fields(self):
        """Test endpoint with missing required fields"""
        client = TestClient(app)
        # Missing query_text
        request_data = {
            "tenant_id": str(uuid.uuid4()),
            "language": "es",
            "session_id": str(uuid.uuid4())
        }

        response = client.post("/ai/generate", json=request_data)
        assert response.status_code == 422

    def test_generate_endpoint_invalid_session_id(self):
        """Test endpoint with invalid session_id format"""
        client = TestClient(app)
        request_data = {
            "query_text": "Test query",
            "tenant_id": str(uuid.uuid4()),
            "language": "es",
            "session_id": "invalid-session-id"
        }

        response = client.post("/ai/generate", json=request_data)

        assert response.status_code == 400
        error_data = response.json()
        assert "error" in error_data
        assert error_data["error"]["code"] == "VALIDATION_ERROR"

    def test_generate_endpoint_success_with_mocks(self):
        """Test successful generation endpoint with mocked dependencies"""
        client = TestClient(app)
        with patch('app.services.embedding_service.EmbeddingService') as mock_embedding_class, \
             patch('app.services.llm_service.LLMService') as mock_llm_class, \
             patch('app.services.chat_service.ChatService') as mock_chat_class:

            # Setup mocks
            mock_embedding = AsyncMock()
            mock_embedding.generate_embedding.return_value = [0.1] * 3072
            mock_embedding_class.return_value = mock_embedding

            mock_llm = AsyncMock()
            mock_llm.generate_completion.return_value = """## Opciones

1. **Expansión a nuevos mercados** - Basado en el crecimiento del 15% en Q3

## Recomendación

**Recomiendo la expansión a nuevos mercados** debido al fuerte crecimiento demostrado.

## Plan de Acción

1. **Mes 1-2:** Investigación de mercados"""
            mock_llm.health_check.return_value = {"status": "healthy"}
            mock_llm_class.return_value = mock_llm

            mock_chat = AsyncMock()
            mock_chat.generate_response.return_value = {
                "response_text": "Test response with sections",
                "citations": [],
                "session_id": str(uuid.uuid4())
            }
            mock_chat_class.return_value = mock_chat

            request_data = {
                "query_text": "¿Cuál es la mejor estrategia para el próximo trimestre?",
                "tenant_id": str(uuid.uuid4()),
                "language": "es",
                "session_id": str(uuid.uuid4())
            }

            response = client.post("/ai/generate", json=request_data)

            assert response.status_code == 200
            data = response.json()

            assert "response_text" in data
            assert "citations" in data
            assert "session_id" in data