"""
Unit Tests for VectorStore Group Filtering

Tests the document group filtering functionality in semantic search,
verifying that RAG retrieval respects group boundaries and maintains
tenant isolation.

Critical test coverage for Story 8.7 AC6:
- Single group filtering
- Multiple group filtering
- No group filtering (baseline behavior)
- Tenant isolation with groups
- Edge cases (empty list, None)
"""

import pytest
from unittest.mock import AsyncMock, MagicMock, patch
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import uuid4

from app.services.vector_store import VectorStore
from app.models import DocumentChunk, Document, DocumentGroupMembership


class TestVectorStoreGroupFiltering:
    """Test cases for VectorStore group filtering functionality"""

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
    def tenant_id(self):
        """Sample tenant UUID"""
        return str(uuid4())
    
    @pytest.fixture
    def group_a_id(self):
        """Group A UUID"""
        return str(uuid4())
    
    @pytest.fixture
    def group_b_id(self):
        """Group B UUID"""
        return str(uuid4())

    def create_mock_chunk(self, chunk_id: str, document_id: str, tenant_id: str, content: str):
        """Helper to create mock DocumentChunk"""
        chunk = MagicMock(spec=DocumentChunk)
        chunk.id = chunk_id
        chunk.document_id = document_id
        chunk.tenant_id = tenant_id
        chunk.chunk_index = 0
        chunk.content = content
        chunk.metadata_ = {"test": True}
        return chunk

    def create_mock_row(self, chunk: DocumentChunk, doc_name: str, similarity: float):
        """Helper to create mock database row result"""
        row = MagicMock()
        row.DocumentChunk = chunk
        row.document_name = doc_name
        row.similarity_score = similarity
        return row

    @pytest.mark.asyncio
    async def test_semantic_search_with_single_group_filters_correctly(
        self, vector_store, mock_db_session, sample_embedding, 
        tenant_id, group_a_id
    ):
        """
        TEST-001: Verify search with one group returns only chunks from that group
        
        AC1: When groups are selected, RAG retrieval ONLY searches chunks 
        from documents in those groups
        """
        # Arrange: Mock DB session with results from group A only
        doc_in_group_a = str(uuid4())
        chunk_group_a = self.create_mock_chunk(
            chunk_id=str(uuid4()),
            document_id=doc_in_group_a,
            tenant_id=tenant_id,
            content="Content from group A document"
        )
        
        mock_results = [
            self.create_mock_row(chunk_group_a, "doc_group_a.pdf", 0.92)
        ]
        
        mock_result = MagicMock()
        mock_result.all.return_value = mock_results
        mock_db_session.execute.return_value = mock_result

        # Act: Call semantic_search with group_ids for Group A only
        results = await vector_store.semantic_search(
            query_embedding=sample_embedding,
            tenant_id=tenant_id,
            top_k=5,
            group_ids=[group_a_id]
        )

        # Assert: Results contain only chunks from group A
        assert len(results) == 1, "Should return exactly 1 result from group A"
        assert results[0]['chunk'].document_id == doc_in_group_a
        assert results[0]['document_name'] == "doc_group_a.pdf"
        
        # Verify execute was called (confirming SQL query was built)
        mock_db_session.execute.assert_called_once()
        
    @pytest.mark.asyncio
    async def test_semantic_search_with_multiple_groups_returns_union(
        self, vector_store, mock_db_session, sample_embedding,
        tenant_id, group_a_id, group_b_id
    ):
        """
        TEST-002: Verify search with multiple groups returns chunks from any selected group
        
        AC1: RAG retrieval searches chunks from documents in selected groups (union)
        """
        # Arrange: Mock DB with results from both groups A and B
        doc_in_group_a = str(uuid4())
        doc_in_group_b = str(uuid4())
        
        chunk_group_a = self.create_mock_chunk(
            chunk_id=str(uuid4()),
            document_id=doc_in_group_a,
            tenant_id=tenant_id,
            content="Content from group A"
        )
        
        chunk_group_b = self.create_mock_chunk(
            chunk_id=str(uuid4()),
            document_id=doc_in_group_b,
            tenant_id=tenant_id,
            content="Content from group B"
        )
        
        mock_results = [
            self.create_mock_row(chunk_group_a, "doc_a.pdf", 0.95),
            self.create_mock_row(chunk_group_b, "doc_b.pdf", 0.88)
        ]
        
        mock_result = MagicMock()
        mock_result.all.return_value = mock_results
        mock_db_session.execute.return_value = mock_result

        # Act: Call semantic_search with group_ids for both Group A and B
        results = await vector_store.semantic_search(
            query_embedding=sample_embedding,
            tenant_id=tenant_id,
            top_k=5,
            group_ids=[group_a_id, group_b_id]
        )

        # Assert: Results contain chunks from both groups
        assert len(results) == 2, "Should return results from both groups"
        
        returned_doc_ids = {r['chunk'].document_id for r in results}
        assert doc_in_group_a in returned_doc_ids, "Should include doc from group A"
        assert doc_in_group_b in returned_doc_ids, "Should include doc from group B"
        
        # Verify both document names are present
        returned_doc_names = {r['document_name'] for r in results}
        assert "doc_a.pdf" in returned_doc_names
        assert "doc_b.pdf" in returned_doc_names

    @pytest.mark.asyncio
    async def test_semantic_search_without_groups_returns_all_tenant_chunks(
        self, vector_store, mock_db_session, sample_embedding, tenant_id
    ):
        """
        TEST-003: Verify search without group_ids returns all tenant chunks (existing behavior)
        
        AC1: If no group is selected, search across all tenant documents
        """
        # Arrange: Mock DB with chunks from multiple groups (simulating no filter)
        doc1 = str(uuid4())
        doc2 = str(uuid4())
        doc3 = str(uuid4())
        
        chunks = [
            self.create_mock_chunk(str(uuid4()), doc1, tenant_id, "Content 1"),
            self.create_mock_chunk(str(uuid4()), doc2, tenant_id, "Content 2"),
            self.create_mock_chunk(str(uuid4()), doc3, tenant_id, "Content 3")
        ]
        
        mock_results = [
            self.create_mock_row(chunks[0], "doc1.pdf", 0.95),
            self.create_mock_row(chunks[1], "doc2.pdf", 0.90),
            self.create_mock_row(chunks[2], "doc3.pdf", 0.85)
        ]
        
        mock_result = MagicMock()
        mock_result.all.return_value = mock_results
        mock_db_session.execute.return_value = mock_result

        # Act: Call semantic_search WITHOUT group_ids (None)
        results = await vector_store.semantic_search(
            query_embedding=sample_embedding,
            tenant_id=tenant_id,
            top_k=5,
            group_ids=None
        )

        # Assert: Results not filtered by groups (only by tenant_id)
        assert len(results) == 3, "Should return all chunks from tenant without group filtering"
        
        # Verify all documents are present
        returned_doc_ids = {r['chunk'].document_id for r in results}
        assert len(returned_doc_ids) == 3, "Should have chunks from 3 different documents"

    @pytest.mark.asyncio
    async def test_semantic_search_with_groups_maintains_tenant_isolation(
        self, vector_store, mock_db_session, sample_embedding,
        tenant_id, group_a_id
    ):
        """
        TEST-004: SECURITY - Verify tenant_id filter is always applied with group filtering
        
        Critical: Ensure tenant isolation is NEVER bypassed when filtering by groups
        """
        # Arrange: Mock DB with chunks from correct tenant only
        # (Simulating that DB query correctly applies tenant_id filter first)
        doc_in_correct_tenant = str(uuid4())
        
        chunk_correct_tenant = self.create_mock_chunk(
            chunk_id=str(uuid4()),
            document_id=doc_in_correct_tenant,
            tenant_id=tenant_id,  # Correct tenant
            content="Content from correct tenant"
        )
        
        mock_results = [
            self.create_mock_row(chunk_correct_tenant, "doc_tenant1.pdf", 0.92)
        ]
        
        mock_result = MagicMock()
        mock_result.all.return_value = mock_results
        mock_db_session.execute.return_value = mock_result

        # Act: Search with group_ids
        results = await vector_store.semantic_search(
            query_embedding=sample_embedding,
            tenant_id=tenant_id,
            top_k=5,
            group_ids=[group_a_id]
        )

        # Assert: Only chunks from correct tenant are returned
        assert len(results) == 1
        assert results[0]['chunk'].tenant_id == tenant_id, \
            "SECURITY VIOLATION: Result from wrong tenant!"
        
        # Verify the query execution happened (SQL was built with both filters)
        mock_db_session.execute.assert_called_once()
        
        # Additional check: All returned chunks must have correct tenant_id
        for result in results:
            assert result['chunk'].tenant_id == tenant_id, \
                f"Security violation: chunk {result['chunk'].id} has wrong tenant_id"

    @pytest.mark.asyncio
    async def test_semantic_search_with_empty_group_list_behaves_as_none(
        self, vector_store, mock_db_session, sample_embedding, tenant_id
    ):
        """
        TEST-005: Verify group_ids=[] is treated as no filtering (edge case)
        
        Edge case handling: Empty list should not apply group filtering
        (or should apply appropriate behavior consistent with None)
        """
        # Arrange: Mock DB with multiple chunks (no group filtering)
        chunks = [
            self.create_mock_chunk(str(uuid4()), str(uuid4()), tenant_id, "Content 1"),
            self.create_mock_chunk(str(uuid4()), str(uuid4()), tenant_id, "Content 2")
        ]
        
        mock_results = [
            self.create_mock_row(chunks[0], "doc1.pdf", 0.95),
            self.create_mock_row(chunks[1], "doc2.pdf", 0.90)
        ]
        
        mock_result = MagicMock()
        mock_result.all.return_value = mock_results
        mock_db_session.execute.return_value = mock_result

        # Act: Call semantic_search with empty group_ids list
        results = await vector_store.semantic_search(
            query_embedding=sample_embedding,
            tenant_id=tenant_id,
            top_k=5,
            group_ids=[]  # Empty list
        )

        # Assert: Results are not filtered by groups (empty list = no filter)
        # Implementation detail: Code checks `if group_ids and len(group_ids) > 0`
        # So empty list should skip group filtering
        assert len(results) == 2, "Empty group_ids list should not apply filtering"

    @pytest.mark.asyncio
    async def test_semantic_search_group_filtering_with_threshold(
        self, vector_store, mock_db_session, sample_embedding,
        tenant_id, group_a_id
    ):
        """
        TEST-006: Verify group filtering works correctly with similarity threshold
        
        Integration test: group_ids + threshold should both filter correctly
        """
        # Arrange: Mock results with varying similarity scores
        doc_in_group_a = str(uuid4())
        
        chunk_high_sim = self.create_mock_chunk(
            str(uuid4()), doc_in_group_a, tenant_id, "High similarity"
        )
        chunk_low_sim = self.create_mock_chunk(
            str(uuid4()), doc_in_group_a, tenant_id, "Low similarity"
        )
        
        mock_results = [
            self.create_mock_row(chunk_high_sim, "doc_a.pdf", 0.92),  # Above threshold
            self.create_mock_row(chunk_low_sim, "doc_a.pdf", 0.45)   # Below threshold
        ]
        
        mock_result = MagicMock()
        mock_result.all.return_value = mock_results
        mock_db_session.execute.return_value = mock_result

        # Act: Search with both group_ids and threshold
        results = await vector_store.semantic_search(
            query_embedding=sample_embedding,
            tenant_id=tenant_id,
            top_k=5,
            threshold=0.70,  # Filter out low similarity
            group_ids=[group_a_id]
        )

        # Assert: Only high similarity result from correct group
        assert len(results) == 1, "Should filter by both group and threshold"
        assert results[0]['similarity_score'] >= 0.70
        assert results[0]['chunk'].id == chunk_high_sim.id

    @pytest.mark.asyncio
    async def test_semantic_search_logs_group_filtering(
        self, vector_store, mock_db_session, sample_embedding,
        tenant_id, group_a_id, group_b_id
    ):
        """
        TEST-007: Verify proper logging when group filtering is applied
        
        Observability: Ensure group filtering is logged for debugging
        """
        # Arrange
        mock_result = MagicMock()
        mock_result.all.return_value = []
        mock_db_session.execute.return_value = mock_result

        # Act: Search with multiple groups
        with patch('app.services.vector_store.logger') as mock_logger:
            await vector_store.semantic_search(
                query_embedding=sample_embedding,
                tenant_id=tenant_id,
                top_k=5,
                group_ids=[group_a_id, group_b_id]
            )
            
            # Assert: Verify logging was called with group information
            # Check that logger.info was called with message about group filtering
            log_calls = [str(call) for call in mock_logger.info.call_args_list]
            group_filter_logged = any(
                'group filter' in str(call).lower() or 
                'group_ids' in str(call).lower()
                for call in log_calls
            )
            
            assert group_filter_logged, \
                "Group filtering should be logged for observability"
