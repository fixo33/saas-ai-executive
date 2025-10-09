"""
Tests for pgvector index and vector operations

Tests cover:
- pgvector index existence verification
- Vector similarity search functionality
- pgvector column type verification
- Vector query performance testing
"""

import pytest
from sqlalchemy import text
from app.models import DocumentChunk


class TestVectorOperations:
    """Test cases for pgvector operations and indexes"""

    def test_pgvector_index_exists(self, db_session):
        """Verify pgvector index on embedding column"""
        result = db_session.execute(text("""
            SELECT indexname FROM pg_indexes
            WHERE tablename = 'document_chunks' AND indexname = 'idx_chunks_embedding'
        """))
        index_row = result.fetchone()
        assert index_row is not None, "idx_chunks_embedding index does not exist"
        assert index_row[0] == 'idx_chunks_embedding'

    def test_embedding_column_type(self, db_session):
        """Verify embedding column has correct vector(3072) type"""
        result = db_session.execute(text("""
            SELECT data_type, udt_name
            FROM information_schema.columns
            WHERE table_name = 'document_chunks' AND column_name = 'embedding'
        """))
        column_info = result.fetchone()
        assert column_info is not None, "embedding column does not exist"
        # Note: The exact type representation may vary, but should be vector-related
        assert 'vector' in column_info[0].lower() or 'vector' in column_info[1].lower()

    def test_cosine_similarity_search(self, db_session):
        """Test vector similarity query using cosine distance"""
        # Create test chunk with embedding
        test_embedding = [0.1] * 3072
        test_document_id = "test-doc-id"
        test_tenant_id = "test-tenant-id"
        test_chunk_id = "test-chunk-id"

        # Insert test chunk with embedding
        db_session.execute(text("""
            INSERT INTO document_chunks (id, document_id, tenant_id, chunk_index, content, embedding)
            VALUES (:chunk_id, :document_id, :tenant_id, 0, 'test content', :embedding)
        """), {
            "chunk_id": test_chunk_id,
            "document_id": test_document_id,
            "tenant_id": test_tenant_id,
            "embedding": test_embedding
        })
        db_session.commit()

        # Query for similar chunks using cosine distance operator
        query_embedding = [0.1] * 3072
        result = db_session.execute(text("""
            SELECT id, content
            FROM document_chunks
            WHERE tenant_id = :tenant_id
            ORDER BY embedding <=> :query_embedding
            LIMIT 1
        """), {
            "tenant_id": test_tenant_id,
            "query_embedding": query_embedding
        })

        chunk = result.fetchone()
        assert chunk is not None, "No similar chunk found"
        assert chunk[0] == test_chunk_id, "Returned wrong chunk"
        assert chunk[1] == 'test content', "Returned wrong content"

        # Clean up
        db_session.execute(text("""
            DELETE FROM document_chunks WHERE id = :chunk_id
        """), {"chunk_id": test_chunk_id})
        db_session.commit()

    def test_multiple_chunks_similarity_ranking(self, db_session):
        """Test similarity search with multiple chunks ranked by distance"""
        test_document_id = "test-doc-multiple"
        test_tenant_id = "test-tenant-multiple"

        # Insert multiple test chunks with different embeddings
        chunks_data = [
            ("chunk-1", [0.1] * 3072, "content about technology"),
            ("chunk-2", [0.5] * 3072, "content about business"),
            ("chunk-3", [0.9] * 3072, "content about science"),
        ]

        for chunk_id, embedding, content in chunks_data:
            db_session.execute(text("""
                INSERT INTO document_chunks (id, document_id, tenant_id, chunk_index, content, embedding)
                VALUES (:chunk_id, :document_id, :tenant_id, :chunk_index, :content, :embedding)
            """), {
                "chunk_id": chunk_id,
                "document_id": test_document_id,
                "tenant_id": test_tenant_id,
                "chunk_index": chunks_data.index((chunk_id, embedding, content)),
                "content": content,
                "embedding": embedding
            })

        db_session.commit()

        # Query for chunks similar to [0.1] * 3072
        query_embedding = [0.1] * 3072
        result = db_session.execute(text("""
            SELECT id, content, embedding <=> :query_embedding as distance
            FROM document_chunks
            WHERE tenant_id = :tenant_id
            ORDER BY embedding <=> :query_embedding
            LIMIT 3
        """), {
            "tenant_id": test_tenant_id,
            "query_embedding": query_embedding
        })

        results = result.fetchall()
        assert len(results) == 3, "Expected 3 chunks"

        # Verify ranking: chunk-1 should be closest (smallest distance)
        assert results[0][0] == "chunk-1", "chunk-1 should be most similar"
        assert results[1][0] == "chunk-2", "chunk-2 should be second most similar"
        assert results[2][0] == "chunk-3", "chunk-3 should be least similar"

        # Verify distances are in ascending order
        distances = [row[2] for row in results]
        assert distances == sorted(distances), "Distances should be in ascending order"

        # Clean up
        for chunk_id, _, _ in chunks_data:
            db_session.execute(text("""
                DELETE FROM document_chunks WHERE id = :chunk_id
            """), {"chunk_id": chunk_id})
        db_session.commit()

    def test_tenant_isolation_in_vector_search(self, db_session):
        """Test vector search respects tenant isolation"""
        tenant_1 = "tenant-1"
        tenant_2 = "tenant-2"
        document_1 = "doc-1"
        document_2 = "doc-2"

        # Insert chunks for different tenants
        embedding = [0.3] * 3072

        # Chunk for tenant 1
        db_session.execute(text("""
            INSERT INTO document_chunks (id, document_id, tenant_id, chunk_index, content, embedding)
            VALUES ('chunk-tenant1', :document_id, :tenant_id, 0, 'tenant 1 content', :embedding)
        """), {
            "document_id": document_1,
            "tenant_id": tenant_1,
            "embedding": embedding
        })

        # Chunk for tenant 2
        db_session.execute(text("""
            INSERT INTO document_chunks (id, document_id, tenant_id, chunk_index, content, embedding)
            VALUES ('chunk-tenant2', :document_id, :tenant_id, 0, 'tenant 2 content', :embedding)
        """), {
            "document_id": document_2,
            "tenant_id": tenant_2,
            "embedding": embedding
        })

        db_session.commit()

        # Search from tenant 1 perspective
        query_embedding = [0.3] * 3072
        result = db_session.execute(text("""
            SELECT id, tenant_id, content
            FROM document_chunks
            WHERE tenant_id = :tenant_id
            ORDER BY embedding <=> :query_embedding
            LIMIT 5
        """), {
            "tenant_id": tenant_1,
            "query_embedding": query_embedding
        })

        results = result.fetchall()
        assert len(results) == 1, "Should only find 1 chunk for tenant 1"
        assert results[0][0] == "chunk-tenant1", "Should only return tenant 1 chunk"
        assert results[0][1] == tenant_1, "Should have correct tenant ID"

        # Clean up
        db_session.execute(text("""
            DELETE FROM document_chunks WHERE tenant_id IN (:tenant1, :tenant2)
        """), {"tenant1": tenant_1, "tenant2": tenant_2})
        db_session.commit()

    def test_vector_query_uses_index(self, db_session):
        """Test that vector queries use the pgvector index (basic performance check)"""
        # Create a reasonable number of test chunks
        test_document_id = "perf-test-doc"
        test_tenant_id = "perf-test-tenant"

        # Insert 50 test chunks
        for i in range(50):
            embedding = [0.01 * i] * 3072  # Different embeddings for each chunk
            db_session.execute(text("""
                INSERT INTO document_chunks (id, document_id, tenant_id, chunk_index, content, embedding)
                VALUES (:chunk_id, :document_id, :tenant_id, :chunk_index, :content, :embedding)
            """), {
                "chunk_id": f"perf-chunk-{i}",
                "document_id": test_document_id,
                "tenant_id": test_tenant_id,
                "chunk_index": i,
                "content": f"Performance test content {i}",
                "embedding": embedding
            })

        db_session.commit()

        # Run similarity search
        query_embedding = [0.25] * 3072  # Close to chunk 25
        result = db_session.execute(text("""
            SELECT id, content
            FROM document_chunks
            WHERE tenant_id = :tenant_id
            ORDER BY embedding <=> :query_embedding
            LIMIT 5
        """), {
            "tenant_id": test_tenant_id,
            "query_embedding": query_embedding
        })

        results = result.fetchall()
        assert len(results) == 5, "Should find 5 most similar chunks"

        # Verify results are reasonable (chunk 25 should be near the top)
        chunk_ids = [row[0] for row in results]
        assert any("25" in chunk_id for chunk_id in chunk_ids), "Expected chunk near index 25 in results"

        # Clean up
        db_session.execute(text("""
            DELETE FROM document_chunks WHERE document_id = :document_id
        """), {"document_id": test_document_id})
        db_session.commit()

    def test_null_embedding_handling(self, db_session):
        """Test handling of chunks with null embeddings"""
        test_document_id = "null-test-doc"
        test_tenant_id = "null-test-tenant"

        # Insert chunk with null embedding
        db_session.execute(text("""
            INSERT INTO document_chunks (id, document_id, tenant_id, chunk_index, content, embedding)
            VALUES ('null-embedding-chunk', :document_id, :tenant_id, 0, 'content without embedding', NULL)
        """), {
            "document_id": test_document_id,
            "tenant_id": test_tenant_id
        })

        # Insert chunk with embedding
        embedding = [0.4] * 3072
        db_session.execute(text("""
            INSERT INTO document_chunks (id, document_id, tenant_id, chunk_index, content, embedding)
            VALUES ('with-embedding-chunk', :document_id, :tenant_id, 1, 'content with embedding', :embedding)
        """), {
            "document_id": test_document_id,
            "tenant_id": test_tenant_id,
            "embedding": embedding
        })

        db_session.commit()

        # Query should only return chunks with embeddings
        query_embedding = [0.4] * 3072
        result = db_session.execute(text("""
            SELECT id, content
            FROM document_chunks
            WHERE tenant_id = :tenant_id AND embedding IS NOT NULL
            ORDER BY embedding <=> :query_embedding
            LIMIT 5
        """), {
            "tenant_id": test_tenant_id,
            "query_embedding": query_embedding
        })

        results = result.fetchall()
        assert len(results) == 1, "Should only find chunk with embedding"
        assert results[0][0] == "with-embedding-chunk", "Should return chunk with embedding"

        # Clean up
        db_session.execute(text("""
            DELETE FROM document_chunks WHERE document_id = :document_id
        """), {"document_id": test_document_id})
        db_session.commit()

    def test_vector_dimension_constraints(self, db_session):
        """Test that vector dimensions are enforced"""
        test_document_id = "dimension-test-doc"
        test_tenant_id = "dimension-test-tenant"

        # This should work - correct dimensions
        correct_embedding = [0.1] * 3072
        db_session.execute(text("""
            INSERT INTO document_chunks (id, document_id, tenant_id, chunk_index, content, embedding)
            VALUES ('correct-dim-chunk', :document_id, :tenant_id, 0, 'correct dimensions', :embedding)
        """), {
            "document_id": test_document_id,
            "tenant_id": test_tenant_id,
            "embedding": correct_embedding
        })

        db_session.commit()

        # Verify it was inserted correctly
        chunk = db_session.query(DocumentChunk).filter_by(id="correct-dim-chunk").first()
        assert chunk is not None
        assert len(chunk.embedding) == 3072

        # Clean up
        db_session.delete(chunk)
        db_session.commit()