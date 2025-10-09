"""
Unit tests for DOCX text extraction

Tests DOCX document processing with Docx2txtLoader:
- Text extraction from valid DOCX files
- Chunk creation with RecursiveCharacterTextSplitter
- Metadata preservation (file_type)
- Error handling for corrupted files
"""

import pytest
import os
from unittest.mock import Mock, MagicMock
from app.services.document_processor import DocumentProcessor, DocumentProcessingError


@pytest.fixture
def sample_docx_path():
    """Path to valid sample DOCX file"""
    return os.path.join(
        os.path.dirname(__file__),
        'fixtures',
        'sample.docx'
    )


@pytest.fixture
def corrupted_docx_path():
    """Path to corrupted DOCX file"""
    return os.path.join(
        os.path.dirname(__file__),
        'fixtures',
        'corrupted.docx'
    )


@pytest.fixture
def mock_db():
    """Mock database session"""
    return Mock()


@pytest.fixture
def processor(mock_db):
    """DocumentProcessor instance with mocked database"""
    return DocumentProcessor(mock_db)


def test_extract_text_from_docx_success(processor, sample_docx_path):
    """Test Docx2txtLoader extracts text from DOCX"""
    documents = processor.extract_text_from_docx(sample_docx_path)

    # Verify documents extracted
    assert len(documents) > 0
    assert all(hasattr(doc, 'page_content') for doc in documents)
    assert all(len(doc.page_content) > 0 for doc in documents)

    # Verify content contains expected text
    combined_content = ' '.join([doc.page_content for doc in documents])
    assert 'Test Document' in combined_content or 'test content' in combined_content


def test_docx_chunks_correct_count(processor, sample_docx_path):
    """Test RecursiveCharacterTextSplitter produces expected chunks"""
    documents = processor.extract_text_from_docx(sample_docx_path)
    chunks = processor.chunk_text(documents)

    # Verify chunks created
    assert len(chunks) > 0

    # Verify each chunk has content
    for chunk in chunks:
        assert hasattr(chunk, 'page_content')
        assert len(chunk.page_content) > 0
        # Verify chunk size respects RecursiveCharacterTextSplitter limits
        # (chunk_size=1000, some chunks may be slightly larger due to overlap)
        assert len(chunk.page_content) <= 1200  # Allow some margin


def test_docx_chunks_have_file_type_metadata(processor, sample_docx_path, mock_db):
    """Test chunks include file_type in metadata during storage"""
    import uuid

    # Mock database bulk_insert_mappings
    mock_db.bulk_insert_mappings = Mock()
    mock_db.commit = Mock()

    # Extract and chunk
    documents = processor.extract_text_from_docx(sample_docx_path)
    chunks = processor.chunk_text(documents)

    # Store chunks with file_type
    document_id = str(uuid.uuid4())
    tenant_id = str(uuid.uuid4())
    chunks_created = processor.store_chunks(document_id, tenant_id, chunks, file_type='docx')

    # Verify store_chunks was called
    assert mock_db.bulk_insert_mappings.called
    assert mock_db.commit.called

    # Verify chunks_created matches expected count
    assert chunks_created == len(chunks)

    # Verify metadata includes file_type in stored chunks
    call_args = mock_db.bulk_insert_mappings.call_args
    chunk_mappings = call_args[0][1]  # Second argument is the chunk mappings list

    for chunk_data in chunk_mappings:
        assert 'metadata_' in chunk_data
        assert chunk_data['metadata_'].get('file_type') == 'docx'


def test_docx_corrupted_file_sets_status_failed(processor, corrupted_docx_path):
    """Test corrupted DOCX triggers error handling"""
    with pytest.raises(DocumentProcessingError) as exc_info:
        processor.extract_text_from_docx(corrupted_docx_path)

    # Verify appropriate error message
    error_message = str(exc_info.value)
    assert 'corrupted' in error_message.lower() or 'failed' in error_message.lower()


def test_extract_docx_handles_empty_file(processor, tmp_path):
    """Test extraction handles empty DOCX file gracefully"""
    # Create an empty file (not a valid DOCX)
    empty_docx = tmp_path / "empty.docx"
    empty_docx.write_bytes(b'')

    with pytest.raises(DocumentProcessingError):
        processor.extract_text_from_docx(str(empty_docx))


def test_extract_docx_preserves_metadata(processor, sample_docx_path):
    """Test that document metadata is preserved during extraction"""
    documents = processor.extract_text_from_docx(sample_docx_path)

    # Verify each document has metadata attribute
    for doc in documents:
        assert hasattr(doc, 'metadata')
        assert isinstance(doc.metadata, dict)
