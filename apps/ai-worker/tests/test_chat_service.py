"""
Unit tests for ChatService

This module tests the RAG orchestration functionality including:
- Complete RAG pipeline execution
- Citation construction
- Database persistence
- Error handling and validation
- Tenant isolation
"""

import pytest
import json
import uuid
from datetime import datetime
from unittest.mock import AsyncMock, MagicMock, patch, ANY
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.chat_service import ChatService, TenantNotFoundError
from app.services.llm_service import LLMGenerationError
from app.models import ChatMessage


class TestChatService:
    """Test suite for ChatService"""

    @pytest.fixture
    def mock_embedding_service(self):
        """Mock EmbeddingService"""
        service = AsyncMock()
        service.generate_embedding.return_value = [0.1] * 3072  # Mock 3072-dimensional embedding
        return service

    @pytest.fixture
    def mock_vector_store(self):
        """Mock VectorStore"""
        service = AsyncMock()
        return service

    @pytest.fixture
    def mock_llm_service(self):
        """Mock LLMService"""
        service = AsyncMock()
        return service

    @pytest.fixture
    def mock_prompt_template(self):
        """Mock StrategicResponsePrompt"""
        template = MagicMock()
        template.format_context.return_value = "Formatted context with document references"
        template.render.return_value = {
            "messages": [
                {"role": "system", "content": "System prompt with context"},
                {"role": "user", "content": "User query"}
            ]
        }
        return template

    @pytest.fixture
    def mock_db_session(self):
        """Mock database session"""
        session = AsyncMock(spec=AsyncSession)
        session.add = MagicMock()
        session.commit = AsyncMock()
        session.rollback = AsyncMock()
        return session

    @pytest.fixture
    def chat_service(self, mock_embedding_service, mock_vector_store, mock_llm_service, mock_prompt_template):
        """Create ChatService instance with mocked dependencies"""
        return ChatService(
            embedding_service=mock_embedding_service,
            vector_store=mock_vector_store,
            llm_service=mock_llm_service,
            prompt_template=mock_prompt_template
        )

    @pytest.fixture
    def sample_retrieved_chunks(self):
        """Sample retrieved chunks for testing"""
        return [
            {
                "chunk_id": "chunk-1",
                "document_id": "doc-1",
                "document_name": "financial_report.pdf",
                "content": "Revenue in Q3 was $2.5M, representing a 15% increase from Q2.",
                "similarity_score": 0.92,
                "metadata": {"page": 1}
            },
            {
                "chunk_id": "chunk-2",
                "document_id": "doc-2",
                "document_name": "market_analysis.docx",
                "content": "Market trends indicate strong growth in the technology sector.",
                "similarity_score": 0.87,
                "metadata": {"page": 3}
            }
        ]

    @pytest.fixture
    def sample_search_results(self, sample_retrieved_chunks):
        """Sample search results matching VectorStore format"""
        from app.models import DocumentChunk

        chunks = []
        for chunk_dict in sample_retrieved_chunks:
            # Create mock DocumentChunk
            chunk = MagicMock(spec=DocumentChunk)
            chunk.id = chunk_dict["chunk_id"]
            chunk.document_id = chunk_dict["document_id"]
            chunk.content = chunk_dict["content"]
            chunk.metadata_ = chunk_dict["metadata"]
            chunks.append((chunk, chunk_dict["document_name"], chunk_dict["similarity_score"]))

        return chunks

    @pytest.mark.asyncio
    async def test_generate_response_success(self, chat_service, mock_embedding_service, mock_vector_store, mock_llm_service, mock_prompt_template, mock_db_session, sample_search_results):
        """Test successful RAG pipeline execution"""
        # Setup mocks
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072
        mock_vector_store.semantic_search.return_value = sample_search_results
        mock_llm_service.generate_completion.return_value = "## Opciones\n\n1. Option A...\n\n## Recomendación\n\nRecommended option...\n\n## Plan de Acción\n\n1. Step one..."

        # Execute
        result = await chat_service.generate_response(
            query_text="What is the best strategy for Q4?",
            tenant_id="tenant-123",
            language="es",
            session_id="session-456",
            db_session=mock_db_session,
            correlation_id="test-correlation"
        )

        # Assert result structure
        assert "response_text" in result
        assert "citations" in result
        assert "session_id" in result
        assert result["session_id"] == "session-456"
        assert len(result["citations"]) == 2

        # Verify pipeline steps were called
        mock_embedding_service.generate_embedding.assert_called_once_with("What is the best strategy for Q4?")
        mock_vector_store.semantic_search.assert_called_once_with(
            query_embedding=[0.1] * 3072,
            tenant_id="tenant-123",
            top_k=5
        )
        mock_prompt_template.format_context.assert_called_once()
        mock_prompt_template.render.assert_called_once_with(
            context="Formatted context with document references",
            query="What is the best strategy for Q4?",
            language="es"
        )
        mock_llm_service.generate_completion.assert_called_once()

        # Verify citations structure
        citations = result["citations"]
        assert all("document_id" in citation for citation in citations)
        assert all("document_name" in citation for citation in citations)
        assert all("chunk_content" in citation for citation in citations)
        assert all("relevance_score" in citation for citation in citations)

        # Verify citations are sorted by relevance score
        assert citations[0]["relevance_score"] >= citations[1]["relevance_score"]

    @pytest.mark.asyncio
    async def test_generate_response_tenant_no_documents(self, chat_service, mock_embedding_service, mock_vector_store, mock_llm_service, mock_db_session):
        """Test handling when tenant has no documents"""
        # Setup mocks
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072
        mock_vector_store.semantic_search.return_value = []  # No results

        # Execute and assert
        with pytest.raises(TenantNotFoundError, match="No documents available for tenant tenant-123"):
            await chat_service.generate_response(
                query_text="Test query",
                tenant_id="tenant-123",
                language="es",
                session_id="session-456",
                db_session=mock_db_session
            )

    @pytest.mark.asyncio
    async def test_generate_response_llm_failure(self, chat_service, mock_embedding_service, mock_vector_store, mock_llm_service, mock_db_session, sample_search_results):
        """Test handling of LLM generation failure"""
        # Setup mocks
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072
        mock_vector_store.semantic_search.return_value = sample_search_results
        mock_llm_service.generate_completion.side_effect = LLMGenerationError("API Error")

        # Execute and assert
        with pytest.raises(LLMGenerationError, match="Chat response generation failed"):
            await chat_service.generate_response(
                query_text="Test query",
                tenant_id="tenant-123",
                language="es",
                session_id="session-456",
                db_session=mock_db_session
            )

    @pytest.mark.asyncio
    async def test_save_chat_message_success(self, chat_service, mock_db_session):
        """Test successful chat message saving"""
        # Execute
        message_id = await chat_service.save_chat_message(
            session_id="session-123",
            role="assistant",
            content="Test response message",
            citations=[{"document_id": "doc-1", "document_name": "test.pdf"}],
            db_session=mock_db_session
        )

        # Assert
        assert message_id is not None
        assert len(message_id) > 0

        # Verify database operations
        mock_db_session.add.assert_called_once()
        mock_db_session.commit.assert_called_once()

        # Verify ChatMessage was created with correct data
        added_message = mock_db_session.add.call_args[0][0]
        assert isinstance(added_message, ChatMessage)
        assert added_message.session_id == "session-123"
        assert added_message.role == "assistant"
        assert added_message.content == "Test response message"
        assert added_message.citations == json.dumps([{"document_id": "doc-1", "document_name": "test.pdf"}])

    @pytest.mark.asyncio
    async def test_save_chat_message_without_citations(self, chat_service, mock_db_session):
        """Test saving chat message without citations"""
        # Execute
        message_id = await chat_service.save_chat_message(
            session_id="session-123",
            role="user",
            content="Test user message",
            db_session=mock_db_session
        )

        # Assert
        assert message_id is not None
        mock_db_session.add.assert_called_once()
        mock_db_session.commit.assert_called_once()

        # Verify ChatMessage has no citations
        added_message = mock_db_session.add.call_args[0][0]
        assert added_message.citations is None

    @pytest.mark.asyncio
    async def test_save_chat_message_validation_errors(self, chat_service, mock_db_session):
        """Test validation errors when saving chat message"""
        # Test empty session_id
        with pytest.raises(ValueError, match="session_id cannot be empty"):
            await chat_service.save_chat_message(
                session_id="",
                role="user",
                content="Test",
                db_session=mock_db_session
            )

        # Test invalid role
        with pytest.raises(ValueError, match="Invalid role"):
            await chat_service.save_chat_message(
                session_id="session-123",
                role="invalid_role",
                content="Test",
                db_session=mock_db_session
            )

        # Test empty content
        with pytest.raises(ValueError, match="content cannot be empty"):
            await chat_service.save_chat_message(
                session_id="session-123",
                role="user",
                content="",
                db_session=mock_db_session
            )

        # Test missing database session
        with pytest.raises(ValueError, match="Database session is required"):
            await chat_service.save_chat_message(
                session_id="session-123",
                role="user",
                content="Test",
                db_session=None
            )

    @pytest.mark.asyncio
    async def test_save_chat_message_database_error(self, chat_service, mock_db_session):
        """Test handling of database errors when saving message"""
        # Setup mock to raise error
        mock_db_session.commit.side_effect = Exception("Database error")

        # Execute and assert
        with pytest.raises(Exception, match="Database error"):
            await chat_service.save_chat_message(
                session_id="session-123",
                role="user",
                content="Test",
                db_session=mock_db_session
            )

        # Verify rollback was called
        mock_db_session.rollback.assert_called_once()

    def test_validate_inputs_success(self, chat_service):
        """Test successful input validation"""
        # Should not raise any exceptions
        chat_service._validate_inputs(
            query_text="Valid query",
            tenant_id="123e4567-e89b-12d3-a456-426614174000",
            language="es",
            session_id="123e4567-e89b-12d3-a456-426614174001"
        )

    def test_validate_inputs_errors(self, chat_service):
        """Test input validation errors"""
        # Test empty query
        with pytest.raises(ValueError, match="query_text cannot be empty"):
            chat_service._validate_inputs("", "tenant-123", "es", "session-123")

        # Test empty tenant_id
        with pytest.raises(ValueError, match="tenant_id cannot be empty"):
            chat_service._validate_inputs("query", "", "es", "session-123")

        # Test invalid language
        with pytest.raises(ValueError, match="language must be 'es' or 'en'"):
            chat_service._validate_inputs("query", "tenant-123", "invalid", "session-123")

        # Test empty session_id
        with pytest.raises(ValueError, match="session_id cannot be empty"):
            chat_service._validate_inputs("query", "tenant-123", "es", "")

    def test_construct_citations(self, chat_service):
        """Test citation construction from retrieved chunks"""
        # Test data
        chunks = [
            {
                "document_id": "doc-1",
                "document_name": "report.pdf",
                "content": "Short content",
                "similarity_score": 0.95
            },
            {
                "document_id": "doc-2",
                "document_name": "analysis.docx",
                "content": "This is a longer content that should be truncated because it's more than 200 characters long. " * 3,
                "similarity_score": 0.87
            }
        ]

        # Execute
        citations = chat_service._construct_citations(chunks)

        # Assert
        assert len(citations) == 2

        # First citation
        assert citations[0]["document_id"] == "doc-1"
        assert citations[0]["document_name"] == "report.pdf"
        assert citations[0]["chunk_content"] == "Short content"
        assert citations[0]["relevance_score"] == 0.95

        # Second citation (content should be truncated)
        assert citations[1]["document_id"] == "doc-2"
        assert citations[1]["document_name"] == "analysis.docx"
        assert len(citations[1]["chunk_content"]) <= 203  # 200 + "..."
        assert citations[1]["relevance_score"] == 0.87

        # Verify sorted by relevance score (highest first)
        assert citations[0]["relevance_score"] > citations[1]["relevance_score"]

    @pytest.mark.asyncio
    async def test_generate_response_correlation_id_generation(self, chat_service, mock_embedding_service, mock_vector_store, mock_llm_service, mock_db_session, sample_search_results):
        """Test correlation ID generation when not provided"""
        # Setup mocks
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072
        mock_vector_store.semantic_search.return_value = sample_search_results
        mock_llm_service.generate_completion.return_value = "Test response"

        # Execute without correlation_id
        result = await chat_service.generate_response(
            query_text="Test query",
            tenant_id="tenant-123",
            language="es",
            session_id="session-456",
            db_session=mock_db_session
        )

        # Assert result is valid
        assert "response_text" in result
        assert "citations" in result

        # Verify LLM service was called with generated correlation ID
        mock_llm_service.generate_completion.assert_called_once()
        call_args = mock_llm_service.generate_completion.call_args
        assert "correlation_id" in call_args.kwargs
        assert call_args.kwargs["correlation_id"].startswith("chat_gen_")

    @pytest.mark.asyncio
    async def test_generate_response_english_language(self, chat_service, mock_embedding_service, mock_vector_store, mock_llm_service, mock_prompt_template, mock_db_session, sample_search_results):
        """Test RAG pipeline with English language"""
        # Setup mocks
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072
        mock_vector_store.semantic_search.return_value = sample_search_results
        mock_llm_service.generate_completion.return_value = "## Options\n\n1. Option A...\n\n## Recommendation\n\nRecommended...\n\n## Action Plan\n\n1. First step..."

        # Execute
        result = await chat_service.generate_response(
            query_text="What is the best strategy?",
            tenant_id="tenant-123",
            language="en",
            session_id="session-456",
            db_session=mock_db_session
        )

        # Assert
        assert result["response_text"].startswith("## Options")

        # Verify prompt template was called with English language
        mock_prompt_template.format_context.assert_called_once_with(ANY, "en")
        mock_prompt_template.render.assert_called_once_with(
            context=ANY,
            query="What is the best strategy?",
            language="en"
        )

    @pytest.mark.asyncio
    async def test_generate_response_with_chunk_content_truncation(self, chat_service, mock_embedding_service, mock_vector_store, mock_llm_service, mock_db_session):
        """Test citation construction with chunk content truncation"""
        # Create chunks with long content
        long_content = "This is a very long chunk content that should definitely be truncated when used in citations because it exceeds the 200 character limit that we have set for citation previews in the system. " * 2

        chunk = MagicMock()
        chunk.id = "chunk-1"
        chunk.document_id = "doc-1"
        chunk.content = long_content
        chunk.metadata_ = {"page": 1}

        search_results = [(chunk, "test.pdf", 0.92)]

        # Setup mocks
        mock_embedding_service.generate_embedding.return_value = [0.1] * 3072
        mock_vector_store.semantic_search.return_value = search_results
        mock_llm_service.generate_completion.return_value = "Test response"

        # Execute
        result = await chat_service.generate_response(
            query_text="Test query",
            tenant_id="tenant-123",
            language="es",
            session_id="session-456",
            db_session=mock_db_session
        )

        # Assert citation content is truncated
        citation = result["citations"][0]
        assert len(citation["chunk_content"]) <= 203  # 200 + "..."
        assert citation["chunk_content"].endswith("...")

    def test_chat_service_initialization(self, mock_embedding_service, mock_vector_store, mock_llm_service, mock_prompt_template):
        """Test ChatService initialization"""
        service = ChatService(
            embedding_service=mock_embedding_service,
            vector_store=mock_vector_store,
            llm_service=mock_llm_service,
            prompt_template=mock_prompt_template
        )

        assert service.embedding_service == mock_embedding_service
        assert service.vector_store == mock_vector_store
        assert service.llm_service == mock_llm_service
        assert service.prompt_template == mock_prompt_template