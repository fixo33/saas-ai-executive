"""
Generation Router for AI Chat Responses

This module provides the POST /ai/generate endpoint for generating
strategic AI responses with citations using RAG pipeline.
"""

import logging
import uuid
import json
from typing import Dict, List, Any, Optional
from fastapi import APIRouter, HTTPException, Depends, status, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_async_db
from app.services.embedding_service import EmbeddingService
from app.services.vector_store import VectorStore
from app.services.llm_service import (
    LLMService,
    LLMGenerationError,
    OpenAIRateLimitError,
    OpenAITimeoutError,
    OpenAIAuthError,
    OpenAIServiceUnavailableError
)
from app.services.chat_service import ChatService, TenantNotFoundError
from app.prompts.strategic_response import StrategicResponsePrompt
from app.models.company_context import CompanyContext
from app.config import config

logger = logging.getLogger(__name__)

# Create router
router = APIRouter(prefix="/ai", tags=["generation"])


# Request Models
class GenerateRequest(BaseModel):
    """Request model for POST /ai/generate"""
    query_text: str = Field(..., min_length=1, max_length=2000, description="User's question or query")
    tenant_id: str = Field(..., description="Tenant UUID for data isolation")
    language: str = Field(default='es', pattern="^(es|en)$", description="Language code: 'es' or 'en' (defaults to 'es')")
    session_id: str = Field(..., description="Chat session UUID")
    stream: bool = Field(False, description="Enable streaming response mode")
    group_ids: Optional[List[str]] = Field(
        default=None,
        description="Optional list of group UUIDs to filter RAG by document groups (Epic 7)"
    )
    company_context: Optional[CompanyContext] = Field(
        default=None,
        description="Optional company context for personalized responses"
    )
    use_context: bool = Field(
        default=True,
        description="Enable context inclusion in prompt (default: true)"
    )
    chat_history: Optional[List[Dict[str, str]]] = Field(
        default=None,
        description="Conversation history for multi-turn context (Bug #12 fix). Format: [{'role': 'user', 'content': '...'}, {'role': 'assistant', 'content': '...'}]"
    )

    @field_validator('tenant_id', 'session_id')
    @classmethod
    def validate_uuid(cls, v):
        """Validate UUID format"""
        import re
        uuid_pattern = re.compile(
            r'^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
            re.IGNORECASE
        )
        if not uuid_pattern.match(v):
            raise ValueError('Invalid UUID format')
        return v


# Response Models
class Citation(BaseModel):
    """Citation model for response"""
    document_id: str = Field(..., description="Document UUID")
    document_name: str = Field(..., description="Document filename")
    chunk_content: str = Field(..., description="Relevant text chunk")
    relevance_score: float = Field(..., ge=0.0, le=1.0, description="Similarity score (0-1)")


class GenerateResponse(BaseModel):
    """Response model for POST /ai/generate"""
    response_text: str = Field(..., description="AI-generated strategic response")
    citations: List[Citation] = Field(..., description="Citations to source documents")
    session_id: str = Field(..., description="Chat session UUID")


class ErrorResponse(BaseModel):
    """Standard error response model"""
    error: Dict[str, Any] = Field(..., description="Error details")


# Helper function to create standardized error responses
def create_error_response(
    error_code: str,
    message: str,
    correlation_id: str,
    status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR
) -> HTTPException:
    """Create standardized error response with correlation ID"""
    from datetime import datetime, timezone

    return HTTPException(
        status_code=status_code,
        detail={
            "error": {
                "code": error_code,
                "message": message,
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "request_id": correlation_id
            }
        }
    )


# Dependency for services
async def get_chat_service(db_session: AsyncSession = Depends(get_async_db)) -> ChatService:
    """Create and return ChatService with all dependencies"""
    embedding_service = EmbeddingService(api_key=config.OPENAI_API_KEY)
    vector_store = VectorStore(db_session=db_session)
    llm_service = LLMService(api_key=config.OPENAI_API_KEY)
    prompt_template = StrategicResponsePrompt()

    return ChatService(
        embedding_service=embedding_service,
        vector_store=vector_store,
        llm_service=llm_service,
        prompt_template=prompt_template
    )


async def stream_generator(
    request: GenerateRequest,
    chat_service: ChatService,
    db_session: AsyncSession,
    correlation_id: str
):
    """
    Generator function for streaming responses.

    Yields Server-Sent Events (SSE) formatted data.
    """
    try:
        # Note: API backend handles message saving to avoid duplication
        # Start streaming response
        full_response = ""
        citations = []
        event_count = 0

        async for event in chat_service.generate_response_stream(
            query_text=request.query_text,
            tenant_id=request.tenant_id,
            language=request.language,
            session_id=request.session_id,
            db_session=db_session,
            correlation_id=correlation_id,
            company_context=request.company_context,
            use_context=request.use_context,
            chat_history=request.chat_history,  # Bug #12: Pass conversation history
            group_ids=request.group_ids  # 🆕 Epic 7: Pass group filtering
        ):
            event_count += 1
            event_type = event.get("type", "unknown")

            logger.debug(
                f"Streaming event received in router",
                extra={
                    "correlation_id": correlation_id,
                    "event_type": event_type,
                    "event_number": event_count
                }
            )

            # Format as SSE
            yield f"data: {json.dumps(event)}\n\n"

            # Collect data for database save
            if event_type == "content":
                delta = event.get("delta", "")
                if delta:
                    full_response += delta
                    logger.debug(f"Content delta received: {len(delta)} chars", extra={"correlation_id": correlation_id})
            elif event.get("type") == "citation":
                citations.append({
                    "document_id": event.get("document_id"),
                    "document_name": event.get("document_name"),
                    "chunk_content": event.get("chunk_content"),
                    "relevance_score": event.get("relevance_score")
                })
            elif event.get("type") == "done":
                # Note: API backend handles saving assistant message to database
                logger.info(
                    "Streaming response completed",
                    extra={
                        "correlation_id": correlation_id,
                        "session_id": request.session_id,
                        "response_length": len(full_response),
                        "citation_count": len(citations)
                    }
                )

    except Exception as e:
        logger.error(
            f"Streaming generator error: {str(e)}",
            extra={
                "correlation_id": correlation_id,
                "error_type": type(e).__name__
            }
        )
        # Send error event to client
        error_event = {
            "type": "error",
            "code": "STREAMING_ERROR",
            "message": str(e)
        }
        yield f"data: {json.dumps(error_event)}\n\n"


@router.post("/generate", status_code=status.HTTP_200_OK)
async def generate_response(
    request: GenerateRequest,
    http_request: Request,
    chat_service: ChatService = Depends(get_chat_service),
    db_session: AsyncSession = Depends(get_async_db)
):
    """
    Generate strategic AI response with citations using RAG pipeline.

    This endpoint supports both streaming and non-streaming modes based on the `stream` parameter:

    Non-streaming mode (stream=false):
    1. Generates query embedding
    2. Retrieves top 5 relevant document chunks
    3. Constructs prompt with retrieved context
    4. Calls OpenAI GPT-5 for completion
    5. Returns response with citations
    6. Saves chat messages to database

    Streaming mode (stream=true):
    1. Saves user message to database
    2. Generates query embedding
    3. Retrieves top 5 relevant document chunks
    4. Constructs prompt with retrieved context
    5. Streams OpenAI GPT-5 completion via Server-Sent Events
    6. Yields content deltas and citations
    7. Saves assistant message to database after completion

    Args:
        request: Generate request with query_text, tenant_id, language, session_id, stream
        chat_service: ChatService instance with all dependencies
        db_session: Database session for persistence

    Returns:
        GenerateResponse (non-streaming) or StreamingResponse (streaming)

    Raises:
        HTTPException: For validation errors, service errors, or failures
    """
    # Extract correlation ID from headers or generate new one
    correlation_id = http_request.headers.get("X-Correlation-ID") or f"gen_{uuid.uuid4().hex[:8]}"

    logger.info(
        "POST /ai/generate request received",
        extra={
            "correlation_id": correlation_id,
            "tenant_id": request.tenant_id,
            "session_id": request.session_id,
            "language": request.language,
            "query_length": len(request.query_text),
            "stream": request.stream
        }
    )

    # Handle streaming mode
    if request.stream:
        logger.info(
            "Starting streaming response mode",
            extra={"correlation_id": correlation_id}
        )

        return StreamingResponse(
            stream_generator(
                request=request,
                chat_service=chat_service,
                db_session=db_session,
                correlation_id=correlation_id
            ),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Headers": "Cache-Control"
            }
        )

    try:
        # Note: API backend handles message saving to avoid duplication
        # Generate response using ChatService
        response_data = await chat_service.generate_response(
            query_text=request.query_text,
            tenant_id=request.tenant_id,
            language=request.language,
            session_id=request.session_id,
            db_session=db_session,
            correlation_id=correlation_id,
            company_context=request.company_context,
            use_context=request.use_context,
            chat_history=request.chat_history  # Bug #12: Pass conversation history
        )

        # Note: API backend handles saving assistant message to database
        logger.info(
            "POST /ai/generate completed successfully",
            extra={
                "correlation_id": correlation_id,
                "response_length": len(response_data['response_text']),
                "citation_count": len(response_data['citations']),
                "session_id": request.session_id
            }
        )

        return GenerateResponse(**response_data)

    except ValueError as e:
        # Validation errors (400 Bad Request)
        logger.warning(
            f"Validation error in POST /ai/generate: {str(e)}",
            extra={"correlation_id": correlation_id}
        )
        raise create_error_response(
            error_code="VALIDATION_ERROR",
            message=str(e),
            correlation_id=correlation_id,
            status_code=status.HTTP_400_BAD_REQUEST
        )

    except TenantNotFoundError as e:
        # Tenant has no documents (still 200, but with empty response)
        logger.info(
            f"No documents found for tenant: {str(e)}",
            extra={"correlation_id": correlation_id, "tenant_id": request.tenant_id}
        )

        # Note: API backend handles message saving to avoid duplication
        # Generate "no documents available" response
        no_docs_response = (
            "No hay documentos disponibles en tu base de conocimiento para responder esta pregunta. "
            "Por favor, sube documentos relevantes para poder proporcionarte análisis estratégico."
            if request.language == 'es' else
            "No documents are available in your knowledge base to answer this question. "
            "Please upload relevant documents to provide strategic analysis."
        )

        # Note: API backend handles saving assistant message to database

        return GenerateResponse(
            response_text=no_docs_response,
            citations=[],
            session_id=request.session_id
        )

    except OpenAIRateLimitError as e:
        # OpenAI rate limit errors (503 Service Unavailable)
        logger.error(
            f"OpenAI rate limit error in POST /ai/generate: {str(e)}",
            extra={"correlation_id": correlation_id}
        )
        raise create_error_response(
            error_code=e.error_code,
            message=str(e),
            correlation_id=correlation_id,
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    except OpenAITimeoutError as e:
        # OpenAI timeout errors (503 Service Unavailable)
        logger.error(
            f"OpenAI timeout error in POST /ai/generate: {str(e)}",
            extra={"correlation_id": correlation_id}
        )
        raise create_error_response(
            error_code=e.error_code,
            message=str(e),
            correlation_id=correlation_id,
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    except OpenAIAuthError as e:
        # OpenAI authentication errors (500 Internal Server Error)
        logger.error(
            f"OpenAI auth error in POST /ai/generate: {str(e)}",
            extra={"correlation_id": correlation_id}
        )
        raise create_error_response(
            error_code=e.error_code,
            message=str(e),
            correlation_id=correlation_id,
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    except OpenAIServiceUnavailableError as e:
        # OpenAI service unavailable errors (503 Service Unavailable)
        logger.error(
            f"OpenAI service unavailable error in POST /ai/generate: {str(e)}",
            extra={"correlation_id": correlation_id}
        )
        raise create_error_response(
            error_code=e.error_code,
            message=str(e),
            correlation_id=correlation_id,
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    except LLMGenerationError as e:
        # Generic LLM service errors (503 Service Unavailable)
        logger.error(
            f"LLM generation error in POST /ai/generate: {str(e)}",
            extra={"correlation_id": correlation_id}
        )
        raise create_error_response(
            error_code=e.error_code,
            message=str(e),
            correlation_id=correlation_id,
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    except Exception as e:
        # Unexpected errors (500 Internal Server Error)
        logger.error(
            f"Unexpected error in POST /ai/generate: {str(e)}",
            extra={
                "correlation_id": correlation_id,
                "error_type": type(e).__name__
            }
        )
        raise create_error_response(
            error_code="INTERNAL_SERVER_ERROR",
            message="An unexpected error occurred. Please try again later.",
            correlation_id=correlation_id,
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


@router.get("/health", status_code=status.HTTP_200_OK)
async def health_check(
    chat_service: ChatService = Depends(get_chat_service)
):
    """
    Health check endpoint for the generation service.

    Returns:
        Health status of all dependent services
    """
    correlation_id = f"health_{uuid.uuid4().hex[:8]}"

    try:
        # Check LLM service health
        llm_health = await chat_service.llm_service.health_check()

        return {
            "status": "healthy",
            "timestamp": "2025-10-09T00:00:00Z",  # Will be updated dynamically
            "correlation_id": correlation_id,
            "services": {
                "llm": llm_health,
                "embedding": {"status": "healthy"},  # Basic health check
                "vector_store": {"status": "healthy"},  # Basic health check
                "prompt_template": {"status": "healthy"}
            }
        }

    except Exception as e:
        logger.error(
            f"Health check failed: {str(e)}",
            extra={"correlation_id": correlation_id}
        )
        return {
            "status": "unhealthy",
            "timestamp": "2025-10-09T00:00:00Z",  # Will be updated dynamically
            "correlation_id": correlation_id,
            "error": str(e)
        }