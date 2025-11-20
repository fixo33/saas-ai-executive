"""
Document processing service for PDF text extraction and chunking

This module handles:
- PDF text extraction using LangChain's PyPDFLoader
- Text chunking with RecursiveCharacterTextSplitter
- Chunk storage in DocumentChunk table
"""

import os
import logging
import unicodedata
from datetime import datetime
from typing import List, Dict, Any
from langchain_community.document_loaders import PyPDFLoader

try:
    # langchain>=0.1 ships text splitters in a dedicated package
    from langchain_text_splitters import RecursiveCharacterTextSplitter
except ModuleNotFoundError:  # pragma: no cover - fallback for older installs
    # Older langchain versions still expose text_splitter module
    from langchain.text_splitter import RecursiveCharacterTextSplitter  # type: ignore
from sqlalchemy.orm import Session
from sqlalchemy import update
from app.models import Document, DocumentChunk
from app.services.embedding_service import EmbeddingService
from app.config import OPENAI_API_KEY
import openai

# Configure logging
logger = logging.getLogger(__name__)


def normalize_text(text: str) -> str:
    """
    Normaliza texto extraído de PDFs para corregir problemas de encoding
    
    Args:
        text: Texto original extraído
        
    Returns:
        Texto normalizado y limpio
    """
    # Normalización Unicode NFD -> NFC
    text = unicodedata.normalize('NFC', text)
    
    # Eliminar caracteres de control excepto saltos de línea y tabs
    text = ''.join(char for char in text if char == '\n' or char == '\t' or not unicodedata.category(char).startswith('C'))
    
    # Normalizar espacios múltiples
    text = ' '.join(text.split())
    
    # Restaurar saltos de línea dobles (párrafos)
    text = text.replace(' \n ', '\n\n')
    
    return text.strip()


class ChunkingStrategy:
    """Estrategias de chunking según tipo de documento"""
    
    LEGAL = {
        "chunk_size": 3000,
        "chunk_overlap": 600,
        "separators": ["\n\n\n", "\n\n", "\n", ". ", " ", ""]
    }
    
    TECHNICAL = {
        "chunk_size": 2500,
        "chunk_overlap": 500,
        "separators": ["\n\n", "\n", ". ", " ", ""]
    }
    
    GENERAL = {
        "chunk_size": 2000,
        "chunk_overlap": 400,
        "separators": ["\n\n", "\n", " ", ""]
    }
    
    @staticmethod
    def get_strategy(filename: str) -> dict:
        """
        Determina estrategia de chunking basada en nombre de archivo
        
        Args:
            filename: Nombre del archivo a procesar
            
        Returns:
            Dict con configuración de chunking
        """
        filename_lower = filename.lower()
        
        # Documentos legales
        legal_keywords = [
            'contrato', 'acuerdo', 'política', 'privacidad', 
            'términos', 'condiciones', 'legal', 'ley',
            'reglamento', 'normativa', 'decreto'
        ]
        if any(keyword in filename_lower for keyword in legal_keywords):
            return ChunkingStrategy.LEGAL
        
        # Documentos técnicos
        technical_keywords = [
            'manual', 'especificación', 'arquitectura',
            'documentación', 'técnico', 'api'
        ]
        if any(keyword in filename_lower for keyword in technical_keywords):
            return ChunkingStrategy.TECHNICAL
        
        # Por defecto
        return ChunkingStrategy.GENERAL


class DocumentProcessingError(Exception):
    """Custom exception for document processing errors"""
    pass


class DocumentProcessor:
    """
    Service class for processing PDF documents
    Handles text extraction, chunking, and storage
    """

    def __init__(self, db: Session, filename: str = None):
        self.db = db
        
        # Determinar estrategia de chunking
        if filename:
            strategy = ChunkingStrategy.get_strategy(filename)
        else:
            strategy = ChunkingStrategy.GENERAL
        
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=strategy["chunk_size"],
            chunk_overlap=strategy["chunk_overlap"],
            length_function=len,
            separators=strategy["separators"]
        )
        
        logger.info(
            f"DocumentProcessor initialized with chunking strategy: "
            f"chunk_size={strategy['chunk_size']}, "
            f"overlap={strategy['chunk_overlap']}"
        )
        
        # Initialize embedding service with OpenAI API key
        self.embedding_service = EmbeddingService(api_key=OPENAI_API_KEY)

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
            loader = PyPDFLoader(
                file_path,
                extract_images=False  # Optimización: no extraer imágenes
            )
            pages = loader.load()
            
            # Normalizar texto de cada documento
            for doc in pages:
                doc.page_content = normalize_text(doc.page_content)

            logger.info(f"Extracted {len(pages)} pages from PDF")
            return pages

        except Exception as e:
            logger.error(f"Failed to extract text from PDF: {str(e)}", exc_info=True)
            raise DocumentProcessingError(f"Failed to extract text from PDF: {str(e)}")

    def extract_text_from_docx(self, file_path: str) -> List[Any]:
        """
        Extract text from DOCX using Docx2txtLoader

        Args:
            file_path: Path to the DOCX file

        Returns:
            List of LangChain Document objects with page_content and metadata

        Raises:
            DocumentProcessingError: If DOCX loading fails
        """
        try:
            from langchain_community.document_loaders import Docx2txtLoader
            from zipfile import BadZipFile

            logger.info(f"Loading DOCX: {file_path}")
            loader = Docx2txtLoader(file_path)
            documents = loader.load()

            logger.info(f"Extracted {len(documents)} documents from DOCX")
            return documents

        except BadZipFile as e:
            logger.error(f"Corrupted DOCX file: {file_path}", exc_info=True)
            raise DocumentProcessingError("Document file is corrupted")
        except Exception as e:
            error_msg = str(e).lower()
            if "password" in error_msg or "encrypted" in error_msg:
                logger.warning(f"Password-protected DOCX file: {file_path}")
                raise DocumentProcessingError("Password-protected files are not supported")
            logger.error(f"Failed to extract text from DOCX: {str(e)}", exc_info=True)
            raise DocumentProcessingError(f"Failed to extract text from DOCX: {str(e)}")

    def extract_text_from_xlsx(self, file_path: str) -> List[Any]:
        """
        Extract text from XLSX using UnstructuredExcelLoader

        Args:
            file_path: Path to the XLSX file

        Returns:
            List of LangChain Document objects with page_content and metadata

        Raises:
            DocumentProcessingError: If XLSX loading fails
        """
        try:
            from langchain_community.document_loaders import UnstructuredExcelLoader
            from zipfile import BadZipFile

            logger.info(f"Loading XLSX: {file_path}")
            loader = UnstructuredExcelLoader(file_path)
            documents = loader.load()

            # Preserve sheet names in metadata
            for doc in documents:
                if 'sheet_name' in doc.metadata:
                    doc.metadata['sheet'] = doc.metadata['sheet_name']

            logger.info(f"Extracted {len(documents)} documents from XLSX")
            return documents

        except BadZipFile as e:
            logger.error(f"Corrupted XLSX file: {file_path}", exc_info=True)
            raise DocumentProcessingError("Spreadsheet file is corrupted")
        except Exception as e:
            error_msg = str(e).lower()
            if "password" in error_msg or "encrypted" in error_msg:
                logger.warning(f"Password-protected XLSX file: {file_path}")
                raise DocumentProcessingError("Password-protected files are not supported")
            logger.error(f"Failed to extract text from XLSX: {str(e)}", exc_info=True)
            raise DocumentProcessingError(f"Failed to extract text from XLSX: {str(e)}")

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
        chunks: List[Any],
        embeddings: List[List[float]] = None,
        file_type: str = None
    ) -> int:
        """
        Store chunks in DocumentChunk table using bulk insert

        Args:
            document_id: UUID of the document
            tenant_id: UUID of the tenant
            chunks: List of LangChain Document objects
            embeddings: List of embedding vectors (optional, for RAG)
            file_type: File type ('pdf', 'docx', 'xlsx')

        Returns:
            Number of chunks created
        """
        try:
            import uuid
            # Prepare chunk mappings for bulk insert
            chunk_mappings = []
            for idx, chunk in enumerate(chunks):
                # Extract metadata from chunk
                metadata = chunk.metadata or {}
                page_number = metadata.get("page")
                sheet_name = metadata.get("sheet")

                # Build metadata JSON
                chunk_metadata = {}
                if page_number is not None:
                    chunk_metadata["page"] = page_number
                if sheet_name is not None:
                    chunk_metadata["sheet"] = sheet_name
                if file_type:
                    chunk_metadata["file_type"] = file_type

                chunk_data = {
                    "id": str(uuid.uuid4()),  # Generate UUID string for chunk ID
                    "document_id": document_id,
                    "tenant_id": tenant_id,
                    "chunk_index": idx,
                    "content": chunk.page_content,
                    "metadata_": chunk_metadata,
                    "updated_at": datetime.utcnow()  # Explicitly set updated_at to prevent NOT NULL constraint violation
                }

                # Add embedding if available
                if embeddings and idx < len(embeddings):
                    chunk_data["embedding"] = embeddings[idx]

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

    async def process_document(
        self,
        document_id: str,
        tenant_id: str,
        file_path: str,
        file_type: str = "pdf"
    ) -> Dict[str, Any]:
        """
        Main processing pipeline for documents (PDF, DOCX, XLSX)

        Args:
            document_id: UUID of the document
            tenant_id: UUID of the tenant
            file_path: Path to the document file
            file_type: File type ('pdf', 'docx', 'xlsx')

        Returns:
            Dict with processing results (document_id, status, chunks_created)

        Raises:
            DocumentProcessingError: If any step fails
        """
        logger.info(f"Starting document processing: {document_id}, tenant: {tenant_id}, file_type: {file_type}")

        try:
            # Step 1: Validate tenant access
            document = self.validate_tenant_access(document_id, tenant_id)

            # Step 2: Update status to 'processing'
            self.update_processing_status(document_id, "processing")

            # Step 3: Validate file exists
            self.validate_file_path(file_path)

            # Step 4: Extract text based on file type
            if file_type == 'pdf':
                documents = self.extract_text_from_pdf(file_path)
            elif file_type == 'docx':
                documents = self.extract_text_from_docx(file_path)
            elif file_type == 'xlsx':
                documents = self.extract_text_from_xlsx(file_path)
            else:
                raise ValueError(f"Unsupported file type: {file_type}")

            # Step 5: Chunk text
            chunks = self.chunk_text(documents)

            # Step 5.5: Generate embeddings for chunks
            chunk_texts = [chunk.page_content for chunk in chunks]

            try:
                embeddings = await self.embedding_service.generate_embeddings(chunk_texts)
            except openai.OpenAIError as e:
                logger.error(f"Embedding generation failed: {str(e)}")
                self.update_processing_status(document_id, "failed", "Embedding generation failed")
                raise DocumentProcessingError("Embedding generation failed")

            # Step 6: Store chunks with embeddings and file_type metadata
            chunks_created = self.store_chunks(document_id, tenant_id, chunks, embeddings, file_type)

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
