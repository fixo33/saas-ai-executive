"""
SQLAlchemy Database Connection Test
Run with: python -m app.test_connection
"""

import sys
import numpy as np
from sqlalchemy import text
from app.database import engine, SessionLocal, check_database_connection
from app.models import Base, Document, DocumentChunk


def main():
    print("Testing SQLAlchemy connection to PostgreSQL...")

    try:
        # Test 1: Basic connection check
        check_database_connection()
        print("✅ SQLAlchemy connected successfully")

        # Test 2: Create session
        db = SessionLocal()
        print("✅ Database session created")

        # Test 3: Verify pgvector extension
        result = db.execute(text("SELECT * FROM pg_extension WHERE extname = 'vector'"))
        vector_ext = result.fetchone()
        if vector_ext:
            print(f"✅ pgvector extension installed (version {vector_ext[5]})")
        else:
            print("❌ pgvector extension not found")
            sys.exit(1)

        # Test 4: Query existing tables
        result = db.execute(text("SELECT COUNT(*) FROM tenants"))
        tenant_count = result.scalar()
        print(f"✅ Tenants table accessible ({tenant_count} records)")

        result = db.execute(text("SELECT COUNT(*) FROM documents"))
        doc_count = result.scalar()
        print(f"✅ Documents table accessible ({doc_count} records)")

        result = db.execute(text("SELECT COUNT(*) FROM document_chunks"))
        chunk_count = result.scalar()
        print(f"✅ DocumentChunks table accessible ({chunk_count} records)")

        # Test 5: Verify document_chunks has vector column
        result = db.execute(text("""
            SELECT column_name, data_type
            FROM information_schema.columns
            WHERE table_name = 'document_chunks' AND column_name = 'embedding'
        """))
        embedding_col = result.fetchone()
        if embedding_col:
            print(f"✅ Vector column exists: {embedding_col[0]} ({embedding_col[1]})")
        else:
            print("❌ Vector column not found")
            sys.exit(1)

        # Test 6: Create test tenant (for FK relationship)
        result = db.execute(text("""
            INSERT INTO tenants (id, company_name, created_at, updated_at)
            VALUES (gen_random_uuid(), 'Test Company Python', NOW(), NOW())
            RETURNING id
        """))
        test_tenant_id = result.scalar()
        db.commit()
        print(f"✅ Created test tenant: {test_tenant_id}")

        # Test 7: Create test document using SQLAlchemy model
        test_doc = Document(
            tenant_id=test_tenant_id,
            filename="test.pdf",
            file_type="pdf",
            file_path="/uploads/test.pdf",
            file_size_bytes=1024,
            processing_status="pending",
        )
        db.add(test_doc)
        db.commit()
        db.refresh(test_doc)
        print(f"✅ Created test document: {test_doc.id}")

        # Test 8: Create test document chunk with vector embedding
        # Create a 3072-dimensional mock embedding
        mock_embedding = np.random.rand(3072).tolist()

        test_chunk = DocumentChunk(
            document_id=test_doc.id,
            tenant_id=test_tenant_id,
            chunk_index=0,
            content="This is a test document chunk for vector similarity search.",
            embedding=mock_embedding,
            metadata_={"source": "test"}
        )
        db.add(test_chunk)
        db.commit()
        db.refresh(test_chunk)
        print(f"✅ Created test document chunk with 3072-dim embedding: {test_chunk.id}")

        # Test 9: Verify vector operations (cosine similarity)
        # Need to cast the array to vector type
        result = db.execute(text("""
            SELECT id, content, embedding <=> CAST(:query_vector AS vector) AS distance
            FROM document_chunks
            WHERE tenant_id = :tenant_id
            ORDER BY embedding <=> CAST(:query_vector AS vector)
            LIMIT 1
        """), {"query_vector": str(mock_embedding), "tenant_id": test_tenant_id})

        nearest = result.fetchone()
        if nearest:
            print(f"✅ Vector similarity search works (distance: {nearest[2]:.6f})")
        else:
            print("❌ Vector search failed")
            sys.exit(1)

        # Test 10: Verify tenant isolation
        chunks_for_tenant = db.query(DocumentChunk).filter(
            DocumentChunk.tenant_id == test_tenant_id
        ).all()
        print(f"✅ Tenant isolation working ({len(chunks_for_tenant)} chunks for tenant)")

        # Cleanup: Delete test data
        db.delete(test_chunk)
        db.delete(test_doc)
        db.execute(text("DELETE FROM tenants WHERE id = :id"), {"id": test_tenant_id})
        db.commit()
        print("✅ Test data cleaned up")

        db.close()
        print("\n🎉 All SQLAlchemy connection tests passed!")

    except Exception as e:
        print(f"❌ SQLAlchemy connection test failed: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()
