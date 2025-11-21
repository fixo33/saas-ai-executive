"""
Unit tests for document processing service

Tests PDF extraction, chunking, and storage logic
"""

import pytest
from unittest.mock import Mock, patch, MagicMock
from app.services.document_processor import DocumentProcessor, DocumentProcessingError
from app.models import Document, DocumentChunk
import uuid


class TestDocumentProcessor:
    """Test suite for DocumentProcessor class"""

    def test_validate_tenant_access_success(self, db_session, test_document):
        """Test successful tenant validation"""
        processor = DocumentProcessor(db_session)

        # Should not raise exception
        result = processor.validate_tenant_access(
            str(test_document.id),
            test_document.tenant_id
        )

        assert result is not None
        assert result.id == test_document.id
        assert result.tenant_id == test_document.tenant_id

    def test_validate_tenant_access_document_not_found(self, db_session):
        """Test tenant validation when document doesn't exist"""
        processor = DocumentProcessor(db_session)

        with pytest.raises(DocumentProcessingError) as exc_info:
            processor.validate_tenant_access(
                str(uuid.uuid4()),  # Non-existent document
                "test-tenant-id"
            )

        assert "not found" in str(exc_info.value).lower()

    def test_validate_tenant_access_mismatch(self, db_session, test_document):
        """Test tenant validation with mismatched tenant_id"""
        processor = DocumentProcessor(db_session)

        with pytest.raises(DocumentProcessingError) as exc_info:
            processor.validate_tenant_access(
                str(test_document.id),
                "different-tenant-id"  # Mismatched tenant
            )

        assert "mismatch" in str(exc_info.value).lower()

    def test_update_processing_status(self, db_session, test_document):
        """Test updating document processing status"""
        processor = DocumentProcessor(db_session)

        # Update to processing
        processor.update_processing_status(str(test_document.id), "processing")
        db_session.refresh(test_document)
        assert test_document.processing_status == "processing"

        # Update to completed
        processor.update_processing_status(str(test_document.id), "completed")
        db_session.refresh(test_document)
        assert test_document.processing_status == "completed"

        # Update to failed with error message
        processor.update_processing_status(
            str(test_document.id),
            "failed",
            "Test error message"
        )
        db_session.refresh(test_document)
        assert test_document.processing_status == "failed"
        assert test_document.error_message == "Test error message"

    def test_validate_file_path_exists(self, db_session, tmp_path):
        """Test file path validation with existing file"""
        processor = DocumentProcessor(db_session)

        # Create a temporary file
        test_file = tmp_path / "test.pdf"
        test_file.write_text("dummy content")

        # Should not raise exception
        processor.validate_file_path(str(test_file))

    def test_validate_file_path_not_found(self, db_session):
        """Test file path validation with non-existent file"""
        processor = DocumentProcessor(db_session)

        with pytest.raises(DocumentProcessingError) as exc_info:
            processor.validate_file_path("/nonexistent/path/file.pdf")

        assert "not found" in str(exc_info.value).lower()

    @patch('app.services.document_processor.PyPDFLoader')
    def test_extract_text_from_pdf_success(self, mock_loader_class, db_session, mock_langchain_pages):
        """Test successful PDF text extraction"""
        processor = DocumentProcessor(db_session)

        # Mock PyPDFLoader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        # Extract text
        pages = processor.extract_text_from_pdf("/fake/path.pdf")

        assert len(pages) == 3
        assert all(hasattr(page, 'page_content') for page in pages)
        assert all(hasattr(page, 'metadata') for page in pages)

    @patch('app.services.document_processor.PyPDFLoader')
    def test_extract_text_from_pdf_failure(self, mock_loader_class, db_session):
        """Test PDF extraction failure"""
        processor = DocumentProcessor(db_session)

        # Mock PyPDFLoader to raise exception
        mock_loader = Mock()
        mock_loader.load.side_effect = Exception("Corrupted PDF")
        mock_loader_class.return_value = mock_loader

        with pytest.raises(DocumentProcessingError) as exc_info:
            processor.extract_text_from_pdf("/fake/corrupted.pdf")

        assert "failed to extract" in str(exc_info.value).lower()

    def test_chunk_text_success(self, db_session, mock_langchain_pages):
        """Test text chunking with RecursiveCharacterTextSplitter"""
        processor = DocumentProcessor(db_session)

        chunks = processor.chunk_text(mock_langchain_pages)

        # Should produce chunks (actual number depends on content and splitter config)
        assert len(chunks) > 0
        assert all(hasattr(chunk, 'page_content') for chunk in chunks)

        # Verify chunk size constraint (2000 for GENERAL strategy by default)
        for chunk in chunks:
            assert len(chunk.page_content) <= 2000  # chunk_size parameter for GENERAL

    def test_chunk_text_preserves_metadata(self, db_session, mock_langchain_pages):
        """Test that chunking preserves metadata from original pages"""
        processor = DocumentProcessor(db_session)

        chunks = processor.chunk_text(mock_langchain_pages)

        # At least some chunks should have metadata
        assert any(chunk.metadata for chunk in chunks)

    def test_store_chunks_success(self, db_session, test_document, mock_langchain_chunks):
        """Test bulk insert of chunks into database"""
        processor = DocumentProcessor(db_session)

        chunks_created = processor.store_chunks(
            str(test_document.id),
            test_document.tenant_id,
            mock_langchain_chunks
        )

        assert chunks_created == 5  # 5 mock chunks

        # Verify chunks in database
        stored_chunks = db_session.query(DocumentChunk).filter(
            DocumentChunk.document_id == test_document.id
        ).all()

        assert len(stored_chunks) == 5
        assert all(chunk.tenant_id == test_document.tenant_id for chunk in stored_chunks)
        assert all(chunk.chunk_index >= 0 for chunk in stored_chunks)

        # Verify sequential chunk_index
        chunk_indices = sorted([chunk.chunk_index for chunk in stored_chunks])
        assert chunk_indices == [0, 1, 2, 3, 4]

    def test_store_chunks_includes_metadata(self, db_session, test_document, mock_langchain_chunks):
        """Test that stored chunks include page metadata"""
        processor = DocumentProcessor(db_session)

        processor.store_chunks(
            str(test_document.id),
            test_document.tenant_id,
            mock_langchain_chunks
        )

        # Verify chunks have metadata
        stored_chunks = db_session.query(DocumentChunk).filter(
            DocumentChunk.document_id == test_document.id
        ).all()

        # At least some chunks should have page metadata
        chunks_with_metadata = [c for c in stored_chunks if c.metadata_.get('page') is not None]
        assert len(chunks_with_metadata) > 0

    @patch('app.services.document_processor.PyPDFLoader')
    def test_process_document_end_to_end(
        self,
        mock_loader_class,
        db_session,
        test_document,
        tmp_path,
        mock_langchain_pages
    ):
        """Test complete document processing pipeline"""
        processor = DocumentProcessor(db_session)

        # Create temporary PDF file
        test_file = tmp_path / "test.pdf"
        test_file.write_text("dummy pdf content")

        # Update test document file path
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock PyPDFLoader
        mock_loader = Mock()
        mock_loader.load.return_value = mock_langchain_pages
        mock_loader_class.return_value = mock_loader

        # Process document
        result = processor.process_document(
            str(test_document.id),
            test_document.tenant_id,
            str(test_file)
        )

        # Verify result
        assert result["document_id"] == str(test_document.id)
        assert result["status"] == "completed"
        assert result["chunks_created"] > 0

        # Verify document status updated
        db_session.refresh(test_document)
        assert test_document.processing_status == "completed"

        # Verify chunks created
        chunks = db_session.query(DocumentChunk).filter(
            DocumentChunk.document_id == test_document.id
        ).all()
        assert len(chunks) > 0

    @patch('app.services.document_processor.PyPDFLoader')
    def test_process_document_updates_status_on_failure(
        self,
        mock_loader_class,
        db_session,
        test_document,
        tmp_path
    ):
        """Test that processing_status updates to 'failed' on error"""
        processor = DocumentProcessor(db_session)

        # Create temporary PDF file
        test_file = tmp_path / "test.pdf"
        test_file.write_text("dummy content")
        test_document.file_path = str(test_file)
        db_session.commit()

        # Mock PyPDFLoader to raise exception
        mock_loader = Mock()
        mock_loader.load.side_effect = Exception("Corrupted PDF")
        mock_loader_class.return_value = mock_loader

        # Process document (should fail)
        with pytest.raises(DocumentProcessingError):
            processor.process_document(
                str(test_document.id),
                test_document.tenant_id,
                str(test_file)
            )

        # Verify status updated to failed
        db_session.refresh(test_document)
        assert test_document.processing_status == "failed"
        assert test_document.error_message is not None
