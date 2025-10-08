"""
Document processing service for PDF text extraction and chunking

This module handles:
- PDF text extraction using LangChain's PyPDFLoader
- Text chunking with RecursiveCharacterTextSplitter
- Chunk storage in DocumentChunk table
"""

import os
import logging
from typing import List, Dict, Any
from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from sqlalchemy.orm import Session
from sqlalchemy import update
from app.models import Document, DocumentChunk

# Configure logging
logger = logging.getLogger(__name__)


class DocumentProcessingError(Exception):
    """Custom exception for document processing errors"""
    pass


class DocumentProcessor:
    """
    Service class for processing PDF documents
    Handles text extraction, chunking, and storage
    """

    def __init__(self, db: Session):
        self.db = db
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len,
            separators=["\n\n", "\n", " ", ""]
        )

    def validate_tenant_access(self, document_id: str, tenant_id: str) -> Document:
        """
        Verify tenant_id matches Document.tenant_id for security

        Args:
            document_id: UUID of the document
            tenant_id: UUID of the tenant from request

        Returns:
            Document: The document object if validation passes

        Raises:
            DocumentProcessingError: If tenant_id mismatch or document not found
        """
        document = self.db.query(Document).filter(Document.id == document_id).first()

        if not document:
            logger.error(f"Document not found: {document_id}")
            raise DocumentProcessingError(f"Document not found: {document_id}")

        if str(document.tenant_id) != str(tenant_id):
            logger.error(
                f"Tenant ID mismatch - Document: {document_id}, "
                f"Expected: {document.tenant_id}, Received: {tenant_id}"
            )
            raise DocumentProcessingError(
                f"Tenant ID mismatch - access denied"
            )

        return document

    def update_processing_status(
        self,
        document_id: str,
        status: str,
        error_message: str = None
    ) -> None:
        """
        Update Document.processing_status

        Args:
            document_id: UUID of the document
            status: New status ('processing', 'completed', 'failed')
            error_message: Error message if status is 'failed'
        """
        update_data = {"processing_status": status}
        if error_message:
            update_data["error_message"] = error_message

        self.db.execute(
            update(Document)
            .where(Document.id == document_id)
            .values(**update_data)
        )
        self.db.commit()

        logger.info(f"Updated document {document_id} status to: {status}")

    def validate_file_path(self, file_path: str) -> None:
        """
        Validate that file exists

        Args:
            file_path: Path to the PDF file

        Raises:
            DocumentProcessingError: If file not found
        """
        if not os.path.exists(file_path):
            logger.error(f"File not found: {file_path}")
            raise DocumentProcessingError("Document file not found")

    def extract_text_from_pdf(self, file_path: str) -> List[Any]:
        """
        Extract text from PDF using PyPDFLoader

        Args:
            file_path: Path to the PDF file

        Returns:
            List of LangChain Document objects with page_content and metadata

        Raises:
            DocumentProcessingError: If PDF loading fails
        """
        try:
            logger.info(f"Loading PDF: {file_path}")
            loader = PyPDFLoader(file_path)
            pages = loader.load()

            logger.info(f"Extracted {len(pages)} pages from PDF")
            return pages

        except Exception as e:
            logger.error(f"Failed to extract text from PDF: {str(e)}", exc_info=True)
            raise DocumentProcessingError(f"Failed to extract text from PDF: {str(e)}")

    def chunk_text(self, pages: List[Any]) -> List[Any]:
        """
        Split text into chunks using RecursiveCharacterTextSplitter

        Args:
            pages: List of LangChain Document objects

        Returns:
            List of text chunks (LangChain Document objects)
        """
        try:
            chunks = self.text_splitter.split_documents(pages)
            logger.info(f"Created {len(chunks)} chunks from document")
            return chunks

        except Exception as e:
            logger.error(f"Failed to chunk text: {str(e)}", exc_info=True)
            raise DocumentProcessingError(f"Failed to chunk text: {str(e)}")

    def store_chunks(
        self,
        document_id: str,
        tenant_id: str,
        chunks: List[Any]
    ) -> int:
        """
        Store chunks in DocumentChunk table using bulk insert

        Args:
            document_id: UUID of the document
            tenant_id: UUID of the tenant
            chunks: List of LangChain Document objects

        Returns:
            Number of chunks created
        """
        try:
            import uuid
            # Prepare chunk mappings for bulk insert
            chunk_mappings = []
            for idx, chunk in enumerate(chunks):
                # Extract page number from metadata if available
                metadata = chunk.metadata or {}
                page_number = metadata.get("page")

                chunk_data = {
                    "id": str(uuid.uuid4()),  # Generate UUID string for chunk ID
                    "document_id": document_id,
                    "tenant_id": tenant_id,
                    "chunk_index": idx,
                    "content": chunk.page_content,
                    "metadata_": {"page": page_number} if page_number is not None else {}
                }
                chunk_mappings.append(chunk_data)

            # Bulk insert all chunks
            self.db.bulk_insert_mappings(DocumentChunk, chunk_mappings)
            self.db.commit()

            logger.info(f"Stored {len(chunk_mappings)} chunks for document {document_id}")
            return len(chunk_mappings)

        except Exception as e:
            self.db.rollback()
            logger.error(f"Failed to store chunks: {str(e)}", exc_info=True)
            raise DocumentProcessingError(f"Failed to store chunks: {str(e)}")

    def process_document(
        self,
        document_id: str,
        tenant_id: str,
        file_path: str
    ) -> Dict[str, Any]:
        """
        Main processing pipeline for PDF documents

        Args:
            document_id: UUID of the document
            tenant_id: UUID of the tenant
            file_path: Path to the PDF file

        Returns:
            Dict with processing results (document_id, status, chunks_created)

        Raises:
            DocumentProcessingError: If any step fails
        """
        logger.info(f"Starting document processing: {document_id}, tenant: {tenant_id}")

        try:
            # Step 1: Validate tenant access
            document = self.validate_tenant_access(document_id, tenant_id)

            # Step 2: Update status to 'processing'
            self.update_processing_status(document_id, "processing")

            # Step 3: Validate file exists
            self.validate_file_path(file_path)

            # Step 4: Extract text from PDF
            pages = self.extract_text_from_pdf(file_path)

            # Step 5: Chunk text
            chunks = self.chunk_text(pages)

            # Step 6: Store chunks
            chunks_created = self.store_chunks(document_id, tenant_id, chunks)

            # Step 7: Update status to 'completed'
            self.update_processing_status(document_id, "completed")

            logger.info(f"Successfully processed document {document_id}")

            return {
                "document_id": str(document_id),
                "status": "completed",
                "chunks_created": chunks_created
            }

        except DocumentProcessingError as e:
            # Update status to 'failed' with error message
            self.update_processing_status(document_id, "failed", str(e))
            raise

        except Exception as e:
            # Catch any unexpected errors
            logger.error(f"Unexpected error processing document: {str(e)}", exc_info=True)
            self.update_processing_status(document_id, "failed", str(e))
            raise DocumentProcessingError(f"Processing failed: {str(e)}")
