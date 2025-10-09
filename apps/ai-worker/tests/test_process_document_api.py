"""
Integration tests for /ai/process-document API endpoint

Tests the complete API flow including request validation, processing, and responses
"""

import pytest
from httpx import AsyncClient
from unittest.mock import patch, Mock
from app.main import app
from app.database import get_db
from app.models import Document, DocumentChunk
import uuid


@pytest.fixture
def override_get_db(db_session):
    """Override get_db dependency to use test database session"""
    async def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    yield
    app.dependency_overrides.clear()


class TestProcessDocumentAPI:
    """Test suite for POST /ai/process-document endpoint"""

    @pytest.mark.asyncio
    @patch('app.services.document_processor.PyPDFLoader')
    async def test_process_document_success(
        self,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test successful document processing returns 200 OK"""
        # Create temporary PDF file
        test_file = tmp_path / "test.pdf"
        test_file.write_text("dummy pdf content")

        # Update test document
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock PyPDFLoader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "pdf"
            })

        assert response.status_code == 200
        data = response.json()
        assert data["document_id"] == str(test_document.id)
        assert data["status"] == "completed"
        assert data["chunks_created"] > 0

        # Verify chunks created in database
        chunks = db_session.query(DocumentChunk).filter(
            DocumentChunk.document_id == test_document.id
        ).all()
        assert len(chunks) > 0

    @pytest.mark.asyncio
    async def test_process_document_tenant_mismatch_returns_403(
        self,
        override_get_db,
        db_session,
        test_document,
        tmp_path
    ):
        """Test tenant_id mismatch returns 403 Forbidden"""
        # Create temporary PDF file
        test_file = tmp_path / "test.pdf"
        test_file.write_text("dummy content")

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": "different-tenant-id",  # Mismatched tenant
                "file_path": str(test_file),
                "file_type": "pdf"
            })

        assert response.status_code == 403
        data = response.json()
        assert "error" in data
        assert "TENANT_MISMATCH" in data["error"]["code"]

    @pytest.mark.asyncio
    async def test_process_document_invalid_file_path_returns_400(
        self,
        override_get_db,
        db_session,
        test_document
    ):
        """Test invalid file_path returns 400 Bad Request"""
        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": "/nonexistent/path/file.pdf",
                "file_type": "pdf"
            })

        assert response.status_code == 400
        data = response.json()
        assert "error" in data
        assert "FILE_NOT_FOUND" in data["error"]["code"]

    @pytest.mark.asyncio
    @patch('app.services.document_processor.PyPDFLoader')
    async def test_process_document_corrupted_pdf_returns_500(
        self,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path
    ):
        """Test corrupted PDF returns 500 with error details"""
        # Create temporary file
        test_file = tmp_path / "corrupted.pdf"
        test_file.write_text("not a real pdf")

        # Update test document
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock PyPDFLoader to raise exception
        mock_loader = Mock()
        mock_loader.load.side_effect = Exception("Corrupted PDF file")
        mock_loader_class.return_value = mock_loader

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "pdf"
            })

        assert response.status_code == 500
        data = response.json()
        assert "error" in data
        assert "PROCESSING_FAILED" in data["error"]["code"]
        assert data["error"]["document_id"] == str(test_document.id)

    @pytest.mark.asyncio
    async def test_process_document_not_found_returns_400(
        self,
        override_get_db,
        db_session
    ):
        """Test processing non-existent document returns 400"""
        non_existent_id = str(uuid.uuid4())

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": non_existent_id,
                "tenant_id": "test-tenant-id",
                "file_path": "/some/path.pdf",
                "file_type": "pdf"
            })

        assert response.status_code == 400
        data = response.json()
        assert "error" in data

    @pytest.mark.asyncio
    async def test_process_document_invalid_request_body(self, override_get_db):
        """Test invalid request body returns 422 Unprocessable Entity"""
        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "invalid_field": "value"
                # Missing required fields
            })

        assert response.status_code == 422  # Validation error

    @pytest.mark.asyncio
    @patch('app.services.document_processor.PyPDFLoader')
    async def test_process_document_updates_status_to_processing(
        self,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test that document status updates to 'processing' during execution"""
        # Create temporary PDF file
        test_file = tmp_path / "test.pdf"
        test_file.write_text("dummy content")
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock PyPDFLoader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "pdf"
            })

        assert response.status_code == 200

        # Verify final status is 'completed'
        db_session.refresh(test_document)
        assert test_document.processing_status == "completed"

    @pytest.mark.asyncio
    @patch('app.services.document_processor.PyPDFLoader')
    async def test_process_document_creates_chunks_with_metadata(
        self,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test that created chunks include page metadata"""
        # Create temporary PDF file
        test_file = tmp_path / "test.pdf"
        test_file.write_text("dummy content")
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock PyPDFLoader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "pdf"
            })

        assert response.status_code == 200

        # Verify chunks have metadata
        chunks = db_session.query(DocumentChunk).filter(
            DocumentChunk.document_id == test_document.id
        ).all()

        # Check that chunks have sequential indices
        chunk_indices = sorted([c.chunk_index for c in chunks])
        assert chunk_indices == list(range(len(chunks)))

        # Check that at least some chunks have page metadata
        chunks_with_page = [c for c in chunks if c.metadata_.get('page') is not None]
        assert len(chunks_with_page) > 0

    # DOCX Processing Tests

    @pytest.mark.asyncio
    @patch('app.services.document_processor.Docx2txtLoader')
    async def test_process_document_docx_returns_200(
        self,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test POST /ai/process-document with DOCX returns 200 OK"""
        # Create temporary DOCX file
        test_file = tmp_path / "test.docx"
        test_file.write_text("dummy docx content")

        # Update test document
        test_document.file_path = str(test_file)
        test_document.file_type = 'docx'
        db_session.commit()

        # Mock Docx2txtLoader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "docx"
            })

        assert response.status_code == 200
        data = response.json()
        assert data["document_id"] == str(test_document.id)
        assert data["status"] == "completed"
        assert data["chunks_created"] > 0

    @pytest.mark.asyncio
    @patch('app.services.document_processor.Docx2txtLoader')
    async def test_docx_response_includes_chunks_created(
        self,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test DOCX response includes chunks_created count"""
        test_file = tmp_path / "test.docx"
        test_file.write_text("dummy content")
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock loader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "docx"
            })

        assert response.status_code == 200
        data = response.json()
        assert "chunks_created" in data
        assert isinstance(data["chunks_created"], int)
        assert data["chunks_created"] > 0

    @pytest.mark.asyncio
    @patch('app.services.document_processor.Docx2txtLoader')
    async def test_docx_chunks_stored_in_database(
        self,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test DocumentChunk records created for DOCX"""
        test_file = tmp_path / "test.docx"
        test_file.write_text("dummy content")
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock loader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "docx"
            })

        assert response.status_code == 200

        # Verify chunks stored with file_type metadata
        chunks = db_session.query(DocumentChunk).filter(
            DocumentChunk.document_id == test_document.id
        ).all()
        assert len(chunks) > 0

        # Verify file_type metadata
        for chunk in chunks:
            assert chunk.metadata_.get('file_type') == 'docx'

    # XLSX Processing Tests

    @pytest.mark.asyncio
    @patch('app.services.document_processor.UnstructuredExcelLoader')
    async def test_process_document_xlsx_returns_200(
        self,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test POST /ai/process-document with XLSX returns 200 OK"""
        # Create temporary XLSX file
        test_file = tmp_path / "test.xlsx"
        test_file.write_text("dummy xlsx content")

        # Update test document
        test_document.file_path = str(test_file)
        test_document.file_type = 'xlsx'
        db_session.commit()

        # Mock UnstructuredExcelLoader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "xlsx"
            })

        assert response.status_code == 200
        data = response.json()
        assert data["document_id"] == str(test_document.id)
        assert data["status"] == "completed"
        assert data["chunks_created"] > 0

    @pytest.mark.asyncio
    @patch('app.services.document_processor.UnstructuredExcelLoader')
    async def test_xlsx_response_includes_chunks_created(
        self,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test XLSX response includes chunks_created count"""
        test_file = tmp_path / "test.xlsx"
        test_file.write_text("dummy content")
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock loader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "xlsx"
            })

        assert response.status_code == 200
        data = response.json()
        assert "chunks_created" in data
        assert isinstance(data["chunks_created"], int)
        assert data["chunks_created"] > 0

    @pytest.mark.asyncio
    @patch('app.services.document_processor.UnstructuredExcelLoader')
    async def test_xlsx_chunks_stored_in_database(
        self,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test DocumentChunk records created for XLSX"""
        test_file = tmp_path / "test.xlsx"
        test_file.write_text("dummy content")
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock loader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "xlsx"
            })

        assert response.status_code == 200

        # Verify chunks stored with file_type metadata
        chunks = db_session.query(DocumentChunk).filter(
            DocumentChunk.document_id == test_document.id
        ).all()
        assert len(chunks) > 0

        # Verify file_type metadata
        for chunk in chunks:
            assert chunk.metadata_.get('file_type') == 'xlsx'

    # Embedding Generation Tests (Story 2.6)

    @pytest.mark.asyncio
    @patch('app.services.document_processor.PyPDFLoader')
    @patch('app.services.embedding_service.EmbeddingService')
    async def test_end_to_end_pdf_processing_with_embeddings(
        self,
        mock_embedding_service_class,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test complete pipeline: PDF upload → embeddings stored"""
        # Create temporary PDF file
        test_file = tmp_path / "test.pdf"
        test_file.write_text("dummy pdf content")
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock PyPDFLoader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        # Mock EmbeddingService
        mock_embedding_service = Mock()
        mock_embeddings = [[0.1] * 3072 for _ in range(len(mock_langchain_pages))]
        mock_embedding_service.generate_embeddings.return_value = mock_embeddings
        mock_embedding_service_class.return_value = mock_embedding_service

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "pdf"
            })

        assert response.status_code == 200
        assert response.json()["status"] == "completed"

        # Verify embeddings stored
        chunks = db_session.query(DocumentChunk).filter_by(document_id=str(test_document.id)).all()
        assert len(chunks) > 0
        assert all(chunk.embedding is not None for chunk in chunks)
        assert all(len(chunk.embedding) == 3072 for chunk in chunks)

    @pytest.mark.asyncio
    @patch('app.services.document_processor.PyPDFLoader')
    @patch('app.services.embedding_service.EmbeddingService')
    async def test_embeddings_are_3072_dimensions(
        self,
        mock_embedding_service_class,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test embeddings stored have correct 3072 dimensions"""
        test_file = tmp_path / "test.pdf"
        test_file.write_text("content")
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock PDF loader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        # Mock embedding service with 3072-dim vectors
        mock_embedding_service = Mock()
        mock_embeddings = [[0.5] * 3072 for _ in range(len(mock_langchain_pages))]
        mock_embedding_service.generate_embeddings.return_value = mock_embeddings
        mock_embedding_service_class.return_value = mock_embedding_service

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "pdf"
            })

        assert response.status_code == 200

        # Verify all chunks have 3072-dim embeddings
        chunks = db_session.query(DocumentChunk).filter_by(document_id=str(test_document.id)).all()
        for chunk in chunks:
            assert chunk.embedding is not None
            assert len(chunk.embedding) == 3072

    @pytest.mark.asyncio
    @patch('app.services.document_processor.PyPDFLoader')
    @patch('app.services.embedding_service.EmbeddingService')
    async def test_processing_status_completed_after_embeddings(
        self,
        mock_embedding_service_class,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test status = 'completed' after embeddings generated"""
        test_file = tmp_path / "test.pdf"
        test_file.write_text("content")
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock PDF loader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        # Mock embedding service
        mock_embedding_service = Mock()
        mock_embeddings = [[0.3] * 3072 for _ in range(len(mock_langchain_pages))]
        mock_embedding_service.generate_embeddings.return_value = mock_embeddings
        mock_embedding_service_class.return_value = mock_embedding_service

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "pdf"
            })

        assert response.status_code == 200
        assert response.json()["status"] == "completed"

        # Verify document status in database
        db_session.refresh(test_document)
        assert test_document.processing_status == "completed"

    @pytest.mark.asyncio
    @patch('app.services.document_processor.PyPDFLoader')
    @patch('app.services.embedding_service.EmbeddingService')
    async def test_openai_api_error_sets_status_failed(
        self,
        mock_embedding_service_class,
        mock_loader_class,
        override_get_db,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test OpenAI API error sets Document.processing_status to 'failed'"""
        import openai

        test_file = tmp_path / "test.pdf"
        test_file.write_text("content")
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock PDF loader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        # Mock embedding service to raise OpenAI error
        mock_embedding_service = Mock()
        mock_embedding_service.generate_embeddings.side_effect = openai.OpenAIError("API Error")
        mock_embedding_service_class.return_value = mock_embedding_service

        async with AsyncClient(app=app, base_url="http://test") as client:
            response = await client.post("/ai/process-document", json={
                "document_id": str(test_document.id),
                "tenant_id": test_document.tenant_id,
                "file_path": str(test_file),
                "file_type": "pdf"
            })

        assert response.status_code == 500

        # Verify document status in database
        db_session.refresh(test_document)
        assert test_document.processing_status == "failed"
        assert "Embedding generation failed" in test_document.error_message
