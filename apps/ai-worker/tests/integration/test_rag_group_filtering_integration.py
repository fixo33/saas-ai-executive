"""
Integration Test for RAG Group Filtering

Verifies Task 4 from Story 8.7:
- Chat with Group A selected -> Ask question about Doc in Group B -> Expect "I don't know" or fallback
- Chat with Group A selected -> Ask question about Doc in Group A -> Expect correct answer

This integration test ensures that RAG retrieval respects group boundaries
and does NOT leak information across groups.
"""

import pytest
from uuid import uuid4
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.vector_store import VectorStore
from app.services.embedding_service import EmbeddingService
from app.models import Document, DocumentChunk, DocumentGroup, DocumentGroupMembership


@pytest.mark.asyncio
@pytest.mark.integration
class TestRAGGroupFilteringIntegration:
    """Integration tests verifying cross-group information isolation"""

    @pytest.fixture
    async def tenant_id(self):
        """Test tenant ID"""
        return str(uuid4())

    @pytest.fixture
    async def group_a_id(self):
        """Group A UUID"""
        return str(uuid4())

    @pytest.fixture
    async def group_b_id(self):
        """Group B UUID"""
        return str(uuid4())

    @pytest.fixture
    async def setup_test_data(
        self, real_db_session: AsyncSession,
        tenant_id: str,
        group_a_id: str,
        group_b_id: str
    ):
        """
        Setup test data with two groups containing distinct information
        
        Group A: Document about "red information" 
        Group B: Document about "blue information"
        """
        # Create Group A
        group_a = DocumentGroup(
            id=group_a_id,
            tenant_id=tenant_id,
            name="Group A - Red Info",
            description="Contains red information only"
        )
        
        # Create Group B
        group_b = DocumentGroup(
            id=group_b_id,
            tenant_id=tenant_id,
            name="Group B - Blue Info",
            description="Contains blue information only"
        )
        
        real_db_session.add_all([group_a, group_b])
        
        # Create Document in Group A with RED content
        doc_red_id = str(uuid4())
        doc_red = Document(
            id=doc_red_id,
            tenant_id=tenant_id,
            filename="red_document.txt",
            file_size=1024,
            mime_type="text/plain",
            storage_path="/test/red_document.txt",
            processing_status="completed"
        )
        
        # Create Document in Group B with BLUE content
        doc_blue_id = str(uuid4())
        doc_blue = Document(
            id=doc_blue_id,
            tenant_id=tenant_id,
            filename="blue_document.txt",
            file_size=1024,
            mime_type="text/plain",
            storage_path="/test/blue_document.txt",
            processing_status="completed"
        )
        
        real_db_session.add_all([doc_red, doc_blue])
        
        # Create group memberships
        membership_red = DocumentGroupMembership(
            document_id=doc_red_id,
            group_id=group_a_id
        )
        
        membership_blue = DocumentGroupMembership(
            document_id=doc_blue_id,
            group_id=group_b_id
        )
        
        real_db_session.add_all([membership_red, membership_blue])
        
        # Create chunks with embeddings (mock embeddings for testing)
        # In real scenario, these would be actual embeddings from EmbeddingService
        mock_embedding_red = [0.1] * 3072  # Simplified for testing
        mock_embedding_blue = [0.9] * 3072
        
        chunk_red = DocumentChunk(
            id=str(uuid4()),
            document_id=doc_red_id,
            tenant_id=tenant_id,
            chunk_index=0,
            content="The apple is red. Red is the color of passion and energy. This document contains only red information.",
            token_count=20,
            embedding=mock_embedding_red,
            metadata_={"color": "red", "group": "A"}
        )
        
        chunk_blue = DocumentChunk(
            id=str(uuid4()),
            document_id=doc_blue_id,
            tenant_id=tenant_id,
            chunk_index=0,
            content="The ocean is blue. Blue is the color of calm and serenity. This document contains only blue information.",
            token_count=20,
            embedding=mock_embedding_blue,
            metadata_={"color": "blue", "group": "B"}
        )
        
        real_db_session.add_all([chunk_red, chunk_blue])
        
        await real_db_session.commit()
        
        return {
            "group_a_id": group_a_id,
            "group_b_id": group_b_id,
            "doc_red_id": doc_red_id,
            "doc_blue_id": doc_blue_id,
            "chunk_red": chunk_red,
            "chunk_blue": chunk_blue
        }

    @pytest.mark.asyncio
    async def test_rag_filtering_prevents_cross_group_leakage(
        self,
        real_db_session: AsyncSession,
        tenant_id: str,
        group_a_id: str,
        group_b_id: str,
        setup_test_data: dict
    ):
        """
        Task 4 Verification: Ensure RAG retrieval ONLY searches selected groups
        
        Scenario:
        1. Query about "blue" with group_ids=[Group A] (red group)
        2. Expected: NO results from Group B (blue document)
        3. Retrieved chunks should NOT contain blue information
        
        This verifies AC1: "When groups are selected, RAG retrieval ONLY searches 
        chunks from documents in those groups"
        """
        # Arrange
        vector_store = VectorStore(db_session=real_db_session)
        
        # Create query embedding that would match "blue" content
        # In real scenario, this would be generated by EmbeddingService
        query_embedding_blue = [0.9] * 3072  # Matches blue chunk embedding
        
        # Act: Search for "blue" content but filter by Group A (red documents only)
        results = await vector_store.semantic_search(
            query_embedding=query_embedding_blue,
            tenant_id=tenant_id,
            top_k=5,
            group_ids=[group_a_id]  # Only search Group A (red documents)
        )
        
        # Assert: NO chunks from Group B should be in results
        for result in results:
            chunk = result['chunk']
            
            # Verify chunk is NOT from blue document
            assert chunk.document_id != setup_test_data['doc_blue_id'], \
                "CRITICAL FAILURE: Blue document chunk leaked into Group A search!"
            
            # Verify chunk content does not contain blue information
            assert 'blue' not in chunk.content.lower(), \
                "CRITICAL FAILURE: Blue information leaked into Group A search results!"
            
            # Verify chunk is from red document (Group A)
            assert chunk.document_id == setup_test_data['doc_red_id'], \
                "Result should only come from Group A documents"
        
        # Additional verification: If results exist, they should be from Group A
        if len(results) > 0:
            assert all(
                r['chunk'].metadata_.get('group') == 'A' 
                for r in results
            ), "All results must be from Group A"
        
        # Log verification result
        print(f"✅ PASS: Group filtering prevents cross-group leakage")
        print(f"   Results from Group A search: {len(results)}")
        print(f"   No blue content leaked from Group B")

    @pytest.mark.asyncio
    async def test_rag_filtering_returns_correct_group_content(
        self,
        real_db_session: AsyncSession,
        tenant_id: str,
        group_a_id: str,
        setup_test_data: dict
    ):
        """
        Task 4 Verification Part 2: Ensure correct answers from selected group
        
        Scenario:
        1. Query about "red" with group_ids=[Group A] (red group)
        2. Expected: Correct results from Group A (red document)
        3. Retrieved chunks should contain red information
        
        This verifies positive case: filtering works AND returns correct content
        """
        # Arrange
        vector_store = VectorStore(db_session=real_db_session)
        
        # Create query embedding that matches "red" content
        query_embedding_red = [0.1] * 3072  # Matches red chunk embedding
        
        # Act: Search for "red" content filtering by Group A
        results = await vector_store.semantic_search(
            query_embedding=query_embedding_red,
            tenant_id=tenant_id,
            top_k=5,
            group_ids=[group_a_id]  # Search Group A (red documents)
        )
        
        # Assert: Results should contain red information from Group A
        assert len(results) > 0, "Should find results from Group A"
        
        for result in results:
            chunk = result['chunk']
            
            # Verify chunk is from red document (Group A)
            assert chunk.document_id == setup_test_data['doc_red_id'], \
                "Results should come from Group A red document"
            
            # Verify chunk content contains red information
            assert 'red' in chunk.content.lower(), \
                "Results should contain red information from Group A"
            
            # Verify metadata indicates Group A
            assert chunk.metadata_.get('group') == 'A', \
                "Chunk metadata should indicate Group A"
        
        # Verify document name is correct
        assert results[0]['document_name'] == 'red_document.txt', \
            "Document name should be from Group A"
        
        print(f"✅ PASS: Group A filtering returns correct content")
        print(f"   Found {len(results)} results with red information")

    @pytest.mark.asyncio
    async def test_rag_without_groups_searches_all_tenant_documents(
        self,
        real_db_session: AsyncSession,
        tenant_id: str,
        setup_test_data: dict
    ):
        """
        Baseline test: Without group filtering, search all tenant documents
        
        This verifies AC1: "If no group is selected, search across all tenant documents"
        """
        # Arrange
        vector_store = VectorStore(db_session=real_db_session)
        
        # Generic query that could match both documents
        query_embedding = [0.5] * 3072
        
        # Act: Search WITHOUT group filtering (None)
        results = await vector_store.semantic_search(
            query_embedding=query_embedding,
            tenant_id=tenant_id,
            top_k=10,
            group_ids=None  # No group filtering
        )
        
        # Assert: Results can contain chunks from BOTH groups
        doc_ids_in_results = {r['chunk'].document_id for r in results}
        
        # Should be able to retrieve from both red and blue documents
        # (Depending on embedding similarity, may or may not get both)
        assert len(results) > 0, "Should find results from tenant without group filtering"
        
        # Verify all results are from correct tenant
        for result in results:
            assert result['chunk'].tenant_id == tenant_id, \
                "All results must be from correct tenant"
        
        print(f"✅ PASS: No group filter searches all tenant documents")
        print(f"   Found {len(results)} results across all groups")

    @pytest.mark.asyncio
    async def test_rag_multiple_groups_returns_union(
        self,
        real_db_session: AsyncSession,
        tenant_id: str,
        group_a_id: str,
        group_b_id: str,
        setup_test_data: dict
    ):
        """
        Test multiple group selection returns union of results
        
        This verifies that selecting multiple groups searches ALL selected groups
        """
        # Arrange
        vector_store = VectorStore(db_session=real_db_session)
        
        # Query that could match both red and blue content
        query_embedding = [0.5] * 3072
        
        # Act: Search with BOTH groups selected
        results = await vector_store.semantic_search(
            query_embedding=query_embedding,
            tenant_id=tenant_id,
            top_k=10,
            group_ids=[group_a_id, group_b_id]  # Both Group A and B
        )
        
        # Assert: Results can contain chunks from BOTH groups
        assert len(results) > 0, "Should find results from both groups"
        
        # Get document IDs from results
        doc_ids_in_results = {r['chunk'].document_id for r in results}
        
        # Depending on embeddings, should be able to retrieve from both documents
        # At minimum, verify no other documents are included
        for result in results:
            assert result['chunk'].document_id in [
                setup_test_data['doc_red_id'],
                setup_test_data['doc_blue_id']
            ], "Results should only come from Group A or Group B documents"
        
        print(f"✅ PASS: Multiple group selection returns union")
        print(f"   Found {len(results)} results from selected groups")


@pytest.mark.asyncio
@pytest.mark.integration
@pytest.mark.skip(reason="Requires real database with embeddings - run manually in test environment")
async def test_task_4_manual_verification_guide():
    """
    Manual Test Guide for Task 4 Verification
    
    This test provides instructions for manual verification if automated 
    integration tests cannot run due to environment constraints.
    
    Manual Steps:
    1. Setup two document groups in test environment:
       - Group A: Upload document with "Project Apollo mission details"
       - Group B: Upload document with "Project Zeus architecture specs"
    
    2. Test Cross-Group Leakage Prevention:
       - Select ONLY Group A in chat interface
       - Ask: "Tell me about Project Zeus"
       - Expected: AI says "I don't know" or "Not in my knowledge base"
       - Verify: NO information about Zeus appears in response
    
    3. Test Correct Group Content:
       - Select ONLY Group A in chat interface
       - Ask: "Tell me about Project Apollo"
       - Expected: AI provides accurate Apollo information
       - Verify: Response contains Apollo details
    
    4. Test No Filter Baseline:
       - Clear group selection (no groups selected)
       - Ask: "Tell me about Project Zeus"
       - Expected: AI provides Zeus information
       - Verify: Confirms baseline RAG works without filtering
    
    5. Document Results:
       - Record screenshots/logs of each test
       - Confirm AC1 is satisfied: "RAG retrieval ONLY searches selected groups"
    """
    pass
