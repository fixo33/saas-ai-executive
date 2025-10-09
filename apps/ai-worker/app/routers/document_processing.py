"""
Document processing API endpoints

Provides POST /ai/process-document endpoint for PDF text extraction and chunking
"""

import logging
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.document_processor import DocumentProcessor, DocumentProcessingError

# Configure logging
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["document-processing"])


# Request/Response DTOs
class ProcessDocumentRequest(BaseModel):
    """Request body for process-document endpoint"""
    model_config = {
        "json_schema_extra": {
            "example": {
                "document_id": "550e8400-e29b-41d4-a716-446655440000",
                "tenant_id": "660e8400-e29b-41d4-a716-446655440000",
                "file_path": "/uploads/tenant-id/uuid-filename.pdf",
                "file_type": "pdf"
            }
        }
    }

    document_id: str = Field(..., description="UUID of the document to process")
    tenant_id: str = Field(..., description="UUID of the tenant")
    file_path: str = Field(..., description="Absolute path to the PDF file")
    file_type: str = Field(..., description="Type of file (e.g., 'pdf')")


class ProcessDocumentResponse(BaseModel):
    """Response body for successful processing"""
    model_config = {
        "json_schema_extra": {
            "example": {
                "document_id": "550e8400-e29b-41d4-a716-446655440000",
                "status": "completed",
                "chunks_created": 78
            }
        }
    }

    document_id: str
    status: str
    chunks_created: int


class ErrorResponse(BaseModel):
    """Error response format"""
    model_config = {
        "json_schema_extra": {
            "example": {
                "error": {
                    "code": "PROCESSING_FAILED",
                    "message": "Failed to extract text from PDF: corrupted file",
                    "document_id": "550e8400-e29b-41d4-a716-446655440000"
                }
            }
        }
    }

    error: dict


@router.post(
    "/process-document",
    response_model=ProcessDocumentResponse,
    status_code=status.HTTP_200_OK,
    responses={
        400: {"model": ErrorResponse, "description": "Bad Request - Invalid file path"},
        403: {"model": ErrorResponse, "description": "Forbidden - Tenant ID mismatch"},
        500: {"model": ErrorResponse, "description": "Internal Server Error - Processing failed"}
    }
)
async def process_document(
    request: ProcessDocumentRequest,
    db: Session = Depends(get_db)
) -> ProcessDocumentResponse:
    """
    Process a document (PDF, DOCX, XLSX): extract text and create chunks

    This endpoint:
    1. Validates tenant_id matches Document.tenant_id (security check)
    2. Updates Document.processing_status to 'processing'
    3. Extracts text based on file_type (PDF/DOCX/XLSX)
    4. Splits text into chunks (1000 chars, 200 overlap)
    5. Stores chunks in DocumentChunk table with file_type metadata
    6. Updates Document.processing_status to 'completed' or 'failed'

    Args:
        request: ProcessDocumentRequest with document_id, tenant_id, file_path, file_type
        db: Database session (injected)

    Returns:
        ProcessDocumentResponse with document_id, status, and chunks_created

    Raises:
        HTTPException: 400 if file not found, 403 if tenant mismatch, 500 if processing fails
    """
    logger.info(
        f"Received process-document request: "
        f"document_id={request.document_id}, tenant_id={request.tenant_id}"
    )

    try:
        # Initialize document processor
        processor = DocumentProcessor(db)

        # Process the document
        result = processor.process_document(
            document_id=request.document_id,
            tenant_id=request.tenant_id,
            file_path=request.file_path,
            file_type=request.file_type
        )

        return ProcessDocumentResponse(**result)

    except DocumentProcessingError as e:
        error_message = str(e)

        # Determine appropriate status code
        if "not found" in error_message.lower():
            status_code = status.HTTP_400_BAD_REQUEST
            error_code = "FILE_NOT_FOUND"
        elif "mismatch" in error_message.lower() or "denied" in error_message.lower():
            status_code = status.HTTP_403_FORBIDDEN
            error_code = "TENANT_MISMATCH"
        else:
            status_code = status.HTTP_500_INTERNAL_SERVER_ERROR
            error_code = "PROCESSING_FAILED"

        logger.error(
            f"Document processing failed: {error_code} - {error_message}",
            extra={
                "document_id": request.document_id,
                "tenant_id": request.tenant_id,
                "error_code": error_code
            }
        )

        raise HTTPException(
            status_code=status_code,
            detail={
                "error": {
                    "code": error_code,
                    "message": error_message,
                    "document_id": request.document_id
                }
            }
        )

    except Exception as e:
        logger.error(
            f"Unexpected error in process-document endpoint: {str(e)}",
            exc_info=True,
            extra={
                "document_id": request.document_id,
                "tenant_id": request.tenant_id
            }
        )

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": "An unexpected error occurred during processing",
                    "document_id": request.document_id
                }
            }
        )
