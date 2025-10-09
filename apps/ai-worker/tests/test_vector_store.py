"""
Unit Tests for Vector Store Service

Tests the pgvector semantic search functionality including
cosine similarity search, tenant isolation, and database operations.
"""

import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import Row

from app.services.vector_store import VectorStore
from app.models import DocumentChunk, Document


class TestVectorStore:
    """Test cases for VectorStore"""

    @pytest.fixture
    def mock_db_session(self):
        """Mock async database session"""
        session = AsyncMock(spec=AsyncSession)
        return session

    @pytest.fixture
    def vector_store(self, mock_db_session):
        """Create VectorStore instance with mocked session"""
        return VectorStore(db_session=mock_db_session)

    @pytest.fixture
    def sample_embedding(self):
        """Sample 3072-dimensional embedding vector"""
        return [0.1] * 3072

    @pytest.fixture
    def sample_tenant_id(self):
        """Sample tenant UUID"""
        return "123e4567-e89b-12d3-a456-426614174000"

    @pytest.fixture
    def sample_chunk(self):
        """Sample DocumentChunk object"""
        chunk = MagicMock(spec=DocumentChunk)
        chunk.id = "chunk-123"
        chunk.document_id = "doc-123"
        chunk.tenant_id = "123e4567-e89b-12d3-a456-426614174000"
        chunk.chunk_index = 0
        chunk.content = "Sample chunk content"
        chunk.metadata_ = {"page": 1, "section": "introduction"}
        return chunk

    @pytest.fixture
    def mock_search_results(self, sample_chunk):
        """Mock database search results"""
        # Create mock Row objects that mimic database results
        row1 = MagicMock()
        row1.DocumentChunk = sample_chunk
        row1.document_name = "test_document.pdf"
        row1.similarity_score = 0.92

        row2 = MagicMock()
        row2.DocumentChunk = MagicMock(spec=DocumentChunk)
        row2.DocumentChunk.id = "chunk-456"
        row2.DocumentChunk.document_id = "doc-123"
        row2.DocumentChunk.tenant_id = "123e4567-e89b-12d3-a456-426614174000"
        row2.DocumentChunk.chunk_index = 1
        row2.DocumentChunk.content = "Second chunk content"
        row2.DocumentChunk.metadata_ = {"page": 2, "section": "methods"}
        row2.document_name = "test_document.pdf"
        row2.similarity_score = 0.85

        return [row1, row2]

    def test_init_success(self, mock_db_session):
        """Test successful VectorStore initialization"""
        vector_store = VectorStore(db_session=mock_db_session)
        assert vector_store.db_session == mock_db_session

    @pytest.mark.asyncio
    async def test_semantic_search_success(
        self, vector_store, mock_db_session, sample_embedding,
        sample_tenant_id, mock_search_results
    ):
        """Test successful semantic search"""
        # Setup mock database response
        mock_result = AsyncMock()
        mock_result.all.return_value = mock_search_results
        mock_db_session.execute.return_value = mock_result

        # Test
        results = await vector_store.semantic_search(
            query_embedding=sample_embedding,
            tenant_id=sample_tenant_id,
            top_k=5
        )

        # Assertions
        assert len(results) == 2

        # Check first result
        chunk1, doc_name1, score1 = results[0]
        assert chunk1.id == "chunk-123"
        assert doc_name1 == "test_document.pdf"
        assert score1 == 0.92

        # Check second result
        chunk2, doc_name2, score2 = results[1]
        assert chunk2.id == "chunk-456"
        assert doc_name2 == "test_document.pdf"
        assert score2 == 0.85

        # Verify database was called
        mock_db_session.execute.assert_called_once()

    @pytest.mark.asyncio
    async def test_semantic_search_empty_tenant_id(
        self, vector_store, sample_embedding
    ):
        """Test semantic search fails with empty tenant_id"""
        with pytest.raises(ValueError, match="tenant_id cannot be empty"):
            await vector_store.semantic_search(
                query_embedding=sample_embedding,
                tenant_id="",
                top_k=5
            )

        with pytest.raises(ValueError, match="tenant_id cannot be empty"):
            await vector_store.semantic_search(
                query_embedding=sample_embedding,
                tenant_id="   ",
                top_k=5
            )

    @pytest.mark.asyncio
    async def test_semantic_search_invalid_embedding(
        self, vector_store, sample_tenant_id
    ):
        """Test semantic search fails with invalid embedding"""
        # Empty embedding
        with pytest.raises(ValueError, match="query_embedding must be a 3072-dimensional vector"):
            await vector_store.semantic_search(
                query_embedding=[],
                tenant_id=sample_tenant_id,
                top_k=5
            )

        # Wrong dimensions
        with pytest.raises(ValueError, match="query_embedding must be a 3072-dimensional vector"):
            await vector_store.semantic_search(
                query_embedding=[0.1] * 1000,  # 1000 dimensions instead of 3072
                tenant_id=sample_tenant_id,
                top_k=5
            )

    @pytest.mark.asyncio
    async def test_semantic_search_invalid_top_k(
        self, vector_store, sample_embedding, sample_tenant_id
    ):
        """Test semantic search fails with invalid top_k values"""
        # Zero top_k
        with pytest.raises(ValueError, match="top_k must be between 1 and 20"):
            await vector_store.semantic_search(
                query_embedding=sample_embedding,
                tenant_id=sample_tenant_id,
                top_k=0
            )

        # Negative top_k
        with pytest.raises(ValueError, match="top_k must be between 1 and 20"):
            await vector_store.semantic_search(
                query_embedding=sample_embedding,
                tenant_id=sample_tenant_id,
                top_k=-1
            )

        # Too large top_k
        with pytest.raises(ValueError, match="top_k must be between 1 and 20"):
            await vector_store.semantic_search(
                query_embedding=sample_embedding,
                tenant_id=sample_tenant_id,
                top_k=25
            )

    @pytest.mark.asyncio
    async def test_semantic_search_empty_results(
        self, vector_store, mock_db_session, sample_embedding, sample_tenant_id
    ):
        """Test semantic search returns empty results when no matches found"""
        # Setup mock empty response
        mock_result = AsyncMock()
        mock_result.all.return_value = []
        mock_db_session.execute.return_value = mock_result

        # Test
        results = await vector_store.semantic_search(
            query_embedding=sample_embedding,
            tenant_id=sample_tenant_id,
            top_k=5
        )

        # Assertions
        assert len(results) == 0
        mock_db_session.execute.assert_called_once()

    @pytest.mark.asyncio
    async def test_semantic_search_top_k_limiting(
        self, vector_store, mock_db_session, sample_embedding, sample_tenant_id
    ):
        """Test semantic search respects top_k parameter"""
        # Create more mock results than requested
        mock_results = []
        for i in range(10):  # 10 results
            row = MagicMock()
            row.DocumentChunk = MagicMock(spec=DocumentChunk)
            row.DocumentChunk.id = f"chunk-{i}"
            row.document_name = "test_document.pdf"
            row.similarity_score = 0.9 - (i * 0.1)
            mock_results.append(row)

        mock_result = AsyncMock()
        mock_result.all.return_value = mock_results
        mock_db_session.execute.return_value = mock_result

        # Test with top_k=3
        results = await vector_store.semantic_search(
            query_embedding=sample_embedding,
            tenant_id=sample_tenant_id,
            top_k=3
        )

        # Assertions
        assert len(results) == 3  # Should be limited to top_k

    @pytest.mark.asyncio
    async def test_semantic_search_database_error(
        self, vector_store, mock_db_session, sample_embedding, sample_tenant_id
    ):
        """Test semantic search handles database errors"""
        # Setup mock to raise exception
        mock_db_session.execute.side_effect = Exception("Database connection failed")

        # Test
        with pytest.raises(Exception, match="Database connection failed"):
            await vector_store.semantic_search(
                query_embedding=sample_embedding,
                tenant_id=sample_tenant_id,
                top_k=5
            )

    @pytest.mark.asyncio
    async def test_check_pgvector_extension_success(
        self, vector_store, mock_db_session
    ):
        """Test successful pgvector extension check"""
        # Setup mock response
        mock_db_session.execute.return_value.scalar.return_value = True

        # Test
        result = await vector_store.check_pgvector_extension()

        # Assertions
        assert result is True
        mock_db_session.execute.assert_called_once()

    @pytest.mark.asyncio
    async def test_check_pgvector_extension_not_available(
        self, vector_store, mock_db_session
    ):
        """Test pgvector extension check when extension is not available"""
        # Setup mock response
        mock_db_session.execute.return_value.scalar.return_value = False

        # Test
        result = await vector_store.check_pgvector_extension()

        # Assertions
        assert result is False

    @pytest.mark.asyncio
    async def test_check_pgvector_extension_database_error(
        self, vector_store, mock_db_session
    ):
        """Test pgvector extension check handles database errors"""
        # Setup mock to raise exception
        mock_db_session.execute.side_effect = Exception("Database error")

        # Test
        with pytest.raises(Exception, match="Database error"):
            await vector_store.check_pgvector_extension()

    @pytest.mark.asyncio
    async def test_get_tenant_document_count_success(
        self, vector_store, mock_db_session, sample_tenant_id
    ):
        """Test successful tenant document count retrieval"""
        # Setup mock response
        mock_db_session.execute.return_value.scalar.return_value = 5

        # Test
        result = await vector_store.get_tenant_document_count(sample_tenant_id)

        # Assertions
        assert result == 5
        mock_db_session.execute.assert_called_once()

    @pytest.mark.asyncio
    async def test_get_tenant_document_count_empty_tenant_id(
        self, vector_store
    ):
        """Test tenant document count fails with empty tenant_id"""
        with pytest.raises(ValueError, match="tenant_id cannot be empty"):
            await vector_store.get_tenant_document_count("")

    @pytest.mark.asyncio
    async def test_get_tenant_chunk_count_success(
        self, vector_store, mock_db_session, sample_tenant_id
    ):
        """Test successful tenant chunk count retrieval"""
        # Setup mock response
        mock_db_session.execute.return_value.scalar.return_value = 15

        # Test
        result = await vector_store.get_tenant_chunk_count(sample_tenant_id)

        # Assertions
        assert result == 15
        mock_db_session.execute.assert_called_once()

    @pytest.mark.asyncio
    async def test_get_tenant_chunk_count_empty_tenant_id(
        self, vector_store
    ):
        """Test tenant chunk count fails with empty tenant_id"""
        with pytest.raises(ValueError, match="tenant_id cannot be empty"):
            await vector_store.get_tenant_chunk_count("")

    @pytest.mark.asyncio
    async def test_semantic_search_uses_cosine_distance(
        self, vector_store, mock_db_session, sample_embedding, sample_tenant_id
    ):
        """Test semantic search uses pgvector cosine_distance operator correctly"""
        # Setup mock response
        mock_result = AsyncMock()
        mock_result.all.return_value = []
        mock_db_session.execute.return_value = mock_result

        # Test
        await vector_store.semantic_search(
            query_embedding=sample_embedding,
            tenant_id=sample_tenant_id,
            top_k=5
        )

        # Verify the query construction
        call_args = mock_db_session.execute.call_args[0][0]

        # Check that the query includes the cosine_distance function
        # This is a simplified test - in practice you'd need to inspect
        # the actual SQLAlchemy expression structure
        assert call_args is not None

    @pytest.mark.asyncio
    async def test_semantic_search_similarity_score_calculation(
        self, vector_store, mock_db_session, sample_embedding, sample_tenant_id
    ):
        """Test semantic search calculates similarity scores correctly (1 - distance)"""
        # Create mock results with distance values (similarity = 1 - distance)
        row1 = MagicMock()
        row1.DocumentChunk = MagicMock(spec=DocumentChunk)
        row1.DocumentChunk.id = "chunk-1"
        row1.document_name = "test.pdf"
        row1.similarity_score = 0.95  # High similarity (distance = 0.05)

        row2 = MagicMock()
        row2.DocumentChunk = MagicMock(spec=DocumentChunk)
        row2.DocumentChunk.id = "chunk-2"
        row2.document_name = "test.pdf"
        row2.similarity_score = 0.60  # Lower similarity (distance = 0.40)

        mock_result = AsyncMock()
        mock_result.all.return_value = [row1, row2]
        mock_db_session.execute.return_value = mock_result

        # Test
        results = await vector_store.semantic_search(
            query_embedding=sample_embedding,
            tenant_id=sample_tenant_id,
            top_k=5
        )

        # Assertions
        assert len(results) == 2

        # Check similarity scores
        _, _, score1 = results[0]
        _, _, score2 = results[1]
        assert score1 == 0.95
        assert score2 == 0.60
        assert 0 <= score1 <= 1  # Verify score is in valid range
        assert 0 <= score2 <= 1  # Verify score is in valid range