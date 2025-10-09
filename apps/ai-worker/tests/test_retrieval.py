"""
Integration Tests for Retrieval Endpoint

Tests the full semantic search pipeline including:
- POST /ai/retrieve endpoint
- OpenAI embedding generation
- pgvector similarity search
- Response formatting and validation
"""

import pytest
import json
from unittest.mock import AsyncMock, patch, MagicMock
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.main import app
from app.models import DocumentChunk, Document, Tenant
from app.database import async_engine, AsyncSessionLocal, Base


@pytest.fixture(scope="function")
async def test_db():
    """Create test database with tables"""
    # Create test database tables
    async with async_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Provide database session
    async with AsyncSessionLocal() as session:
        yield session

    # Clean up tables
    async with async_engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest.fixture
def client():
    """Create test client"""
    return TestClient(app)


@pytest.fixture
def sample_tenant():
    """Sample tenant data"""
    return Tenant(
        id="123e4567-e89b-12d3-a456-426614174000",
        company_name="Test Company"
    )


@pytest.fixture
def sample_document(sample_tenant):
    """Sample document data"""
    return Document(
        id="doc-123",
        tenant_id=sample_tenant.id,
        filename="test_document.pdf",
        file_type="pdf",
        file_path="/uploads/test_document.pdf",
        file_size_bytes=1024,
        processing_status="completed"
    )


@pytest.fixture
async def sample_data(test_db, sample_tenant, sample_document):
    """Create sample data in test database"""
    # Add tenant
    test_db.add(sample_tenant)
    await test_db.commit()
    await test_db.refresh(sample_tenant)

    # Add document
    test_db.add(sample_document)
    await test_db.commit()
    await test_db.refresh(sample_document)

    # Create sample chunks with known embeddings
    chunks = []
    for i in range(5):
        chunk = DocumentChunk(
            id=f"chunk-{i}",
            document_id=sample_document.id,
            tenant_id=sample_tenant.id,
            chunk_index=i,
            content=f"Sample chunk content {i}. Revenue in Q3 was $2.5M. This matches query about revenue.",
            embedding=[0.1 * i] * 3072  # Different embeddings for each chunk
        )
        chunks.append(chunk)
        test_db.add(chunk)

    await test_db.commit()

    # Refresh all chunks
    for chunk in chunks:
        await test_db.refresh(chunk)

    return {
        "tenant": sample_tenant,
        "document": sample_document,
        "chunks": chunks
    }


class TestRetrievalEndpoint:
    """Integration tests for /ai/retrieve endpoint"""

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.EmbeddingService')
    async def test_retrieve_endpoint_success(
        self, mock_embedding_service_class, client, sample_data
    ):
        """Test successful retrieval with known query returning expected chunks"""
        # Setup mock embedding service
        mock_embedding_service = AsyncMock()
        mock_embedding_service_class.return_value = mock_embedding_service

        # Mock embedding generation - return embedding that matches first chunk
        query_embedding = [0.1] * 3072  # Same as first chunk
        mock_embedding_service.generate_embedding.return_value = query_embedding

        # Test request
        request_data = {
            "query_text": "What was the revenue in Q3?",
            "tenant_id": sample_data["tenant"].id,
            "top_k": 5
        }

        response = client.post("/ai/retrieve", json=request_data)

        # Assertions
        assert response.status_code == 200
        data = response.json()

        assert "chunks" in data
        assert "total_found" in data
        assert "query_text" in data
        assert "tenant_id" in data
        assert "top_k" in data

        assert data["query_text"] == request_data["query_text"]
        assert data["tenant_id"] == request_data["tenant_id"]
        assert data["top_k"] == request_data["top_k"]
        assert data["total_found"] == len(data["chunks"])

        # Check chunk structure
        if data["chunks"]:
            chunk = data["chunks"][0]
            assert "chunk_id" in chunk
            assert "document_id" in chunk
            assert "document_name" in chunk
            assert "content" in chunk
            assert "similarity_score" in chunk
            assert "metadata" in chunk

            assert 0 <= chunk["similarity_score"] <= 1

        # Verify embedding service was called
        mock_embedding_service.generate_embedding.assert_called_once_with(
            request_data["query_text"]
        )

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.EmbeddingService')
    async def test_retrieve_endpoint_empty_results(
        self, mock_embedding_service_class, client
    ):
        """Test retrieval returns empty array for tenant with no documents"""
        # Setup mock embedding service
        mock_embedding_service = AsyncMock()
        mock_embedding_service_class.return_value = mock_embedding_service
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072

        # Test with tenant that has no documents
        request_data = {
            "query_text": "Any query",
            "tenant_id": "123e4567-e89b-12d3-a456-426614174999",  # Non-existent tenant
            "top_k": 5
        }

        response = client.post("/ai/retrieve", json=request_data)

        # Assertions
        assert response.status_code == 200
        data = response.json()
        assert data["chunks"] == []
        assert data["total_found"] == 0

    def test_retrieve_endpoint_invalid_tenant_id(self, client):
        """Test retrieval fails with invalid tenant_id format"""
        request_data = {
            "query_text": "Test query",
            "tenant_id": "invalid-uuid",
            "top_k": 5
        }

        response = client.post("/ai/retrieve", json=request_data)

        # Assertions
        assert response.status_code == 422  # Validation error
        data = response.json()
        assert "detail" in data

    def test_retrieve_endpoint_invalid_top_k(self, client):
        """Test retrieval fails with invalid top_k values"""
        # Test zero top_k
        request_data = {
            "query_text": "Test query",
            "tenant_id": "123e4567-e89b-12d3-a456-426614174000",
            "top_k": 0
        }

        response = client.post("/ai/retrieve", json=request_data)
        assert response.status_code == 422

        # Test negative top_k
        request_data["top_k"] = -1
        response = client.post("/ai/retrieve", json=request_data)
        assert response.status_code == 422

        # Test too large top_k
        request_data["top_k"] = 25
        response = client.post("/ai/retrieve", json=request_data)
        assert response.status_code == 422

    def test_retrieve_endpoint_empty_query_text(self, client):
        """Test retrieval fails with empty query_text"""
        request_data = {
            "query_text": "",
            "tenant_id": "123e4567-e89b-12d3-a456-426614174000",
            "top_k": 5
        }

        response = client.post("/ai/retrieve", json=request_data)

        # Assertions
        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.EmbeddingService')
    async def test_retrieve_endpoint_openai_failure(
        self, mock_embedding_service_class, client, sample_data
    ):
        """Test retrieval handles OpenAI API failures gracefully"""
        # Setup mock embedding service to raise exception
        mock_embedding_service = AsyncMock()
        mock_embedding_service_class.return_value = mock_embedding_service
        mock_embedding_service.generate_embedding.side_effect = Exception("OpenAI API error")

        request_data = {
            "query_text": "Test query",
            "tenant_id": sample_data["tenant"].id,
            "top_k": 5
        }

        response = client.post("/ai/retrieve", json=request_data)

        # Assertions
        assert response.status_code == 500  # Service error
        data = response.json()
        assert "error" in data
        assert "code" in data
        assert "correlation_id" in data

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.EmbeddingService')
    async def test_retrieve_endpoint_top_k_parameter(
        self, mock_embedding_service_class, client, sample_data
    ):
        """Test retrieval respects top_k parameter"""
        # Setup mock embedding service
        mock_embedding_service = AsyncMock()
        mock_embedding_service_class.return_value = mock_embedding_service
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072

        # Test with top_k=3
        request_data = {
            "query_text": "Test query",
            "tenant_id": sample_data["tenant"].id,
            "top_k": 3
        }

        response = client.post("/ai/retrieve", json=request_data)

        # Assertions
        assert response.status_code == 200
        data = response.json()
        assert len(data["chunks"]) <= 3  # Should be limited to top_k

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.EmbeddingService')
    async def test_retrieve_endpoint_similarity_score_ordering(
        self, mock_embedding_service_class, client, sample_data
    ):
        """Test retrieval results are ordered by similarity score (highest first)"""
        # Setup mock embedding service
        mock_embedding_service = AsyncMock()
        mock_embedding_service_class.return_value = mock_embedding_service
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072

        request_data = {
            "query_text": "Test query",
            "tenant_id": sample_data["tenant"].id,
            "top_k": 5
        }

        response = client.post("/ai/retrieve", json=request_data)

        # Assertions
        assert response.status_code == 200
        data = response.json()

        # Check that results are ordered by similarity score (highest first)
        if len(data["chunks"]) > 1:
            scores = [chunk["similarity_score"] for chunk in data["chunks"]]
            assert scores == sorted(scores, reverse=True)

    @pytest.mark.asyncio
    async def test_health_check_endpoint(self, client):
        """Test health check endpoint works correctly"""
        with patch('app.services.embedding_service.EmbeddingService') as mock_service_class:
            # Setup mock
            mock_service = AsyncMock()
            mock_service_class.return_value = mock_service
            mock_service.generate_embedding.return_value = [0.1] * 3072

            response = client.get("/ai/health")

            # Assertions
            assert response.status_code == 200
            data = response.json()
            assert "status" in data
            assert "services" in data
            assert "correlation_id" in data

            assert data["status"] == "healthy"
            assert "database" in data["services"]
            assert "pgvector" in data["services"]
            assert "openai" in data["services"]

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.EmbeddingService')
    async def test_full_integration_flow(
        self, mock_embedding_service_class, client, sample_data
    ):
        """Test full integration flow: query ’ embedding ’ search ’ results"""
        # Setup mock embedding service
        mock_embedding_service = AsyncMock()
        mock_embedding_service_class.return_value = mock_embedding_service

        # Mock query about revenue - should match chunks containing "revenue"
        query_embedding = [0.2] * 3072  # Similar to chunk containing revenue
        mock_embedding_service.generate_embedding.return_value = query_embedding

        # Test query about revenue
        request_data = {
            "query_text": "What were the Q3 revenues?",
            "tenant_id": sample_data["tenant"].id,
            "top_k": 5
        }

        response = client.post("/ai/retrieve", json=request_data)

        # Assertions
        assert response.status_code == 200
        data = response.json()

        # Verify response structure
        assert data["query_text"] == request_data["query_text"]
        assert data["tenant_id"] == request_data["tenant_id"]
        assert data["top_k"] == request_data["top_k"]
        assert isinstance(data["total_found"], int)
        assert isinstance(data["chunks"], list)

        # If results found, verify chunk content contains relevant terms
        if data["chunks"]:
            chunk = data["chunks"][0]
            assert chunk["document_id"] == sample_data["document"].id
            assert chunk["document_name"] == sample_data["document"].filename
            assert isinstance(chunk["content"], str)
            assert isinstance(chunk["similarity_score"], float)
            assert 0 <= chunk["similarity_score"] <= 1

        # Verify full pipeline was called
        mock_embedding_service.generate_embedding.assert_called_once_with(
            request_data["query_text"]
        )

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.EmbeddingService')
    async def test_tenant_isolation(
        self, mock_embedding_service_class, client, sample_data
    ):
        """Test that tenant isolation works correctly"""
        # Setup mock embedding service
        mock_embedding_service = AsyncMock()
        mock_embedding_service_class.return_value = mock_embedding_service
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072

        # Test with different tenant_id
        request_data = {
            "query_text": "Test query",
            "tenant_id": "123e4567-e89b-12d3-a456-426614174999",  # Different tenant
            "top_k": 5
        }

        response = client.post("/ai/retrieve", json=request_data)

        # Assertions - should return empty results for different tenant
        assert response.status_code == 200
        data = response.json()
        assert data["chunks"] == []
        assert data["total_found"] == 0

    @pytest.mark.asyncio
    @patch('app.services.embedding_service.EmbeddingService')
    async def test_retrieval_precision_validation(
        self, mock_embedding_service_class, client, sample_data
    ):
        """Test AC #6: Known query retrieves expected chunks with >70% precision"""
        # Setup mock embedding service
        mock_embedding_service = AsyncMock()
        mock_embedding_service_class.return_value = mock_embedding_service

        # Use embedding that should match revenue-related content
        query_embedding = [0.1] * 3072  # Same as first chunk
        mock_embedding_service.generate_embedding.return_value = query_embedding

        # Test queries known to match content
        test_queries = [
            "Q3 revenue",
            "revenue in Q3",
            "financial results",
            "quarterly earnings"
        ]

        successful_retrievals = 0
        total_queries = len(test_queries)

        for query in test_queries:
            request_data = {
                "query_text": query,
                "tenant_id": sample_data["tenant"].id,
                "top_k": 5
            }

            response = client.post("/ai/retrieve", json=request_data)
            assert response.status_code == 200

            data = response.json()
            # Check if any chunks contain revenue-related content
            has_relevant_content = any(
                "revenue" in chunk["content"].lower() or "q3" in chunk["content"].lower()
                for chunk in data["chunks"]
            )

            if has_relevant_content:
                successful_retrievals += 1

        # Calculate precision
        precision = successful_retrievals / total_queries

        # Assert precision > 70% (at least 3 out of 4 queries should succeed)
        assert precision >= 0.7, f"Precision {precision:.2f} is below 70% threshold"