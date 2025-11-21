"""
Retrieval Router for Semantic Search

This router handles POST /ai/retrieve endpoint for semantic search
on document embeddings using OpenAI and pgvector.
"""

import logging
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel, Field, field_validator

from app.database import get_async_db
from app.services.embedding_service import EmbeddingService
from app.services.vector_store import VectorStore
from app.config import OPENAI_API_KEY

# Configure logging
logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/ai", tags=["retrieval"])

# Initialize services
embedding_service = EmbeddingService(api_key=OPENAI_API_KEY)


# Pydantic models for request/response
class RetrievalRequest(BaseModel):
    """Request model for semantic search"""
    query_text: str = Field(..., min_length=1, max_length=1000, description="Query text to search for")
    tenant_id: str = Field(..., description="Tenant UUID for filtering results")
    top_k: Optional[int] = Field(5, ge=1, le=20, description="Number of results to return")

    @field_validator('tenant_id')
    @classmethod
    def validate_tenant_id(cls, v):
        """Validate tenant_id is a valid UUID"""
        try:
            uuid.UUID(str(v))
            return v
        except ValueError:
            raise ValueError("tenant_id must be a valid UUID")


class ChunkResult(BaseModel):
    """Model for individual chunk result"""
    chunk_id: str = Field(..., description="Chunk UUID")
    document_id: str = Field(..., description="Document UUID")
    document_name: str = Field(..., description="Document filename")
    content: str = Field(..., description="Chunk text content")
    similarity_score: float = Field(..., ge=0.0, le=1.0, description="Cosine similarity score")
    metadata: dict = Field(default_factory=dict, description="Chunk metadata")


class RetrievalResponse(BaseModel):
    """Response model for semantic search"""
    chunks: List[ChunkResult] = Field(default_factory=list, description="Retrieved chunks")
    total_found: int = Field(..., description="Total number of chunks found")
    query_text: str = Field(..., description="Original query text")
    tenant_id: str = Field(..., description="Tenant ID used for search")
    top_k: int = Field(..., description="Number of results requested")


class ErrorResponse(BaseModel):
    """Model for error responses"""
    error: str = Field(..., description="Error message")
    code: str = Field(..., description="Error code")
    correlation_id: str = Field(..., description="Request correlation ID")


@router.post("/retrieve", response_model=RetrievalResponse, status_code=status.HTTP_200_OK)
async def retrieve_chunks(
    request: RetrievalRequest,
    db: AsyncSession = Depends(get_async_db),
    http_request: Request = None
):
    """
    Perform semantic search on document embeddings

    Args:
        request: Retrieval request with query_text, tenant_id, and top_k
        db: Async database session
        http_request: FastAPI Request object for correlation ID

    Returns:
        RetrievalResponse with list of similar chunks sorted by similarity score

    Raises:
        HTTPException: For validation errors, service errors, or database failures
    """
    correlation_id = getattr(http_request.state, 'correlation_id', 'unknown')

    logger.info(
        f"[{correlation_id}] Received retrieval request: "
        f"tenant_id={request.tenant_id}, top_k={request.top_k}, "
        f"query_length={len(request.query_text)}"
    )

    try:
        # Initialize vector store with database session
        vector_store = VectorStore(db_session=db)

        # Check if tenant has any documents
        chunk_count = await vector_store.get_tenant_chunk_count(request.tenant_id)
        if chunk_count == 0:
            logger.info(
                f"[{correlation_id}] Tenant {request.tenant_id} has no documents, "
                f"returning empty results"
            )
            return RetrievalResponse(
                chunks=[],
                total_found=0,
                query_text=request.query_text,
                tenant_id=request.tenant_id,
                top_k=request.top_k
            )

        # Generate embedding for query text
        logger.info(f"[{correlation_id}] Generating embedding for query text")
        query_embedding = await embedding_service.generate_embedding(request.query_text)

        # Perform adaptive semantic search
        from app.config import config
        logger.info(
            f"[{correlation_id}] Performing adaptive semantic search with "
            f"thresholds: max={config.SIMILARITY_THRESHOLD_MAX}, min={config.SIMILARITY_THRESHOLD_MIN}"
        )
        search_results = await vector_store.semantic_search_adaptive(
            query_embedding=query_embedding,
            tenant_id=request.tenant_id,
            top_k=request.top_k,
            min_results=1,
            max_threshold=config.SIMILARITY_THRESHOLD_MAX,
            min_threshold=config.SIMILARITY_THRESHOLD_MIN
        )

        # Convert results to response format
        chunks = []
        for chunk, document_name, similarity_score in search_results:
            chunk_result = ChunkResult(
                chunk_id=chunk.id,
                document_id=chunk.document_id,
                document_name=document_name,
                content=chunk.content,
                similarity_score=similarity_score,
                metadata=chunk.metadata_ or {}
            )
            chunks.append(chunk_result)

        logger.info(
            f"[{correlation_id}] Retrieval successful: "
            f"found {len(chunks)} chunks for tenant {request.tenant_id}"
        )

        return RetrievalResponse(
            chunks=chunks,
            total_found=len(chunks),
            query_text=request.query_text,
            tenant_id=request.tenant_id,
            top_k=request.top_k
        )

    except ValueError as e:
        # Validation errors
        logger.warning(f"[{correlation_id}] Validation error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={
                "error": str(e),
                "code": "VALIDATION_ERROR",
                "correlation_id": correlation_id
            }
        )

    except Exception as e:
        # Service/database errors
        logger.error(f"[{correlation_id}] Retrieval failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "error": "Internal service error",
                "code": "SERVICE_ERROR",
                "correlation_id": correlation_id
            }
        )


@router.get("/health", status_code=status.HTTP_200_OK)
async def health_check(
    db: AsyncSession = Depends(get_async_db),
    http_request: Request = None
):
    """
    Health check endpoint for monitoring

    Returns:
        Health status with database and OpenAI connectivity

    Raises:
        HTTPException: If health checks fail
    """
    correlation_id = getattr(http_request.state, 'correlation_id', 'unknown')

    try:
        # Check database connectivity
        vector_store = VectorStore(db_session=db)
        pgvector_available = await vector_store.check_pgvector_extension()

        if not pgvector_available:
            logger.error(f"[{correlation_id}] pgvector extension not available")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail={
                    "error": "pgvector extension not available",
                    "code": "PGVECTOR_UNAVAILABLE",
                    "correlation_id": correlation_id
                }
            )

        # Check OpenAI connectivity (simple embedding generation)
        test_embedding = await embedding_service.generate_embedding("health check")

        return {
            "status": "healthy",
            "services": {
                "database": "connected",
                "pgvector": "available",
                "openai": "connected"
            },
            "correlation_id": correlation_id
        }

    except Exception as e:
        logger.error(f"[{correlation_id}] Health check failed: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "error": "Service unavailable",
                "code": "HEALTH_CHECK_FAILED",
                "correlation_id": correlation_id
            }
        )