"""
Pytest configuration and fixtures for AI Worker tests
"""

import pytest
import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session
from app.models import Base, Document, DocumentChunk, Tenant
from app.database import get_db
from app.main import app
from datetime import datetime, timezone
import uuid


# Test database URL (using same DATABASE_URL for now, but can be overridden)
TEST_DATABASE_URL = os.getenv("DATABASE_URL")


@pytest.fixture(scope="session")
def test_engine():
    """Create test database engine"""
    if not TEST_DATABASE_URL:
        pytest.skip("DATABASE_URL not configured - skipping database tests")

    try:
        engine = create_engine(TEST_DATABASE_URL)
        # Test connection
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        yield engine
        engine.dispose()
    except Exception as e:
        pytest.skip(f"Database connection failed: {str(e)}")


@pytest.fixture(scope="function")
def db_session(test_engine):
    """Create a new database session for each test"""
    connection = test_engine.connect()
    transaction = connection.begin()

    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=connection)
    session = SessionLocal()

    yield session

    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture(scope="function")
def test_tenant(db_session):
    """Create a test tenant in the database"""
    # Check if tenant already exists
    tenant = db_session.query(Tenant).filter(Tenant.id == "test-tenant-id").first()
    if not tenant:
        from datetime import datetime, timezone
        tenant = Tenant(
            id="test-tenant-id",
            company_name="Test Company",
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc)
        )
        db_session.add(tenant)
        db_session.commit()
        db_session.refresh(tenant)

    yield tenant

    # Cleanup (optional - only if you created it)


@pytest.fixture(scope="function")
def test_document(db_session, test_tenant):
    """Create a test document in the database"""
    from datetime import datetime, timezone
    document = Document(
        id=str(uuid.uuid4()),  # Convert UUID to string
        tenant_id=test_tenant.id,
        filename="test.pdf",
        file_type="pdf",
        file_path="/tmp/test.pdf",
        file_size_bytes=1024,
        processing_status="pending",
        metadata_={},
        upload_date=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    db_session.add(document)
    db_session.commit()
    db_session.refresh(document)

    yield document

    # Cleanup
    db_session.query(DocumentChunk).filter(DocumentChunk.document_id == document.id).delete()
    db_session.query(Document).filter(Document.id == document.id).delete()
    db_session.commit()


@pytest.fixture
def sample_pdf_path():
    """
    Path to sample PDF file for testing

    Note: This fixture assumes a sample.pdf exists in tests/fixtures/
    For now, we'll use a placeholder path. In real tests, you should create
    an actual PDF file or use a test PDF generator.
    """
    return "tests/fixtures/sample.pdf"


@pytest.fixture
def corrupted_pdf_path():
    """Path to corrupted PDF file for error testing"""
    return "tests/fixtures/corrupted.pdf"


@pytest.fixture
def mock_langchain_pages():
    """Mock LangChain Document objects for testing"""
    from unittest.mock import MagicMock

    # Create mock pages
    pages = []
    for i in range(3):  # 3 pages
        page = MagicMock()
        page.page_content = f"This is the content of page {i+1}. " * 50  # ~500 chars per page
        page.metadata = {"page": i, "source": "test.pdf"}
        pages.append(page)

    return pages


@pytest.fixture
def mock_langchain_chunks():
    """Mock LangChain chunk objects for testing"""
    from unittest.mock import MagicMock

    chunks = []
    for i in range(5):  # 5 chunks
        chunk = MagicMock()
        chunk.page_content = f"This is chunk {i+1} content. " * 40  # ~400 chars per chunk
        chunk.metadata = {"page": i // 2, "source": "test.pdf"}  # 2 chunks per page
        chunks.append(chunk)

    return chunks
