"""
Unit tests for VectorStore threshold filtering functionality
"""

import pytest
from unittest.mock import AsyncMock, MagicMock
from sqlalchemy.ext.asyncio import AsyncSession
from app.services.vector_store import VectorStore, SearchResult
from app.models import DocumentChunk, Document


@pytest.fixture
def mock_db_session():
    """Create a mock database session"""
    session = AsyncMock(spec=AsyncSession)
    return session


@pytest.fixture
def vector_store(mock_db_session):
    """Create VectorStore instance with mocked session"""
    return VectorStore(mock_db_session)


@pytest.fixture
def sample_document_chunk():
    """Create a sample document chunk for testing"""
    chunk = MagicMock(spec=DocumentChunk)
    chunk.id = "chunk-123"
    chunk.document_id = "doc-456"
    chunk.tenant_id = "tenant-789"
    chunk.content = "This is a test document chunk content"
    chunk.metadata_ = {"source": "test.pdf", "page": 1}
    return chunk


@pytest.fixture
def sample_search_results(sample_document_chunk):
    """Create sample search results with varying similarity scores"""
    class MockRow:
        def __init__(self, chunk, doc_name, similarity):
            self.DocumentChunk = chunk
            self.document_name = doc_name
            self.similarity_score = similarity

    return [
        MockRow(sample_document_chunk, "doc1.pdf", 0.85),  # Above threshold
        MockRow(sample_document_chunk, "doc2.pdf", 0.72),  # Above threshold
        MockRow(sample_document_chunk, "doc3.pdf", 0.65),  # Below threshold
        MockRow(sample_document_chunk, "doc4.pdf", 0.50),  # Below threshold
    ]


@pytest.fixture
def sample_search_result_dicts(sample_document_chunk):
    """Create sample search result dictionaries with varying similarity scores"""
    return [
        {
            'chunk': sample_document_chunk,
            'document_name': 'doc1.pdf',
            'similarity_score': 0.85
        },
        {
            'chunk': sample_document_chunk,
            'document_name': 'doc2.pdf',
            'similarity_score': 0.72
        },
        {
            'chunk': sample_document_chunk,
            'document_name': 'doc3.pdf',
            'similarity_score': 0.65
        },
        {
            'chunk': sample_document_chunk,
            'document_name': 'doc4.pdf',
            'similarity_score': 0.50
        }
    ]


class TestVectorStoreThreshold:
    """Test VectorStore threshold filtering functionality"""

    @pytest.mark.asyncio
    async def test_semantic_search_with_threshold_filters_low_scores(
        self, vector_store, mock_db_session, sample_search_results, sample_search_result_dicts
    ):
        """Test that results below threshold are filtered out."""
        # Mock database execution
        mock_result = MagicMock()
        mock_result.all.return_value = sample_search_results
        mock_db_session.execute.return_value = mock_result

        # Test threshold filtering
        results = await vector_store.semantic_search(
            query_embedding=[0.1] * 3072,  # Mock 3072-dimensional vector
            tenant_id="test-tenant",
            top_k=5,
            threshold=0.7
        )

        # Should only return results above threshold
        assert len(results) == 2
        assert all(result['similarity_score'] >= 0.7 for result in results)

        # Check that returned results have correct structure
        for result in results:
            assert 'chunk' in result
            assert 'document_name' in result
            assert 'similarity_score' in result
            assert isinstance(result['similarity_score'], float)

    @pytest.mark.asyncio
    async def test_semantic_search_with_threshold_returns_empty_when_all_below(
        self, vector_store, mock_db_session, sample_search_results
    ):
        """Test that empty list is returned when all results below threshold."""
        # Mock database execution with all low similarity scores
        low_similarity_results = [
            (sample_search_results[0][0], "doc3.pdf", 0.45),
            (sample_search_results[1][0], "doc4.pdf", 0.52),
        ]
        mock_result = MagicMock()
        mock_result.all.return_value = low_similarity_results
        mock_db_session.execute.return_value = mock_result

        # Test threshold filtering
        results = await vector_store.semantic_search(
            query_embedding=[0.1] * 3072,
            tenant_id="test-tenant",
            top_k=5,
            threshold=0.7
        )

        # Should return empty list when all results are below threshold
        assert len(results) == 0

    @pytest.mark.asyncio
    async def test_semantic_search_without_threshold_returns_all_results(
        self, vector_store, mock_db_session, sample_search_results
    ):
        """Test that no threshold is applied when threshold=None."""
        # Mock database execution
        mock_result = MagicMock()
        mock_result.all.return_value = sample_search_results
        mock_db_session.execute.return_value = mock_result

        # Test without threshold filtering
        results = await vector_store.semantic_search(
            query_embedding=[0.1] * 3072,
            tenant_id="test-tenant",
            top_k=5,
            threshold=None
        )

        # Should return all results when no threshold is specified
        assert len(results) == 4

    @pytest.mark.asyncio
    async def test_semantic_search_threshold_validation(self, vector_store, mock_db_session):
        """Test that invalid threshold values raise ValueError."""
        # Test invalid threshold (too high)
        with pytest.raises(ValueError, match="threshold must be between 0.0 and 1.0"):
            await vector_store.semantic_search(
                query_embedding=[0.1] * 3072,
                tenant_id="test-tenant",
                top_k=5,
                threshold=1.5
            )

        # Test invalid threshold (too low)
        with pytest.raises(ValueError, match="threshold must be between 0.0 and 1.0"):
            await vector_store.semantic_search(
                query_embedding=[0.1] * 3072,
                tenant_id="test-tenant",
                top_k=5,
                threshold=-0.1
            )

    @pytest.mark.asyncio
    async def test_semantic_search_with_zero_threshold_returns_all_results(
        self, vector_store, mock_db_session, sample_search_results
    ):
        """Test that threshold=0.0 returns all results."""
        # Mock database execution
        mock_result = MagicMock()
        mock_result.all.return_value = sample_search_results
        mock_db_session.execute.return_value = mock_result

        # Test with zero threshold
        results = await vector_store.semantic_search(
            query_embedding=[0.1] * 3072,
            tenant_id="test-tenant",
            top_k=5,
            threshold=0.0
        )

        # Should return all results with zero threshold
        assert len(results) == 4

    @pytest.mark.asyncio
    async def test_semantic_search_with_edge_case_thresholds(
        self, vector_store, mock_db_session, sample_search_results
    ):
        """Test threshold filtering with edge case values."""
        # Mock database execution
        mock_result = MagicMock()
        mock_result.all.return_value = sample_search_results
        mock_db_session.execute.return_value = mock_result

        # Test with threshold exactly 0.7 (edge case)
        results = await vector_store.semantic_search(
            query_embedding=[0.1] * 3072,
            tenant_id="test-tenant",
            top_k=5,
            threshold=0.7
        )

        # Should include results with similarity >= 0.7
        assert len(results) == 2
        assert all(result['similarity_score'] >= 0.7 for result in results)

        # Test with threshold exactly 1.0 (edge case)
        results = await vector_store.semantic_search(
            query_embedding=[0.1] * 3072,
            tenant_id="test-tenant",
            top_k=5,
            threshold=1.0
        )

        # Should return empty list since no results have similarity >= 1.0
        assert len(results) == 0

    @pytest.mark.asyncio
    async def test_semantic_search_maintains_order_after_threshold_filtering(
        self, vector_store, mock_db_session
    ):
        """Test that threshold filtering maintains original order of results."""
        # Create results with specific order and scores
        ordered_results = [
            (MagicMock(spec=DocumentChunk), "high.pdf", 0.95),
            (MagicMock(spec=DocumentChunk), "medium.pdf", 0.82),
            (MagicMock(spec=DocumentChunk), "low.pdf", 0.45),
            (MagicMock(spec=DocumentChunk), "very_low.pdf", 0.30),
        ]

        mock_result = MagicMock()
        mock_result.all.return_value = ordered_results
        mock_db_session.execute.return_value = mock_result

        # Test with threshold 0.5
        results = await vector_store.semantic_search(
            query_embedding=[0.1] * 3072,
            tenant_id="test-tenant",
            top_k=5,
            threshold=0.5
        )

        # Should maintain original order while filtering
        assert len(results) == 2
        assert results[0]['similarity_score'] == 0.95
        assert results[1]['similarity_score'] == 0.82
        assert results[0]['document_name'] == "high.pdf"
        assert results[1]['document_name'] == "medium.pdf"

    @pytest.mark.asyncio
    async def test_semantic_search_error_handling_with_threshold(
        self, vector_store, mock_db_session
    ):
        """Test error handling during threshold filtering."""
        # Mock database execution to raise an exception
        mock_db_session.execute.side_effect = Exception("Database error")

        # Test that exception is properly raised
        with pytest.raises(Exception, match="Database error"):
            await vector_store.semantic_search(
                query_embedding=[0.1] * 3072,
                tenant_id="test-tenant",
                top_k=5,
                threshold=0.7
            )

    @pytest.mark.asyncio
    async def test_get_tenant_document_count_error_handling(
        self, vector_store, mock_db_session
    ):
        """Test error handling in get_tenant_document_count."""
        # Mock database execution to raise an exception
        mock_db_session.execute.side_effect = Exception("Database error")

        # Should return 0 on error and log the exception
        count = await vector_store.get_tenant_document_count("test-tenant")
        assert count == 0

    @pytest.mark.asyncio
    async def test_search_result_structure(self, vector_store, mock_db_session):
        """Test that SearchResult has correct structure."""
        # Mock database execution with a single result
        mock_chunk = MagicMock(spec=DocumentChunk)
        mock_chunk.id = "test-chunk-id"
        mock_chunk.content = "Test content"

        mock_result = MagicMock()
        mock_result.all.return_value = [(mock_chunk, "test.pdf", 0.85)]
        mock_db_session.execute.return_value = mock_result

        results = await vector_store.semantic_search(
            query_embedding=[0.1] * 3072,
            tenant_id="test-tenant",
            top_k=1,
            threshold=0.7
        )

        # Verify SearchResult structure
        assert len(results) == 1
        result = results[0]

        # Check all required fields are present
        assert 'chunk' in result
        assert 'document_name' in result
        assert 'similarity_score' in result

        # Check types
        assert isinstance(result['document_name'], str)
        assert isinstance(result['similarity_score'], float)
        assert 0.0 <= result['similarity_score'] <= 1.0

        # Check chunk properties
        assert result['chunk'].id == "test-chunk-id"
        assert result['document_name'] == "test.pdf"
        assert result['similarity_score'] == 0.85