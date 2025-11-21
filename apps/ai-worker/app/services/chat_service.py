"""
Chat Service for RAG Orchestration

This service orchestrates the complete RAG pipeline:
1. Generate query embedding
2. Retrieve relevant document chunks
3. Construct prompt with context
4. Generate LLM response
5. Build citations array
6. Save chat messages to database
"""

import logging
import json
import uuid
from datetime import datetime, timezone
from typing import Dict, List, Any, Optional, AsyncIterator
from enum import Enum
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.embedding_service import EmbeddingService
from app.services.vector_store import VectorStore
from app.services.llm_service import LLMService, LLMGenerationError
from app.prompts.strategic_response import StrategicResponsePrompt
from app.models.company_context import CompanyContext
from app.utils.token_counter import count_tokens, count_context_tokens, estimate_prompt_tokens
from app.config import config


class ResponseType(str, Enum):
    """Response type enumeration"""
    RAG_ANSWER = "RAG_ANSWER"
    GENERAL_KNOWLEDGE = "GENERAL_KNOWLEDGE"


class FallbackReason(str, Enum):
    """Fallback reason enumeration"""
    NO_DOCUMENTS = "NO_DOCUMENTS"
    LOW_RELEVANCE = "LOW_RELEVANCE"

logger = logging.getLogger(__name__)


class TenantNotFoundError(Exception):
    """Raised when tenant has no documents or is not found"""
    pass


class ChatService:
    """
    Orchestrates RAG pipeline: retrieval → prompt construction → LLM generation.

    Features:
    - Complete RAG pipeline orchestration
    - Tenant isolation enforcement
    - Structured citation generation
    - Database persistence of chat messages
    - Comprehensive error handling and logging
    """

    def __init__(
        self,
        embedding_service: EmbeddingService,
        vector_store: VectorStore,
        llm_service: LLMService,
        prompt_template: StrategicResponsePrompt
    ):
        """
        Initialize ChatService with required dependencies.

        Args:
            embedding_service: Service for generating text embeddings
            vector_store: Service for semantic search
            llm_service: Service for LLM completions
            prompt_template: Template for constructing prompts
        """
        self.embedding_service = embedding_service
        self.vector_store = vector_store
        self.llm_service = llm_service
        self.prompt_template = prompt_template

        logger.info("ChatService initialized with all dependencies")

    async def _count_tenant_documents(
        self,
        tenant_id: str,
        db_session: AsyncSession
    ) -> int:
        """
        Count total documents available for tenant.

        Args:
            tenant_id: Tenant UUID
            db_session: Database session

        Returns:
            Number of documents for the tenant
        """
        try:
            return await self.vector_store.get_tenant_document_count(tenant_id)
        except Exception as e:
            logger.error(
                f"Failed to count documents for tenant {tenant_id}: {str(e)}"
            )
            return 0

    async def _generate_fallback_response(
        self,
        query: str,
        language: str,
        fallback_reason: FallbackReason,
        chat_history: Optional[List[Dict[str, str]]] = None  # Bug #12: Add conversation history
    ) -> AsyncIterator[Dict[str, Any]]:
        """
        Generate response using general knowledge fallback mode.

        Used when RAG system cannot find relevant documents to answer the query.

        Args:
            query: User's question
            language: Response language ('en' or 'es')
            fallback_reason: Reason fallback was triggered
            chat_history: Optional conversation history for context

        Yields:
            SSE events in same format as RAG responses (content, metadata, done)
        """
        from app.prompts.general_knowledge import GeneralKnowledgePrompt

        logger.info(
            f"Generating fallback response",
            extra={
                "fallback_reason": fallback_reason.value,
                "language": language,
                "query_length": len(query),
                "has_history": bool(chat_history)
            }
        )

        try:
            # Step 1: Render general knowledge prompt with conversation history
            prompt_messages = GeneralKnowledgePrompt.render(
                query=query,
                language=language,
                chat_history=chat_history  # Bug #12: Pass conversation history
            )

            # Step 2: Yield metadata event (before content)
            yield {
                'type': 'metadata',
                'response_type': ResponseType.GENERAL_KNOWLEDGE,
                'fallback_reason': fallback_reason.value,
                'similarity_scores': [],  # Empty for fallback mode
                'threshold_used': config.SIMILARITY_THRESHOLD
            }

            # Step 3: Stream LLM response
            full_content = ""
            delta_count = 0
            async for content_delta in self.llm_service.generate_completion_stream(
                messages=prompt_messages["messages"],
                correlation_id=f"fallback_{fallback_reason.value}"
            ):
                if content_delta:
                    delta_count += 1
                    full_content += content_delta
                    logger.debug(
                        f"Yielding content delta in fallback",
                        extra={"delta_length": len(content_delta), "total_so_far": len(full_content)}
                    )
                    yield {
                        'type': 'content',
                        'delta': content_delta
                    }

            logger.info(
                f"Fallback LLM streaming completed",
                extra={"delta_count": delta_count, "total_content_length": len(full_content)}
            )

            # Step 4: Yield done event (no citations for fallback)
            yield {
                'type': 'done',
                'citations_count': 0
            }

            logger.info(
                f"Fallback response generated successfully",
                extra={
                    "fallback_reason": fallback_reason.value,
                    "response_length": len(full_content)
                }
            )

        except Exception as e:
            logger.error(
                f"Error generating fallback response: {str(e)}",
                extra={
                    "fallback_reason": fallback_reason.value,
                    "error_type": type(e).__name__
                }
            )
            # Provide more specific error messages based on error type
            error_message = 'Lo siento, estoy teniendo dificultades para responder en este momento. Por favor, intenta de nuevo.'
            if "400" in str(e):
                error_message = 'No pude procesar tu solicitud. Por favor, intenta con una pregunta diferente.'
            elif "timeout" in str(e).lower():
                error_message = 'La respuesta está tomando demasiado tiempo. Por favor, intenta con una pregunta más breve.'

            yield {
                'type': 'error',
                'code': 'FALLBACK_GENERATION_ERROR',
                'message': error_message
            }

    async def generate_response(
        self,
        query_text: str,
        tenant_id: str,
        language: str,
        session_id: str,
        db_session: AsyncSession,
        correlation_id: Optional[str] = None,
        company_context: Optional[CompanyContext] = None,
        use_context: bool = True,
        chat_history: Optional[List[Dict[str, str]]] = None  # Bug #12: Conversation history
    ) -> Dict[str, Any]:
        """
        Execute full RAG pipeline and return response with citations.

        Steps:
        1. Generate query embedding
        2. Retrieve top 5 chunks
        3. Format context with prompt template
        4. Construct prompt using StrategicResponsePrompt.render() with company context
        5. Call LLM for completion
        6. Construct citations array from retrieved chunks
        7. Save to database
        8. Return response

        Args:
            query_text: User's question
            tenant_id: Tenant UUID for data isolation
            language: 'es' or 'en'
            session_id: Chat session UUID
            db_session: Database session for persistence
            correlation_id: Unique identifier for request tracking
            company_context: Optional company context for personalization
            use_context: Whether to include company context in prompt (default: True)

        Returns:
            Dict with response_text, citations, session_id

        Raises:
            ValueError: If input parameters are invalid
            TenantNotFoundError: If tenant has no documents
            LLMGenerationError: If LLM generation fails
        """
        correlation_id = correlation_id or f"chat_gen_{uuid.uuid4().hex[:8]}"

        logger.info(
            "Starting RAG pipeline for chat response generation",
            extra={
                "correlation_id": correlation_id,
                "tenant_id": tenant_id,
                "session_id": session_id,
                "language": language,
                "query_length": len(query_text),
                "has_company_context": company_context is not None,
                "use_context": use_context
            }
        )

        # Validate inputs
        self._validate_inputs(query_text, tenant_id, language, session_id)

        retrieved_chunks = []
        response_text = ""
        citations = []

        try:
            # Step 1: Generate query embedding
            logger.info(
                "Step 1: Generating query embedding",
                extra={"correlation_id": correlation_id}
            )
            query_embedding = await self.embedding_service.generate_embedding(query_text)

            # Step 2: Retrieve top 5 chunks using adaptive semantic search
            logger.info(
                "Step 2: Retrieving relevant document chunks with adaptive threshold",
                extra={
                    "correlation_id": correlation_id,
                    "max_threshold": config.SIMILARITY_THRESHOLD_MAX,
                    "min_threshold": config.SIMILARITY_THRESHOLD_MIN
                }
            )
            search_results = await self.vector_store.semantic_search_adaptive(
                query_embedding=query_embedding,
                tenant_id=tenant_id,
                top_k=20,
                min_results=3,
                max_threshold=config.SIMILARITY_THRESHOLD_MAX,
                min_threshold=config.SIMILARITY_THRESHOLD_MIN
            )

            if not search_results:
                logger.warning(
                    "No documents found for tenant",
                    extra={"correlation_id": correlation_id, "tenant_id": tenant_id}
                )
                raise TenantNotFoundError(f"No documents available for tenant {tenant_id}")

            # Convert search results to chunk dicts for prompt template
            retrieved_chunks = []
            for chunk, document_name, similarity_score in search_results:
                chunk_dict = {
                    "chunk_id": chunk.id,
                    "document_id": chunk.document_id,
                    "document_name": document_name,
                    "content": chunk.content,
                    "similarity_score": similarity_score,
                    "metadata": chunk.metadata_
                }
                retrieved_chunks.append(chunk_dict)

            logger.info(
                f"Retrieved {len(retrieved_chunks)} document chunks",
                extra={
                    "correlation_id": correlation_id,
                    "chunk_count": len(retrieved_chunks),
                    "avg_similarity": sum(c["similarity_score"] for c in retrieved_chunks) / len(retrieved_chunks)
                }
            )

            # Step 3: Format context using StrategicResponsePrompt.format_context()
            logger.info(
                "Step 3: Formatting context for prompt",
                extra={"correlation_id": correlation_id}
            )
            formatted_context = self.prompt_template.format_context(retrieved_chunks, language)

            # Step 4: Construct prompt using StrategicResponsePrompt.render()
            logger.info(
                "Step 4: Constructing prompt with context and query",
                extra={"correlation_id": correlation_id}
            )
            # Pass company context only if use_context is True
            effective_company_context = company_context if use_context else None
            prompt_messages = self.prompt_template.render(
                context=formatted_context,
                query=query_text,
                language=language,
                company_context=effective_company_context,
                chat_history=chat_history  # Bug #12: Include conversation history
            )

            # Step 4b: Track token usage
            logger.info(
                "Step 4b: Tracking token usage",
                extra={"correlation_id": correlation_id}
            )
            token_usage = estimate_prompt_tokens(
                context=formatted_context,
                query=query_text,
                company_context=effective_company_context
            )
            logger.info(
                "Token usage estimated",
                extra={
                    "correlation_id": correlation_id,
                    **token_usage
                }
            )

            # Step 5: Call LLM for completion
            logger.info(
                "Step 5: Generating LLM completion",
                extra={"correlation_id": correlation_id}
            )
            response_text = await self.llm_service.generate_completion(
                messages=prompt_messages["messages"],
                correlation_id=correlation_id
            )

            # Step 6: Construct citations array from retrieved chunks
            logger.info(
                "Step 6: Constructing citations array",
                extra={"correlation_id": correlation_id}
            )
            citations = self._construct_citations(retrieved_chunks)

            logger.info(
                "RAG pipeline completed successfully",
                extra={
                    "correlation_id": correlation_id,
                    "response_length": len(response_text),
                    "citation_count": len(citations)
                }
            )

            return {
                "response_text": response_text,
                "citations": citations,
                "session_id": session_id
            }

        except TenantNotFoundError:
            # Re-raise tenant-specific errors
            raise

        except LLMGenerationError:
            # Re-raise LLM-specific errors
            raise

        except Exception as e:
            logger.error(
                f"RAG pipeline failed: {str(e)}",
                extra={
                    "correlation_id": correlation_id,
                    "tenant_id": tenant_id,
                    "session_id": session_id,
                    "error_type": type(e).__name__
                }
            )
            raise LLMGenerationError(f"Chat response generation failed: {str(e)}")

    async def generate_response_stream(
        self,
        query_text: str,
        tenant_id: str,
        language: str,
        session_id: str,
        db_session: AsyncSession,
        correlation_id: Optional[str] = None,
        company_context: Optional[CompanyContext] = None,
        use_context: bool = True,
        chat_history: Optional[List[Dict[str, str]]] = None,  # Bug #12: Conversation history
        group_ids: Optional[List[str]] = None  # 🆕 Epic 7: Selected document groups for RAG filtering
    ) -> AsyncIterator[Dict[str, Any]]:
        """
        Execute full RAG pipeline with streaming response.

        Steps:
        1. Generate query embedding
        2. Retrieve top 5 chunks using semantic search (optionally filtered by groups)
        3. Format context using StrategicResponsePrompt.format_context()
        4. Construct prompt using StrategicResponsePrompt.render() with company context
        5. Call LLMService.generate_completion_stream (streaming mode)
        6. Yield content deltas: {"type": "content", "delta": "..."}
        7. After content completes, yield citations: {"type": "citation", ...}
        8. Yield done signal: {"type": "done"}

        Args:
            query_text: User's question
            tenant_id: Tenant UUID for data isolation
            language: 'es' or 'en'
            session_id: Chat session UUID
            db_session: Database session for persistence
            correlation_id: Unique identifier for request tracking
            company_context: Optional company context for personalization
            use_context: Whether to include company context in prompt (default: True)
            group_ids: Optional list of group UUIDs to filter chunks by document groups

        Yields:
            Streaming events: content deltas, citations, and completion signal

        Raises:
            ValueError: If input parameters are invalid
            TenantNotFoundError: If tenant has no documents
            LLMGenerationError: If LLM generation fails
        """
        correlation_id = correlation_id or f"chat_stream_{uuid.uuid4().hex[:8]}"

        logger.info(
            "Starting streaming RAG pipeline",
            extra={
                "correlation_id": correlation_id,
                "tenant_id": tenant_id,
                "session_id": session_id,
                "language": language,
                "query_length": len(query_text),
                "has_company_context": company_context is not None,
                "use_context": use_context,
                "group_ids": group_ids
            }
        )

        # Validate inputs
        self._validate_inputs(query_text, tenant_id, language, session_id)

        retrieved_chunks = []
        citations = []

        try:
            # Step 1: Check if tenant has any documents
            logger.info(
                "Step 1: Checking tenant document availability",
                extra={"correlation_id": correlation_id}
            )
            total_docs = await self._count_tenant_documents(tenant_id, db_session)

            if total_docs == 0:
                # Trigger fallback: NO_DOCUMENTS
                logger.info(
                    f"Tenant {tenant_id} has no documents, triggering fallback",
                    extra={"correlation_id": correlation_id, "tenant_id": tenant_id}
                )
                async for event in self._generate_fallback_response(
                    query=query_text,
                    language=language,
                    fallback_reason=FallbackReason.NO_DOCUMENTS,
                    chat_history=chat_history  # Bug #12: Pass conversation history to fallback
                ):
                    yield event
                return

            # Step 2: Generate query embedding
            logger.info(
                "Step 2: Generating query embedding for streaming",
                extra={"correlation_id": correlation_id}
            )
            query_embedding = await self.embedding_service.generate_embedding(query_text)

            # Step 3: Search with adaptive threshold filtering
            logger.info(
                "Step 3: Retrieving relevant document chunks with adaptive threshold filtering",
                extra={
                    "correlation_id": correlation_id,
                    "max_threshold": config.SIMILARITY_THRESHOLD_MAX,
                    "min_threshold": config.SIMILARITY_THRESHOLD_MIN,
                    "group_ids": group_ids
                }
            )
            search_results = await self.vector_store.semantic_search_adaptive(
                query_embedding=query_embedding,
                tenant_id=tenant_id,
                top_k=20,
                min_results=3,
                max_threshold=config.SIMILARITY_THRESHOLD_MAX,
                min_threshold=config.SIMILARITY_THRESHOLD_MIN,
                group_ids=group_ids  # 🆕 Epic 7: Pass group filtering
            )

            # Step 4: Check if we have results after filtering
            if not search_results:
                # Trigger fallback: LOW_RELEVANCE
                logger.info(
                    f"No results above threshold {config.SIMILARITY_THRESHOLD} for tenant {tenant_id}, triggering fallback",
                    extra={
                        "correlation_id": correlation_id,
                        "tenant_id": tenant_id,
                        "threshold": config.SIMILARITY_THRESHOLD
                    }
                )
                async for event in self._generate_fallback_response(
                    query=query_text,
                    language=language,
                    fallback_reason=FallbackReason.LOW_RELEVANCE,
                    chat_history=chat_history  # Bug #12: Pass conversation history to fallback
                ):
                    yield event
                return

            # Step 5: RAG mode - extract similarity scores for metadata
            similarity_scores = [result['similarity_score'] for result in search_results]

            # Step 6: Include metadata for RAG response
            yield {
                'type': 'metadata',
                'response_type': ResponseType.RAG_ANSWER,
                'similarity_scores': similarity_scores,
                'threshold_used': config.SIMILARITY_THRESHOLD,
                'fallback_reason': None
            }

            logger.info(
                f"Proceeding with RAG mode using {len(search_results)} chunks above threshold",
                extra={
                    "correlation_id": correlation_id,
                    "chunk_count": len(search_results),
                    "avg_similarity": sum(similarity_scores) / len(similarity_scores)
                }
            )

            # Convert search results to chunk dicts for prompt template
            retrieved_chunks = []
            for result in search_results:
                chunk = result['chunk']
                chunk_dict = {
                    "chunk_id": chunk.id,
                    "document_id": chunk.document_id,
                    "document_name": result['document_name'],
                    "content": chunk.content,
                    "similarity_score": result['similarity_score'],
                    "metadata": chunk.metadata_
                }
                retrieved_chunks.append(chunk_dict)

            # Step 7: Format context using StrategicResponsePrompt.format_context()
            logger.info(
                "Step 7: Formatting context for streaming prompt",
                extra={"correlation_id": correlation_id}
            )
            formatted_context = self.prompt_template.format_context(retrieved_chunks, language)

            # Step 8: Construct prompt using StrategicResponsePrompt.render()
            logger.info(
                "Step 8: Constructing streaming prompt with context and query",
                extra={"correlation_id": correlation_id}
            )
            # Pass company context only if use_context is True
            effective_company_context = company_context if use_context else None
            prompt_messages = self.prompt_template.render(
                context=formatted_context,
                query=query_text,
                language=language,
                company_context=effective_company_context,
                chat_history=chat_history  # Bug #12: Include conversation history
            )

            # Step 8b: Track token usage
            logger.info(
                "Step 8b: Tracking token usage for streaming",
                extra={"correlation_id": correlation_id}
            )
            token_usage = estimate_prompt_tokens(
                context=formatted_context,
                query=query_text,
                company_context=effective_company_context
            )
            logger.info(
                "Token usage estimated for streaming",
                extra={
                    "correlation_id": correlation_id,
                    **token_usage
                }
            )

            # Step 9: Call LLMService.generate_completion_stream (streaming mode)
            logger.info(
                "Step 9: Starting LLM streaming completion",
                extra={"correlation_id": correlation_id}
            )

            # Buffer to accumulate full response for database save
            full_response = ""
            delta_count = 0

            # Stream content deltas
            async for delta in self.llm_service.generate_completion_stream(
                messages=prompt_messages["messages"],
                correlation_id=correlation_id
            ):
                if delta:
                    delta_count += 1
                    full_response += delta
                    logger.debug(
                        "Yielding RAG content delta",
                        extra={"delta_length": len(delta), "total_so_far": len(full_response)}
                    )
                    yield {
                        "type": "content",
                        "delta": delta
                    }

            logger.info(
                "LLM streaming completed, yielding citations",
                extra={
                    "correlation_id": correlation_id,
                    "response_length": len(full_response),
                    "delta_count": delta_count
                }
            )

            # Step 6: Construct citations array from retrieved chunks
            citations = self._construct_citations(retrieved_chunks)

            # Step 7: Yield citation events
            for citation in citations:
                yield {
                    "type": "citation",
                    "document_id": citation["document_id"],
                    "document_name": citation["document_name"],
                    "chunk_content": citation["chunk_content"],
                    "relevance_score": citation["relevance_score"]
                }

            # Step 8: Yield done signal
            yield {
                "type": "done",
                "citations_count": len(citations)
            }

            logger.info(
                "Streaming RAG pipeline completed successfully",
                extra={
                    "correlation_id": correlation_id,
                    "response_length": len(full_response),
                    "citation_count": len(citations)
                }
            )

        except TenantNotFoundError:
            # Re-raise tenant-specific errors
            yield {
                "type": "error",
                "code": "TENANT_NOT_FOUND",
                "message": f"No documents available for tenant {tenant_id}"
            }
            raise

        except LLMGenerationError as e:
            # Send error event to client
            yield {
                "type": "error",
                "code": "LLM_GENERATION_ERROR",
                "message": str(e)
            }
            raise

        except Exception as e:
            logger.error(
                f"Streaming RAG pipeline failed: {str(e)}",
                extra={
                    "correlation_id": correlation_id,
                    "tenant_id": tenant_id,
                    "session_id": session_id,
                    "error_type": type(e).__name__
                }
            )
            yield {
                "type": "error",
                "code": "PIPELINE_ERROR",
                "message": f"Chat response generation failed: {str(e)}"
            }
            raise LLMGenerationError(f"Chat response generation failed: {str(e)}")

    async def save_chat_message(
        self,
        session_id: str,
        role: str,
        content: str,
        citations: List[Dict[str, Any]] = None,
        db_session: AsyncSession = None
    ) -> str:
        """
        Save chat message to database.

        Args:
            session_id: Chat session UUID
            role: Message role ('user', 'assistant', 'system')
            content: Message content
            citations: List of citation objects (for assistant messages only)
            db_session: Database session

        Returns:
            UUID of the created message

        Raises:
            ValueError: If input parameters are invalid
        """
        if not db_session:
            raise ValueError("Database session is required")

        if not session_id or not session_id.strip():
            raise ValueError("session_id cannot be empty")

        if role not in ['user', 'assistant', 'system']:
            raise ValueError(f"Invalid role: {role}")

        if not content or not content.strip():
            raise ValueError("content cannot be empty")

        message_id = str(uuid.uuid4())

        try:
            # Import here to avoid circular imports
            from app.models import ChatMessage

            # Create chat message record
            chat_message = ChatMessage(
                id=message_id,
                session_id=session_id,
                role=role,
                content=content,
                citations=json.dumps(citations) if citations else None,
                created_at=datetime.now(timezone.utc)
            )

            db_session.add(chat_message)
            await db_session.commit()

            logger.info(
                f"Chat message saved successfully",
                extra={
                    "message_id": message_id,
                    "session_id": session_id,
                    "role": role,
                    "content_length": len(content),
                    "has_citations": bool(citations)
                }
            )

            return message_id

        except Exception as e:
            logger.error(
                f"Failed to save chat message: {str(e)}",
                extra={
                    "session_id": session_id,
                    "role": role,
                    "error_type": type(e).__name__
                }
            )
            await db_session.rollback()
            raise

    def _validate_inputs(
        self,
        query_text: str,
        tenant_id: str,
        language: str,
        session_id: str
    ) -> None:
        """
        Validate input parameters.

        Args:
            query_text: User's question
            tenant_id: Tenant UUID
            language: Language code
            session_id: Session UUID

        Raises:
            ValueError: If any parameter is invalid
        """
        if not query_text or not query_text.strip():
            raise ValueError("query_text cannot be empty")

        if not tenant_id or not tenant_id.strip():
            raise ValueError("tenant_id cannot be empty")

        if language not in ['es', 'en']:
            raise ValueError(f"language must be 'es' or 'en', got: {language}")

        if not session_id or not session_id.strip():
            raise ValueError("session_id cannot be empty")

    def _construct_citations(self, retrieved_chunks: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Construct citations array from retrieved chunks.

        Args:
            retrieved_chunks: List of chunk dictionaries from semantic search

        Returns:
            List of citation objects with document_id, document_name, chunk_content, relevance_score
        """
        citations = []

        for chunk in retrieved_chunks:
            citation = {
                "document_id": chunk["document_id"],
                "document_name": chunk["document_name"],
                "chunk_content": chunk["content"][:200] + "..." if len(chunk["content"]) > 200 else chunk["content"],
                "relevance_score": round(chunk["similarity_score"], 3)
            }
            citations.append(citation)

        # Sort by relevance score descending
        citations.sort(key=lambda x: x["relevance_score"], reverse=True)

        return citations